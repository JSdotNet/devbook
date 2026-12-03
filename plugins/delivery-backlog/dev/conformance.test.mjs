// A reference checker for resources/factory-contract.md, run over the default lanes and every
// conformance vector. It proves the files this plugin ships agree with each other and with
// delivery's block table; Backlog's checker is the one that runs, and it must agree with the
// vectors, not with this code.
//
//   node --test dev/conformance.test.mjs

import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import test from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RESOURCES = path.join(ROOT, "resources");
const ENGINE_CONTRACT = path.join(ROOT, "..", "delivery", "resources", "engine-contract.md");
const read = (file) => readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));

// ---------------------------------------------------------------------------
// Delivery's blocks, read from its engine contract so a moved outcome fails here.
// ---------------------------------------------------------------------------

function engineBlocks() {
    const text = read(ENGINE_CONTRACT);
    const section = text.slice(text.indexOf("### Blocks"), text.indexOf("### Conditional gates"));
    const blocks = {};
    const gates = {};
    let inGates = false;
    for (const line of section.split(/\r?\n/)) {
        if (line.startsWith("| Gate kind")) inGates = true;
        const cells = line.split("|").map((c) => c.trim());
        if (cells.length < 5 || !cells[1].startsWith("`")) continue;
        const ids = [...cells[1].matchAll(/`([a-z-]+)`/g)].map((m) => m[1]);
        const outcomes = [...cells[cells.length - 2].matchAll(/`([a-z-]+)`/g)].map((m) => m[1]);
        if (!inGates) {
            const [id] = ids;
            const flows = cells[2] === "both" ? ["flow-code", "flow-spec"] : [cells[2].replace(/`/g, "")];
            blocks[id] = { flows, required: cells[3].startsWith("yes"), outcomes };
        } else if (ids[0] === "notification") {
            gates[`notification ${ids[1]}`] = outcomes;
        } else {
            for (const id of ids) gates[id] = outcomes;
        }
    }
    return { blocks, gates };
}

const { blocks: BLOCKS, gates: GATES } = engineBlocks();
const KINDS = {
    "flow-code": ["feature", "create", "refactor", "defect", "config", "dependency", "project"],
    "flow-spec": ["arc42", "domain", "tech", "design", "ai"],
};
const FACT_GATES = ["dependencies", "no-impediment", "pr-checks", "in-iteration"];
const WHO_AND_HOW = ["agent", "skill", "model", "effort", "mcp", "before", "after"];
const PROMPT_KEYS = ["prompt", "instructions", "brief", "text"];
const GATE_KEYS = ["kind", "purpose", "prompt", "show", "mode", "text", "timeout", "approvingReview", "appliesWhen"];
const DURATION = /^P(?!$)(\d+Y)?(\d+M)?(\d+W)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?$/;
const ID = /^[a-z][a-z0-9-]{0,39}$/;

// ---------------------------------------------------------------------------
// The checker
// ---------------------------------------------------------------------------

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** The block a step names: a phase id without its qualifier, ready, or a gate kind. */
function blockOf(step) {
    if ("phase" in step) return step.phase.split(":")[0];
    if ("check" in step) return "ready";
    return step.gate === "personal-validation" ? "personal-validation" : step.gate.kind;
}

function outcomesOf(step) {
    const block = blockOf(step);
    if (block === "notification") return GATES[`notification ${step.gate.mode}`];
    const outcomes = BLOCKS[block]?.outcomes || GATES[block] || [];
    return step.when ? [...outcomes, "skipped"] : outcomes;
}

function targetsOf(step) {
    if (step.next === null || typeof step.next === "string") return [step.next];
    return Object.values(step.next);
}

function shapeIsValid(config) {
    if (!isObject(config) || !Array.isArray(config.start) || !isObject(config.lanes)) return false;
    if (Object.keys(config.lanes).length === 0) return false;
    for (const [laneId, lane] of Object.entries(config.lanes)) {
        if (!ID.test(laneId) || !isObject(lane) || !KINDS[lane.flow]) return false;
        if (!Array.isArray(lane.kinds) || lane.kinds.length === 0 || !lane.kinds.every((k) => KINDS[lane.flow].includes(k))) return false;
        if (typeof lane.first !== "string" || !isObject(lane.steps) || Object.keys(lane.steps).length === 0) return false;
        for (const [stepId, step] of Object.entries(lane.steps)) {
            if (!ID.test(stepId) || !isObject(step) || !("next" in step)) return false;
            if (["phase", "check", "gate"].filter((k) => k in step).length !== 1) return false;
            if ("phase" in step && !/^phase-[a-z-]+(:[a-z0-9-]+)?$/.test(step.phase)) return false;
            if ("check" in step && step.check !== "ready") return false;
            if ("gate" in step && step.gate !== "personal-validation") {
                const gate = step.gate;
                if (!isObject(gate) || !["approval", "notification", ...FACT_GATES].includes(gate.kind)) return false;
                if (gate.kind === "notification" && !["inform", "ask"].includes(gate.mode)) return false;
                if ("timeout" in gate && !DURATION.test(gate.timeout)) return false;
            }
            if ("budget" in step && !(Number.isInteger(step.budget) && step.budget >= 1)) return false;
            if (!(step.next === null || typeof step.next === "string" || (isObject(step.next) && Object.keys(step.next).length > 0))) return false;
        }
    }
    return true;
}

/** Every step id reachable from `from` without passing through a step for which `stop` holds. */
function reachable(steps, from, stop) {
    const seen = new Set();
    const queue = [from];
    while (queue.length) {
        const id = queue.shift();
        if (seen.has(id) || !steps[id]) continue;
        seen.add(id);
        if (stop(steps[id])) continue;
        for (const target of targetsOf(steps[id])) if (target) queue.push(target);
    }
    return seen;
}

/** Whether the steps left once every budgeted step is removed still hold a cycle. */
function hasUnboundedCycle(steps) {
    const ids = Object.keys(steps).filter((id) => !("budget" in steps[id]));
    const state = new Map();
    const visit = (id) => {
        state.set(id, "open");
        for (const target of targetsOf(steps[id])) {
            if (!ids.includes(target)) continue;
            if (state.get(target) === "open") return true;
            if (!state.has(target) && visit(target)) return true;
        }
        state.set(id, "closed");
        return false;
    };
    return ids.some((id) => !state.has(id) && visit(id));
}

function checkCondition(condition, refuse, onValidation) {
    if (!isObject(condition)) return;
    if (Object.keys(condition).some((k) => !["target", "paths"].includes(k))) refuse("unknown-condition");
    else if (onValidation && !(Object.keys(condition).length === 1 && condition.target === "default-branch")) refuse("personal-validation-condition");
}

export function check(config) {
    if (!shapeIsValid(config)) return ["shape"];
    const found = new Set();
    const refuse = (code) => found.add(code);

    if (JSON.stringify(config.start) !== JSON.stringify(["update-base", "scope"])) refuse("shared-start");

    const claims = new Map();
    for (const lane of Object.values(config.lanes)) {
        for (const kind of lane.kinds) claims.set(`${lane.flow}/${kind}`, (claims.get(`${lane.flow}/${kind}`) || 0) + 1);
    }
    for (const [flow, kinds] of Object.entries(KINDS)) {
        for (const kind of kinds) {
            const count = claims.get(`${flow}/${kind}`) || 0;
            if (count === 0) refuse("kind-unclaimed");
            if (count > 1) refuse("kind-claimed-twice");
        }
    }

    for (const lane of Object.values(config.lanes)) {
        const steps = lane.steps;
        if (!steps[lane.first]) refuse("unknown-step");

        for (const step of Object.values(steps)) {
            const block = blockOf(step);
            if ("phase" in step) {
                if (block === "phase-update-base" || block === "phase-scope") refuse("shared-start");
                else if (!BLOCKS[block] || !BLOCKS[block].flows.includes(lane.flow) || block === "ready") refuse("unknown-block");
                const allowed = ["phase", "next", "budget", "when", ...WHO_AND_HOW];
                if (block === "phase-implement") allowed.push("withReview");
                if (block === "phase-verify") allowed.push("app");
                if (block === "phase-report-back") allowed.push("targets");
                for (const key of Object.keys(step)) {
                    if (PROMPT_KEYS.includes(key)) refuse("prompt-text");
                    else if (!allowed.includes(key)) refuse("unknown-field");
                }
            } else if ("check" in step) {
                for (const key of Object.keys(step)) {
                    if (PROMPT_KEYS.includes(key)) refuse("prompt-text");
                    else if (!["check", "next", "budget"].includes(key)) refuse("unknown-field");
                }
            } else if (block === "personal-validation") {
                if (Object.keys(step).some((k) => !["gate", "next", "appliesWhen"].includes(k))) refuse("personal-validation-field");
                checkCondition(step.appliesWhen, refuse, true);
            } else {
                if (Object.keys(step).some((k) => !["gate", "next", "budget"].includes(k))) refuse("unknown-field");
                if (Object.keys(step.gate).some((k) => !GATE_KEYS.includes(k))) refuse("unknown-field");
                if (FACT_GATES.includes(block) && !step.gate.timeout) refuse("fact-gate-timeout");
                checkCondition(step.gate.appliesWhen, refuse, false);
            }

            for (const target of targetsOf(step)) {
                if (target !== null && target !== "scope" && !steps[target]) refuse("unknown-step");
            }
            if (isObject(step.next)) {
                const outcomes = outcomesOf(step);
                if (Object.keys(step.next).some((o) => !outcomes.includes(o))) refuse("unknown-outcome");
                if (outcomes.some((o) => !(o in step.next))) refuse("missing-edge");
            }
        }

        const present = new Set(Object.values(steps).map(blockOf));
        for (const [id, block] of Object.entries(BLOCKS)) {
            if (block.required && block.flows.includes(lane.flow) && id !== "phase-update-base" && id !== "phase-scope" && !present.has(id)) {
                refuse("missing-required-block");
            }
        }

        const beforeValidation = reachable(steps, lane.first, (s) => blockOf(s) === "personal-validation");
        for (const id of beforeValidation) {
            if (blockOf(steps[id]) === "phase-create-pr") refuse("personal-validation-bypassed");
            if (blockOf(steps[id]) === "pr-checks") refuse("pr-checks-before-validation");
        }

        for (const [id, step] of Object.entries(steps)) {
            if (step.withReview !== "together") continue;
            const builtTo = typeof step.next === "string" ? step.next : step.next?.built;
            const review = steps[builtTo];
            const back = (o) => (typeof review?.next === "string" ? review.next : review?.next?.[o]);
            if (!review || blockOf(review) !== "phase-review" || back("blockers") !== id || back("next-slice") !== id) {
                refuse("gate-inside-together");
            }
        }

        if (hasUnboundedCycle(steps)) refuse("unbounded-cycle");
    }
    return [...found].sort();
}

// ---------------------------------------------------------------------------
// The tests
// ---------------------------------------------------------------------------

const contractCodes = [...read(path.join(RESOURCES, "factory-contract.md")).matchAll(/^\| `([a-z-]+)` \|/gm)].map((m) => m[1]);
const vectorDir = path.join(RESOURCES, "conformance");
const vectors = readdirSync(vectorDir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => ({ file: f, ...json(path.join(vectorDir, f)) }));

test("delivery's block table is readable: every block with its flows and outcomes", () => {
    assert.deepEqual(BLOCKS["phase-review"], { flows: ["flow-code"], required: true, outcomes: ["clean", "next-slice", "blockers"] });
    assert.equal(BLOCKS["phase-verify"].required, false);
    assert.deepEqual(GATES["pr-checks"], ["cleared", "parked"]);
    assert.deepEqual(GATES["personal-validation"], ["approve", "revise", "decline"]);
    assert.deepEqual(GATES["notification inform"], ["sent"]);
});

test("the default lanes pass every rule, claim every kind, and follow the built-in order", () => {
    const lanes = json(path.join(RESOURCES, "defaults", "lanes.json"));
    assert.deepEqual(check(lanes), []);
    assert.deepEqual(Object.keys(lanes.lanes), ["feature", "bug", "spec"]);
    const order = (lane) => {
        const seen = [];
        for (let id = lane.first; id; ) {
            seen.push(id);
            const next = lane.steps[id].next;
            id = typeof next === "string" ? next : next && (next.planned || next.built || next.clean || next.drafted || next.ready || next.approve);
            if (id === "build-test" && seen.includes("build-test")) break;
        }
        return seen.map((s) => blockOf(lane.steps[s]));
    };
    assert.deepEqual(order(lanes.lanes.feature), ["phase-plan", "phase-implement", "phase-review", "phase-build-test", "phase-verify", "phase-spec-check", "ready", "personal-validation", "phase-create-pr", "phase-report-back", "phase-summary"]);
    assert.deepEqual(order(lanes.lanes.spec), ["phase-drafting", "phase-check-review", "ready", "personal-validation", "phase-create-pr", "phase-report-back", "phase-summary"]);
    for (const lane of Object.values(lanes.lanes)) {
        for (const step of Object.values(lane.steps)) assert.notEqual(step.withReview, "together");
    }
});

test("every refusal the contract lists has an invalid vector, and every vector names a listed one", () => {
    const named = vectors.filter((v) => !v.valid).map((v) => v.refusal);
    assert.deepEqual([...new Set(named)].sort(), [...contractCodes].sort());
    assert.equal(new Set(contractCodes).size, contractCodes.length);
    assert.ok(vectors.some((v) => v.valid));
});

test("the schema's step fields are the contract's: who-and-how, structure, nothing else", () => {
    const schema = json(path.join(RESOURCES, "factory.schema.json"));
    const fields = Object.keys(schema.$defs.step.properties).sort();
    const expected = ["phase", "check", "gate", "next", "budget", "when", "withReview", "appliesWhen", ...WHO_AND_HOW, "app", "targets"].sort();
    assert.deepEqual(fields, expected);
    assert.deepEqual(schema.$defs.gate.properties.kind.enum, ["approval", "notification", ...FACT_GATES]);
    assert.deepEqual(Object.keys(schema.$defs.condition.properties), ["target", "paths"]);
});

for (const vector of vectors) {
    test(`vector ${vector.file}: ${vector.valid ? "valid" : `refused ${vector.refusal}`}`, () => {
        assert.equal(typeof vector.description, "string");
        assert.deepEqual(check(vector.configuration), vector.valid ? [] : [vector.refusal]);
    });
}
