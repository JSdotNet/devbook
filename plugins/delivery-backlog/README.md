# delivery-backlog

The order a delivery run follows, answered from the **Factory** in the Backlog desktop app. A
person arranges delivery's building blocks into lanes there, one configuration per repository,
and the flow runner asks it for every next step instead of following its built-in order.

This plugin is the door to it and the contract behind it: a stdio MCP server that forwards the
`delivery.sequencer@1` operations to the MCP endpoint inside the running app, and the files
Backlog reads to seed and check a configuration. It writes nothing into a repository and ships
no skill, so it has no `init`. The decision is `.devbook/arc42/adr/sequencer.md` in this
marketplace; the operations, the blocks, and autonomy are delivery's, in
`plugins/delivery/resources/engine-contract.md` under **The Sequencer**.

## Installation

```bash
claude plugin marketplace add JSdotNet/devbook
```

Then enable `delivery-backlog` with `/plugin`. Plain Node, no npm dependencies, no listening
socket of its own. In Backlog: MCP server on, Sessions on, the `factory` flag on, and the
"Backlog delivery" grant allowed.

## On Copilot

**Copilot keeps the built-in order for now.** The runner follows a sequencer on Claude Code only
and says so once per Copilot run, so registering this server in a repository's `.mcp.json`
changes nothing there yet.

## What it implements

| Capability | Tools |
| --- | --- |
| `delivery.sequencer@1` | `get_configuration` · `start_run` · `next_step` · `complete_step` · `wait_gate` · `decide_gate` |

Every answer and every refusal is Backlog's own. Any other name — a surface operation, one of
Backlog's tracker tools — is refused here and never forwarded. The server is named
`delivery-backlog`, never `delivery-surface-*`, so no caller binds it as a surface, and
`delivery-surface-backlog` stays a separate, optional plugin.

The tools surface as `mcp__plugin_delivery-backlog_delivery-backlog__*` when installed as a
plugin.

## When Backlog is not there

| Backlog is | `get_configuration` answers | Any other operation |
| --- | --- | --- |
| Closed, its MCP server off, or the token refused | `none: true` with the reason | A tool error naming the endpoint |
| Running with the `factory` flag off | `none: true` with the reason | Backlog's own refusal |
| Running with no configuration for the repository | Backlog's own `none` | — |

`none` is decided once, before the first stage, and the run follows the built-in order. Backlog
closing after a run started on a configuration is a tooling failure: a run never falls back.

The endpoint resolves exactly as `delivery-surface-backlog`'s does — the port from
`BACKLOG_MCP_PORT`, then `mcpServer.port` in Backlog's `settings.json`, then `5757`; the token
minted by the app's broker for the grant at `mcpServer.grants.delivery`, kept until a minute
before its `expiresAt` and minted once more on a 401 or 403; `BACKLOG_MCP_TOKEN` only where no
grant is recorded. That plugin's README has the details.

## What Backlog reads

| File | What it is |
| --- | --- |
| `resources/factory-contract.md` | The configuration, and every refusal its checker gives, by code |
| `resources/factory.schema.json` | The configuration's shape |
| `resources/defaults/lanes.json` | The Feature, Bug, and Spec lanes in the order delivery runs today, which Backlog seeds a repository from |
| `resources/conformance/*.json` | Valid and invalid configurations, each invalid one naming the one refusal it trips, for Backlog's own tests to agree with |

## Developing it

The client in `mcp/delivery-backlog/backlog-client.mjs` is a copy of `delivery-surface-backlog`'s
with its own name, since each plugin installs on its own: a fix to one is owed to both.
`manifest.json` and `.mcpbignore` beside the server describe the `.mcpb` bundle target; its tool
list is kept by hand and mirrors `SEQUENCER` in `mcp-server.mjs`.

```bash
node --test mcp/delivery-backlog/dev/proxy.test.mjs dev/conformance.test.mjs
```

The proxy test drives the real server over stdio against a fake Backlog endpoint and token
broker. The conformance test runs a reference checker over the default lanes and every vector,
reading the blocks and their outcomes from delivery's engine contract so a moved outcome fails
here; it proves the files agree, and Backlog's checker is the one that runs.
