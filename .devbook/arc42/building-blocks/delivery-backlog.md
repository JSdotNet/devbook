# delivery-backlog

```meta
related: [".devbook/arc42/building-blocks/README.md", ".devbook/arc42/adr/sequencer.md", ".devbook/arc42/building-blocks/delivery.md#dependencies", ".devbook/arc42/building-blocks/delivery-surface-backlog.md", ".devbook/arc42/08-crosscutting-concepts.md#phase", ".devbook/arc42/08-crosscutting-concepts.md#gate"]
c4: ["marketplace.delivery-backlog"]
```

The order a run follows, answered from the Factory in the Backlog desktop app. Its one
responsibility is that Backlog answers `delivery.sequencer@1` when, and only when, this plugin is
installed. The [sequencer record](../adr/sequencer.md) holds the decision and its reasons.

**Owns**

- one stdio MCP server that forwards the sequencer's calls to the MCP endpoint inside the running app
- the factory contract: the building blocks, required or optional, with each block's outcomes, the
  lane shape, the gate kinds, and the rules a configuration must meet
- the default lanes Backlog seeds a repository's configuration from
- the conformance vectors, valid and invalid configurations Backlog's own tests must agree with

| Concern | Owner |
| --- | --- |
| The configuration store, its versions, the Factory map, autonomy, and every gate a host holds | Backlog, in `JSdotNet/Backlog` |
| Running each phase, holding the gate, the ready check, and the commit point | [delivery](delivery.md)'s flow runner |
| Showing the run | the surfaces, [delivery-surface-backlog](delivery-surface-backlog.md) among them |

It writes nothing into a repository and ships no skill, so it has no `init`. The committed
ceiling, `policy["autonomy.ceiling"]`, is a key a person adds through a pull request. The server is
named `delivery-backlog`, never `delivery-surface-*`, so no caller binds it as a surface.

## Interfaces

```meta
related: [".devbook/arc42/adr/sequencer.md"]
```

One capability group and two files a host reads. Everything a session sees is a tool name it
forwards.

| Interface | Kind | Reached by |
| --- | --- | --- |
| `get_configuration`, `start_run`, `next_step`, `complete_step`, `wait_gate`, `decide_gate` | MCP tools, `delivery.sequencer@1` | The flow runner resolving the group from the live tool list |
| The factory contract and its schema | `resources/factory-contract.md`, `resources/factory.schema.json` | Backlog's checker, and the runner reading a block's outcomes |
| Default lanes and conformance vectors | `resources/defaults/lanes.json`, `resources/conformance/*.json` | Backlog, when it seeds a configuration and in its tests |

### Sequence a Run

```meta
```

- **Does:** answer the configuration for a repository, pin its version at `start_run`, and return
  each next step, two steps run together, a gate, or done.
- **Returns:** Backlog's answer unchanged. `get_configuration` answers `none` where Backlog holds no
  configuration, and the runner then follows the built-in order.
- **Never:** changes an autonomy level. No tool in the group can.

### Hold a Gate

```meta
```

- **Does:** `wait_gate` waits until a person decides, a stand-in answers, or a fact clears;
  `decide_gate` records an answer given in chat.
- **Returns:** approve, revise, or decline, with who answered: a person or the stand-in. A fact gate
  returns cleared, or parked when its timeout passes.
- **Why:** the engine's three answers stay the only ones a run acts on. Backlog maps its own onto
  them and files any follow-up itself.

## Structure

```meta
related: [".devbook/arc42/05-building-block-view.md#surface-plugins"]
```

A proxy and three files, and nothing stored.

![delivery-backlog's components](c4:delivery-backlog)

### Endpoint

```meta
related: [".devbook/arc42/building-blocks/delivery-surface-backlog.md#endpoint"]
```

Where Backlog listens and how it is let in, resolved as
[delivery-surface-backlog's endpoint](delivery-surface-backlog.md#endpoint) resolves it. The token
comes from Backlog's token broker under the Backlog delivery grant, on a scope the sequencer's
tools need.

### Factory Contract

```meta
```

The blocks a lane is built from, and the rules Backlog checks on every save:

- Every required block is in each lane: Implement or Drafting, Review or Check Review, Build &
  Test for code, the ready check, Personal Validation, and the closing phases.
- The shared start is Update Base, then Scope, and every kind is in exactly one lane.
- No path reaches Create Pull Request without Personal Validation.
- Personal Validation takes only the default-branch condition, and no agent or model.
- Every cycle has a budget, and every edge is an outcome its block reports.
- No gate sits between Implement and Review that work together.
- A fact gate has a timeout, and `pr-checks` comes after Personal Validation.

## Runtime

```meta
related: [".devbook/arc42/06-runtime-view.md#a-flow-run"]
```

### A Run on a Factory Configuration

```meta
```

![A run on a factory configuration](c4:a-factory-run)

- **No configuration is the built-in order.** No sequencer in the tool list, `none` from
  `get_configuration`, or a Copilot session leaves the run as [A Flow Run](../06-runtime-view.md#a-flow-run)
  describes it.
- **A provider that stops answering fails the run.** Once a run started on a configuration it never
  falls back mid-run.

## Dependencies

```meta
related: [".devbook/arc42/building-blocks/delivery.md#dependencies"]
```

### Outbound

```meta
```

| Depends on | Pattern | Mechanism | Contract | Why |
| --- | --- | --- | --- | --- |
| [delivery](delivery.md#dependencies) | Conformist to a Published Language | Lists the sequencer's names, and the block ids and outcomes delivery publishes | `delivery.sequencer@1` in delivery's engine contract | The engine owns the group and the blocks; a provider answers them. |
| The Backlog desktop app | Conformist, at runtime only | Streamable HTTP to `127.0.0.1:<port>/mcp` with a bearer token, answers passed through | Backlog's sequencer tools under the delivery grant | Backlog owns the configuration and every decision about the order. |
| [The plugin kernel](../08-crosscutting-concepts.md) | Shared Kernel | Plugin folder, two manifests, marketplace entry, `mcp/<server>/` | [Chapter 8](../08-crosscutting-concepts.md) | It is packaged like everything else here. |

### Inbound

```meta
```

| Consumer | Pattern | Mechanism | Contract | What it relies on |
| --- | --- | --- | --- | --- |
| [delivery](delivery.md)'s flow runner, on Claude Code | Customer-Supplier, this block supplying | The group's names in the live tool list | `delivery.sequencer@1` | That `none` means the built-in order, and every other answer is Backlog's own. |
| The Backlog desktop app | Conformist | Reads the contract, the default lanes, and the vectors | The factory contract | That the vectors encode every rule the contract states. |
