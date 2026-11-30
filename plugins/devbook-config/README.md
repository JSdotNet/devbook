# devbook-config

The repository's stack configuration, and the way into the marketplace that writes it. It owns
`.devbook/config.json` — set up first, moved forward after — and answers *what is this, what
have I got, and how is this repository wired* from files on disk.

It is named for the file it writes, not for a plugin it needs: the `dependencies` array is
empty, `devbook` included. See
[the decision](../../.devbook/arc42/adr/plugin-boundaries.md).

## Installation

```bash
claude plugin marketplace add JSdotNet/devbook
```

Then enable `devbook-config` with `/plugin`. During development, add this working copy by path
instead of by repository.

## The seven skills

| Skill | Does |
| --- | --- |
| [`init`](skills/init/SKILL.md) | Writes a repository's `.devbook/config.json` for the first time, before any component initializes itself, then runs each adopted component's `init`. Refused where the config exists. |
| [`update`](skills/update/SKILL.md) | The whole stack, moved forward in one run: version drift, outstanding migrations, a fan-out to every adopted component's own `update`, and a re-validated config. |
| [`doctor`](skills/doctor/SKILL.md) | Diagnoses the installation and writes nothing: every stamp against disk, outstanding migrations, a stale or customized `AGENTS.md` section, an agent or provider a phase map binds that resolves to nothing — a retired one named with its successor — a key or flow map 1.14.0 retired, a leftover `model-selection.md`, a nightly refresh GitHub Actions may not open a pull request for, and installed against newest, each finding with the skill that fixes it. |
| [`report`](skills/report/SKILL.md) | Prints the setup report for the repository as it stands: every plugin's version and scope, what is adopted and bound, the procedures, the routines, this machine's overlays, and what `doctor` still finds open. Writes nothing. `init` and `update` close on it; run it by hand at any time. |
| [`ask`](skills/ask/SKILL.md) | Answers one question about the stack. Reads only. The state half comes from the report below, the concept half from walking the canon — plugin READMEs, the arc42 chapters — the kernel in chapter 8 among them — and `delivery`'s engine and surface contracts. |
| [`adoption`](skills/adoption/SKILL.md) | Reports where `ai/` no longer matches what is installed, enabled, and wired, and hands every edit to `delivery:flow-spec`. Reads only. |
| [`local`](skills/local/SKILL.md) | What is true of this machine: the stack-config overlay at the user or repository layer — your agent, model, and effort per phase among it — and `AGENTS.local.md`, all under your devbook config directory. It converts a retired `model-selection.md` into overlay phase entries and retires the file. The one skill here that writes outside the repository, and the one that never writes the committed config. `init` and `update` close by offering it. |

`devbook-config:adoption` is the one that writes nothing at all, and deliberately: `ai/` rates whether
people actually work a certain way, and the report can only see what is on disk. It says which
plugins, flows, and bindings a chapter's prose no longer matches, and leaves `status`,
**Adopted by**, **Evidence**, and **Limits** to a person — the same boundary `devbook-config:init`,
`devbook-config:update`, and `devbook-config:doctor` keep against a `components.<name>` stamp.

Both close on `report`, which fills the [setup report](resources/setup-report.md): what the
repository adopted, its procedures and routines, every plugin's version, and what that one run
changed. One shape for both, and for a report run by hand, is what lets a person compare an
update against the init before it.

`init` and `update` stay two skills rather than one that branches on detect. They answer
different questions — *what should this repository use?* against *is what it uses current?* —
and only the first is a conversation about intent. Merging them would put an interview in
front of an operation people run to change nothing.

The change lane is one more component, `openspec`, written by `devbook-openspec`. `init` asks
its three questions — is the OpenSpec CLI here, adopt the lane,
grill an idea before proposing — writes the `spec` and tracker bindings, the optional gates, and
`bindings["openspec.grill"]`, and leaves the rest to `devbook-openspec:init`. It never installs
the CLI. `update` fans out to `devbook-openspec:update`, `doctor` reports a missing or
out-of-range CLI and an unapproved change nobody has touched in a week, and `local` binds a
grill skill of your own.

The seven carry no prefix. `flow-`, `phase-`, and `schedule-` each mark a procedure's
scope against its neighbours in the same plugin; here the plugin name is the scope, and
`devbook-config:init` says everything a prefix would have. The verbs are OpenSpec's —
`init`, `update`, `doctor` — and so is every component's `init` and `update`.

## The report

[`scripts/report.mjs`](scripts/report.mjs) is what makes an answer checkable. It is
read-only, takes no network, and prints the path behind every fact:

```bash
node scripts/report.mjs --root <repository>
```

| Reads | To answer |
| --- | --- |
| The marketplace catalog, in the working tree and in the host's clone | What the newest published version of each plugin is — and whether the clone is stale, which is the usual reason "already latest" is wrong |
| The host's installed-plugin state | Which version of each plugin is actually on disk |
| The user, project, and local settings, merged nearest-last | Which plugins are enabled here |
| `.devbook/config.json` | The tracker and surfaces, each flow's phase map — every phase's agent, skill, model, effort, MCP servers, and chores — areas, policy switches, gates, and each component's stamp |
| The overlays — `config.local.json` under the user's devbook config directory for every repository and for this repository's `id` | Which layers this machine applies over the committed config, which engine keys and `ext.<plugin>` namespaces each touches, and which are absent — a machine with no user layer runs at the team's defaults, and the report says so and names `local` |
| Every 1.13.0 key in those files, and a `model-selection.md` beside the overlays | What 1.14.0 retired and is still there: `extensions`, `delivery.roles`, `delivery.mcp`, a gate on an extension point, a map under `flow-update-packages` or `flow-project` — each named with `delivery:update`, whose migration rewrites it — and a model-selection file nothing reads, named with `local` |
| `.mcp.json`, `.vscode/mcp.json`, `.github/mcp.json` | Which MCP servers the hosts can start here, against the ids each phase's `mcp` binds or the engine defaults — a server in use that no file declares is named |
| The devbook folders under `.devbook/` | Which of the five this repository adopted, and any stray root-level copy that has to move |
| The `skills/` folders of `delivery` and `delivery-schedule` | Which `flow-*`, `phase-*`, and `schedule-*` procedures the copies on disk ship |

It also prints a **scope** verdict per plugin, which is what `devbook-config:update` fans out
over. The three inputs are orthogonal — `installed` is a fact about this machine, `enabled`
about this checkout, and the `components.<name>` stamp about the repository and everyone who
shares it:

| Scope | Installed | Enabled | Stamped | The run |
| --- | --- | --- | --- | --- |
| `reconcile` | yes | yes | yes | Runs its `update` |
| `blocked` | no | – | yes | Reports and skips. **Never drops the stamp.** |
| `frozen` | yes | no | yes | Reports; offers to enable |
| `adoptable` | yes | yes | no | Asks once whether to adopt; runs its `init` on a yes |
| `enabled` | yes | yes | none by design | One line: a plugin that stamps nothing was adopted by enabling it |
| `available` | yes | no | no | One line |
| `out-of-scope` | no | – | no | A footnote |

`blocked` is the one worth stating twice: a stamp is committed and shared, and installed-ness
is personal and per-machine, so a component this machine lacks is skipped and left stamped.
Dropping the entry would un-adopt it for everyone on the next commit.

It cross-references the bindings against that same enabled set. A phase whose agent, skill,
or chore names a plugin nobody has enabled is flagged in place and collected under
**Bindings nobody has enabled**, which names both files — the config that binds it and the
settings that do not enable it. It is a warning and never a failure: `delivery`'s
[engine contract](../delivery/resources/engine-contract.md) makes an unreachable agent a
fallback rather than a stop, and enablement is personal to one checkout while a binding is
committed and shared.

`--json` prints the same model unrendered. `--marketplace <name>` reports a different catalog.

## What it never depends on

- **Any plugin here.** It names all of them and declares none. A plugin it cannot find is
  reported as `not installed` — the same degrade-rather-than-fail shape `delivery` uses for a
  phase whose agent or skill does not resolve. That is what keeps this outside the
  [layer](../../.devbook/arc42/08-crosscutting-concepts.md#layer) order rather than under it.
- **Writing anything a component owns.** `devbook-config:init` and `devbook-config:update` write the
  engine-owned keys and stop, and `doctor` writes nothing. Every `components.<name>` stamp stays
  with that component's own `init` and `update`, the only things that know what it materialized.
  That is also why `devbook:init` and `devbook:update` did not move here, and why `doctor` only
  runs devbook's migrations with `--check`: `devbook` ships the payload, the
  migrations, and the ledger, and a skill in this plugin has no supported path to any of them.

## Files

| Path | Holds |
| --- | --- |
| `.claude-plugin/plugin.json`, `.github/plugin/plugin.json` | The two manifests, agreeing on name, version, and description |
| `skills/init/SKILL.md` | First setup of the engine keys, before any component initializes |
| `skills/update/SKILL.md` | Version drift, migrations, re-validation |
| `skills/doctor/SKILL.md` | The installation diagnosis: stamps, ledger, `AGENTS.md` sections, unresolved providers, versions |
| `skills/report/SKILL.md` | The standing setup report, printed after `init` and `update` or on request |
| `skills/ask/SKILL.md` | The question-answering procedure |
| `skills/adoption/SKILL.md` | Adoption-record drift, handed to `flow-spec` |
| `skills/local/SKILL.md` | The machine-scope settings: overlays and `AGENTS.local.md` |
| `scripts/report.mjs` | The read-only report, run in place from this plugin root |
| `scripts/model-selection.mjs` | Turns a retired `model-selection.md` into the user-overlay phase entries that replace it, and writes nothing |
| `resources/setup-report.md` | The setup report `report` fills, and `init` and `update` close on: what is adopted, the procedures, the routines, the versions, and what this run changed |
| `resources/provider-resolution.md` | How `doctor` resolves every agent and provider id the effective configuration binds, and which unresolved id is hard |

## Known gap

The report reads one host's plugin state — the config directory, its installed-plugin file, its
marketplace clones, and its settings layers. Two things follow, and both are deliberate.

It is the only asset in this marketplace that still names a host's own paths, after
[`claude-desktop` and `copilot-app` were deleted](../../.devbook/arc42/adr/hosts.md)
for doing exactly that. Where a plugin is installed and whether it is enabled is a fact about a
host and about nothing else, so an asset answering it either names those files or answers
nothing, and nothing in a flow reads what this returns. The
[decision](../../.devbook/arc42/adr/plugin-boundaries.md)
records the divergence rather than leaving it silent. A slot would be the clean fix and the
engine's closed set has no member for *where this host keeps its plugins*.

And the other host keeps that state somewhere this repository has never written down, so there
its plugin rows come back empty while the catalog half still answers. The report says which
files it read and which were absent, so an empty table is legible rather than misleading.
