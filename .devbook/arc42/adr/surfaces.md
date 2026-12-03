# Surfaces

```meta
date: 2026-12-03
related: [".devbook/arc42/09-architecture-decisions.md", ".devbook/arc42/05-building-block-view.md#surface-plugins", ".devbook/arc42/08-crosscutting-concepts.md#surface", ".devbook/tech/hosts.md#copilot-extension-sdk", ".devbook/arc42/adr/plugin-boundaries.md", ".devbook/arc42/adr/hosts.md"]
c4: ["marketplace.delivery-surface-dashboard", "marketplace.delivery-surface-collector", "marketplace.delivery-surface-backlog", "marketplace.delivery-surface-canvas"]
c4-touches: ["marketplace.delivery", "marketplace.delivery-run-view", "backlog"]
```

A surface is a viewer for a run: an MCP server named `delivery-surface-*`, resolved from the
live tool list in either host spelling, or a host canvas whose actions carry the contract's
operation names. The same names on a server with any other name are not a surface. The
lifecycle group fans out: every lifecycle surface that opens records the run, each under its
own `runId`, restricted to and ordered by `bindings["delivery.surface"]` when a machine sets
it through an overlay. Render and export bind to the first surface that answers, in that
order or, unset, alphabetically by server name with canvas actions last. A surface that
answers `unavailable` at open is left out, and a run with no surface bound produces its file
artifacts and continues. `delivery` ships none and the contract names none. Four plugins implement it
and none depends on the engine or on each other: `delivery-surface-dashboard` answers every
group, `delivery-surface-collector` lifecycle and export, `delivery-surface-backlog`
lifecycle — and export once the Backlog app lists it — by forwarding to the app, and
`delivery-surface-canvas` render, as Copilot canvas actions with no server. Each exposes
exactly the contract's tool names. No graph canvas ships: it left with `devbook-derived`.

## Why

```meta
```

**The engine owns no viewer.** The MCP server that backed the original dashboard stayed in
`JSdotNet/Copilot`; porting it into `delivery` would have made the engine own its own viewer,
which is the coupling the contract exists to prevent. Installing `delivery` alone gives no run
timeline, and that is the resting state.

**Three, because the third makes it a contract.** Two would ship a viewer; the moment a second
implementation exists, the split by operation group stops being a table and starts deciding
what a run gets. A caller resolves each group separately, so a repository with only the
collector records a run and renders nothing, and finds that out by the render names being
absent. The collector captures no telemetry and reports no token figures rather than a column of
zeroes; `export_report` writes Markdown only, because an HTML report with evidence inlined is a
rendering job. One run store per surface: two surfaces bound at once record a run twice,
which is the price of no dependency in either direction.

**Lifecycle fans out; render and export do not.** First-wins per group meant a machine with
both the Backlog surface and the dashboard installed reported every run to Backlog alone —
alphabetical order picked it — and the dashboard never saw one, with nothing in the session
saying so. A person installs a lifecycle surface to see runs in it, so installing one is the
opt-in and the list in `bindings["delivery.surface"]` is how a machine opts one out. The run
store is already per surface, so fanning out adds no coupling: each surface keeps its own
`runId` and the runner keeps the pairs. Render and export stay single — the same diagram in
two viewers is noise, and one exported report is the report.

**Only the contract's names.** An extra tool is one more thing a caller can depend on and the
first thing that makes one implementation not substitutable — a run calling `pop_view` works on
the dashboard and fails on the canvas. The same rule renamed `githubIssue` to `workItem` and
`approval.personalValidation` to `approval.state` in the run schema, so a surface can show a
run tracked in Jira or gated by any gate a repository adds.

**The canvas is an extension and nothing else.** It shipped both transports for two days; the
MCP half was a second implementation of the render group the dashboard already covers, kept for
a combination nobody with the dashboard has a reason to add. Removing 870 lines changed no
behaviour, and the contract now says explicitly that a surface may arrive as something other
than a server. The cost is that the canvas has no automated check.

**The runner names the servers it can reach.** `flow-runner`'s `tools` list carries both
spellings of the dashboard, collector, and Backlog surface ids, although the contract resolves
by pattern. An exact-match allowlist cannot hold a pattern, and an agent whose allowlist omits a
server cannot call it however correctly it resolved it — the ids are the permission that leaves
the contract something to resolve, not a second resolution rule. Another lifecycle surface is
unreachable until someone adds its two spellings, and that line is part of the new surface's
release. It closes when a host allows a prefix match in `tools`.

**A surface is plugged in by installing one, and the engine names none.** On 2026-09-22 the
contract named Backlog outright — a column in the capability table, first place in a fixed
priority order, and a surfacing shape only an application needed — and matched surfaces by
operation name alone. Both were wrong for the same reason: the engine named an
implementation, and any server answering `start_run` became a surface whether anyone chose it
or not, including Backlog's general `backlog` server, which is the tracker. The server name is
now the opt-in: a surface is a `delivery-surface-*` server, so registering the tracker never
binds a run and installing `delivery-surface-backlog` does. The order moved out of the
contract into config because which surface a person wants first is a fact about their
machine — the app they keep open — and not about the engine; the default is alphabetical
because a default that ranks implementations is the same naming by another route.

**Backlog is reached through a proxy plugin.** Backlog serves the lifecycle operations from
an MCP endpoint inside the running app (local ADR 0012 in `JSdotNet/Backlog`), on a port and
behind a token kept in the app's own `settings.json`. Neither host's HTTP server entry can
read a header from a file — Copilot's interpolates environment variables only — so a stdio
server that reads the file is the one shape that works on both, and the one every other
surface already has. It forwards and passes answers through, adding no guard of its own.

**Unavailable at open is a skip, not a failure.** A closed Backlog is the common case, not a
fault, and the contract's rule that an erroring operation blocks the run would have made an
unopened app stop every flow. So `open_dashboard` may answer `unavailable: true`, and the
run continues on the surfaces that opened. The rule is written for every surface; a surface
that stops answering after the run started on it is still a tooling failure, because the run
already lives there.

**`devbook-graph` was not a surface, and it is gone.** It answers no operation group
and substitutes for nothing, so its name carries no surface word. It imported `graph.mjs`,
`outline.mjs`, and `metadata.mjs` by relative path — deliberately, so the rendered graph and
the committed index are the same code — and those imports kept it inside `devbook` until the
modules had a shape a separate plugin could reach. That shape is the materialized path
`.devbook/_tools/devbook-meta/`, loaded at runtime, so the canvas moved to `devbook-derived`,
and left the marketplace with it, per [checks and indexes](checks-and-indexes.md). `devbook`
ships no surface at all.

## Rejected

```meta
```

- Porting the dashboard server into `delivery`.
- A shared run store across surfaces: a coupling between implementations meant to be swappable.
- The canvas keeping an MCP server beside the extension.
- Recording `gh` or any literal tool name as a surface's provider.
- An HTTP entry for Backlog's endpoint in a plugin's MCP configuration: the token is in a file,
  and neither host reads a header from one.
- A fixed priority order in the contract, and matching a surface by operation name alone.
- Lifecycle bound first-wins like render and export: one installed surface silently receives
  nothing.

## History

```meta
```

| Date | Change | Why |
| --- | --- | --- |
| 2026-12-03 | `devbook-graph` leaves the marketplace with `devbook-derived`. | No repository enabled the plugin it shipped in. |
| 2026-10-20 | Verify's `evidence` entries add `journey`, the journey's address `<scenarios file>#<journey>`, beside `stem`, now its anchor, since a journey is a chapter of `scenarios.md` at devbook's contract 32. A surface keyed by `stem` keeps working, and should move to `journey`, which is unique where an anchor is not. | Additive, so the lifecycle group stays `@1`. |
| 2026-10-13 | A stage's `execution` takes three optional counts: `round`, the implement ⇄ review round from 1, on Implement and Review; `blockers`, the round's open `rule` and `bug` blockers, on Review; and `defectsFound`, the defects Verify found that review had passed. They are one pass's share of the run's `quality` facts, shown on the stage they belong to. `delivery-run-view` draws them on the phase row. | `execution` is stored verbatim, so no surface changes and one that predates them ignores them. |
| 2026-10-13 | `update_stage` on the Review stage and `finish_run` take an optional `quality`: `reviewRounds` per slice and in total, `blockers` — `rule` and `bug`, open and fixed, per round and in total — and on `finish_run` `escapedDefects`, each tagged `foundAt` with the stage that found it. Every value names the stage that reported it. The engine reports the facts and no surface derives them, and pricing is unchanged. | Additive, so the lifecycle group stays `@1`. |
| 2026-10-08 | `update_stage` takes an optional `evidence` for Verify: one `{ stem, part, outcome, runAt }` per scenario-page part, `outcome` `passed`, `failed`, or `not-run`. `delivery-surface-backlog` forwards it unchanged, and a surface that ignores it loses nothing. | Additive, so the lifecycle group stays `@1`. |
| 2026-09-25 | The lifecycle group fans out to every surface that opens, each keeping its own `runId`; `bindings["delivery.surface"]` restricts and orders that set. Render and export stay first-wins. A surface call the host's permission layer refuses is retried once and then reported, never dropped. | — |
| 2026-09-24 | The surface capability and its reporting contract move into their own `surface-contract.md`; the extension points, gates, policy, stack config, bindings, and host slots it shared a file with become `engine-contract.md`. Both stay in `delivery`, the only reader. | — |
| 2026-09-24 | Supersedes 2026-09-22: a surface is a `delivery-surface-*` server, the order is `bindings["delivery.surface"]` with an alphabetical default, `unavailable` at open skips to the next surface, and Backlog is reached through `delivery-surface-backlog`. The contract names no implementation. | — |
| 2026-09-22 | `backlog` joins the contract: a lifecycle surface inside a running application, first in the priority order, and a tracker provider. | — |
| 2026-09-17 | `devbook-graph` moves to `devbook-derived`, loading devbook's modules from the materialized path. | — |
| 2026-09-09 | The runner's allowlist names the two shipped servers' four ids, the one sanctioned exception to matching by operation name. | — |
| 2026-09-05 | `delivery-surface-canvas` drops its MCP half; the render group has one implementation per host. | — |
| 2026-09-03 | Each surface exposes exactly the contract's tool names; `workItem` and `approval.state` in the run schema. | — |
| 2026-09-03 | Three plugins implement `delivery.surface.*@1`; the collector is written here rather than ported. | — |
| 2026-09-03 | `delivery` ships no surface and no-ops when none answers. | — |
| 2026-09-03 | `devbook` keeps the graph canvas. | Blocked from lifting by its imports into the generator. |
