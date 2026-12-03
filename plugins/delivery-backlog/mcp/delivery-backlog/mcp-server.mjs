#!/usr/bin/env node
// MCP server: delivery-backlog
//
// The order a run follows, answered by somebody else's application: the Backlog desktop app
// answers the delivery.sequencer@1 operations from the Factory, at an MCP endpoint inside
// its own process, and this server is the stdio door to it. Every call is forwarded to
// Backlog's /mcp over streamable HTTP with the delivery grant's bearer token, and Backlog's
// answer — or its refusal — comes back unchanged. Nothing is stored here and nothing is
// decided here.
//
// It lists the six sequencer operations and nothing else. The server is never named
// delivery-surface-*, so no caller binds it as a surface, and it forwards none of Backlog's
// surface or tracker tools.
//
// Backlog closed, never set up, or holding no Factory is one answer, given where the engine
// decides once, before the first stage: get_configuration returns `{ none: true }` with the
// reason, and the run keeps the built-in order. Any other operation that cannot reach
// Backlog fails as a tooling failure: a run that started on a configuration never falls back.

import { BacklogClient, Unreachable, UpstreamError } from "./backlog-client.mjs";

const SERVER_NAME = "delivery-backlog";
const SERVER_VERSION = "0.1.0";
const SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const SEQUENCER = ["get_configuration", "start_run", "next_step", "complete_step", "wait_gate", "decide_gate"];

const backlog = new BacklogClient();

// Backlog's own schema for a tool when it is running, a permissive one when it is not: the
// shape is Backlog's to decide and to refuse.
function fallbackTool(name) {
    return {
        name,
        description: `Forwarded to the Backlog desktop app's ${name}.`,
        inputSchema: { type: "object", additionalProperties: true },
    };
}

async function listTools() {
    let upstream = [];
    try {
        upstream = await backlog.listTools();
    } catch {
        // Backlog closed: the names stay listed, and get_configuration answers none.
    }
    const byName = new Map(upstream.map((tool) => [tool.name, tool]));
    return SEQUENCER.map((name) => {
        const tool = byName.get(name);
        return tool ? { name, description: tool.description, inputSchema: tool.inputSchema } : fallbackTool(name);
    });
}

function none(reason) {
    return {
        content: [{ type: "text", text: JSON.stringify({ none: true, provider: SERVER_NAME, reason }, null, 2) }],
    };
}

async function getConfiguration(args) {
    try {
        const upstream = await backlog.listTools();
        if (!upstream.some((tool) => tool.name === "get_configuration")) {
            return none("Backlog is running but answers no sequencer — its factory flag is off.");
        }
        return await backlog.callTool("get_configuration", args);
    } catch (err) {
        if (err instanceof Unreachable) return none(err.message);
        throw err;
    }
}

// ---------------------------------------------------------------------------
// MCP stdio transport (newline-delimited JSON-RPC 2.0)
// ---------------------------------------------------------------------------

function send(message) {
    process.stdout.write(JSON.stringify(message) + "\n");
}

function respond(id, result) {
    send({ jsonrpc: "2.0", id, result });
}

function respondError(id, code, message, data) {
    send({ jsonrpc: "2.0", id, error: data === undefined ? { code, message } : { code, message, data } });
}

async function callTool(id, name, args) {
    if (!SEQUENCER.includes(name)) {
        respondError(id, -32602, `Unknown tool: ${name}`);
        return;
    }
    try {
        respond(id, name === "get_configuration" ? await getConfiguration(args) : await backlog.callTool(name, args));
    } catch (err) {
        if (err instanceof UpstreamError) {
            respondError(id, err.rpc.code, err.rpc.message, err.rpc.data);
            return;
        }
        // Backlog went away mid-run: a tool failure the caller reads, per the MCP spec.
        respond(id, { content: [{ type: "text", text: String((err && err.message) || err) }], isError: true });
    }
}

async function handleMessage(msg) {
    if (!msg || msg.jsonrpc !== "2.0") return;
    const { id, method, params } = msg;
    // Notifications carry no id and expect no response.
    if (id === undefined || id === null) return;

    switch (method) {
        case "initialize": {
            const requested = params && params.protocolVersion;
            respond(id, {
                protocolVersion: SUPPORTED_PROTOCOLS.includes(requested) ? requested : SUPPORTED_PROTOCOLS[0],
                capabilities: { tools: { listChanged: false } },
                serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
            });
            return;
        }
        case "ping":
            respond(id, {});
            return;
        case "tools/list":
            respond(id, { tools: await listTools() });
            return;
        case "tools/call": {
            const args = (params && params.arguments) || {};
            // The lifecycle call sends no title; Backlog wants one, so the skill id stands in.
            if (params && params.name === "start_run" && args.skillId && !(typeof args.title === "string" && args.title.trim())) {
                args.title = args.skillId;
            }
            await callTool(id, params && params.name, args);
            return;
        }
        default:
            respondError(id, -32601, `Method not found: ${method}`);
    }
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line) continue;
        let msg;
        try {
            msg = JSON.parse(line);
        } catch {
            continue;
        }
        handleMessage(msg).catch((err) => {
            process.stderr.write(`${SERVER_NAME}: ${String((err && err.stack) || err)}\n`);
        });
    }
});
process.stdin.on("end", () => process.exit(0));
