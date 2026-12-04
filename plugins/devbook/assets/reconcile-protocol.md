# Reconcile protocol

The shared detail behind `devbook:init` and `devbook:update`: the stamp devbook
writes, the assets it materializes, and what each of the six phases actually
does. Read it before running either skill; neither repeats it. Whatever checks an
installation without writing reads **The stamp** and **Rules that hold in every phase**.

Other plugins' `init` and `update` skills read one section of it: a payload-only component takes
**The stamp**'s two shared fields and its hash rules, and nothing else here describes
it: the three fields beside those, the asset table, and the six phases are devbook's
own. The reason is
`.devbook/arc42/adr/install.md`.

## One reconcile, four situations

First install, a version upgrade, a change in which folders are adopted, and a
migration are the same idempotent phases. The stamp says which one this is, and which
skill runs them: `devbook:init` where there is no stamp and refuses where there is one,
`devbook:update` for the other three and refuses where there is none:

| Situation | Detected by | What differs |
|---|---|---|
| New repository | no stamp file | It asks which folders to adopt. Everything after is identical. |
| New plugin version | stamped `pluginVersion` below the installed one | Runs the migration delta; re-materializes stale assets. |
| Adoption changed | `adopted` or `procedures.adopted` differs from what is on disk | Materializes what is newly needed; orphans what nothing claims. |
| Migration only | a shipped migration id absent from the ledger | Ledger forward, no asset movement. |

None of these is a separate procedure. Detect, resolve, plan, migrate,
materialize, stamp — every time.

## The stamp

`.devbook/config.json`, repo-scope and committed. devbook owns exactly
one entry inside it and never edits another component's — except where a
devbook migration renames an id another component's entry spells, or a
procedure it renamed where an engine key binds it, and nothing else there.

Five fields, and only devbook writes all five. Every component writes `pluginVersion`
and what it put in the repository — a `materialized` map for one that copies files,
its own selection key for one that does not — bar `schedule`, whose entry is a
repository's opt-in alone and carries no version, per `.devbook/arc42/adr/install.md`. The other three belong to a component
whose install rewrites content the repository authored, which is devbook alone:

```json
{
  "components": {
    "devbook": {
      "pluginVersion": "1.0.0",
      "contractVersion": 11,
      "adopted": ["arc42", "domain", "tech"],
      "procedures": { "adopted": ["run", "capture"] },
      "materialized": {
        ".devbook/_tools/devbook-meta": { "from": "1.0.0", "hash": "sha256:9f2c…", "managed": true },
        ".github/workflows/devbook-meta.yml": { "from": "1.0.0", "hash": "sha256:41ab…", "managed": true },
        "AGENTS.md#devbook": { "from": "1.0.0", "hash": "sha256:c0de…", "managed": true },
        ".agents/rules/devbook-arc42.md": { "from": "1.0.0", "hash": "sha256:b17e…", "managed": true },
        ".claude/rules/devbook-arc42.md": { "from": "1.0.0", "hash": "sha256:5a1d…", "managed": true },
        ".github/instructions/devbook-arc42.instructions.md": { "from": "1.0.0", "hash": "sha256:e3f0…", "managed": true },
        ".agents/skills/capture.md": { "from": "1.0.0", "hash": "sha256:7c21…", "managed": false }
      },
      "migrations": [
        { "id": "010-terms-live-in-domain-md", "applied": "2026-09-17" },
        { "id": "011-context-md", "applied": "2026-09-18" }
      ]
    }
  }
}
```

| Field | Means |
|---|---|
| `pluginVersion` | The devbook release that last reconciled this repository. |
| `contractVersion` | The schema contract the repository is on, for reporting. A migration runs on its id being absent from the ledger, never on a version comparison — which is why most upgrades reconcile to nothing. |
| `adopted` | Which devbook folders this repository maintains, without the leading dot — `changes` for the change folder. A migration's `appliesTo` is read against this list, and `procedures` in it matches whenever `procedures.adopted` — or, before `027-procedures-in-devbook`, a `components.devbook-procedures` entry — names any procedure. |
| `procedures.adopted` | Which repository-owned procedures — `run`, `capture`, `diagnose`, `estimate`, `prototype`, `c4-containers`, `c4-components`, `c4-code`, `test-evidence` — this repository adopted. Their files sit in `materialized` like any other copy. |
| `materialized` | Every file devbook copied in, and the one section it wrote, with the release it came from and the hash it had when it landed. |
| `managed: false` | The repository has taken ownership of that copy. Report drift on it; never write to it. |

**Hash rules**, so a stamp written on one machine reads the same on another:

- A file: `sha256:` over its UTF-8 content with every CRLF read as LF, so a checkout's
  line-ending setting never turns a shipped copy into a customized one.
- A folder (`.devbook/_tools/<tool>`): `sha256:` over the concatenation, for each file under
  it in sorted POSIX relative-path order, of the relative path, a newline, the file's content
  as above, and a newline.
- A section (`AGENTS.md#<name>`): the file rule over the lines between the two marker lines,
  markers excluded, ending in one newline.
| `migrations` | Append-only ledger of `{ "id", "applied" }` entries, one per migration folder run, oldest first. An entry may carry `"result": "not-applicable"` instead of `applied` where the migration's `appliesTo` names no adopted folder. An entry outlives its folder: a major release drops the folders below the floor, and the ledger keeps recording that they ran. |

`contractVersion`, `adopted`, and `migrations` are devbook's three, beside `procedures`; `pluginVersion`
and `materialized` are everyone's. A component that only copies files it owns needs
no ledger: a copy hashing to a release that component shipped is stale and gets
replaced, which *is* the migration, and a copy hashing to nothing shipped is the
repository's and is never overwritten, ledger or not. So a payload-only component
stamps two fields — or `pluginVersion` alone beside whatever selection it recorded
elsewhere — and neither ships a `migrations/` folder nor runs the six phases below. A
plugin that materializes nothing stamps nothing. A hand-written entry under `components` —
a surface's `sessionNaming`, per the configuration decision in the repository's devbook — is
that component's key, not a stamp: nothing reconciles it, and no plugin writes it.

What the stamp deliberately does not record: which plugins are installed, at what
version, by whom. That is personal and user-scope, and putting it here makes the
file wrong the moment a second person opens the repository.

## What devbook materializes

| From the plugin | Into the repository | When |
|---|---|---|
| `tools/devbook-meta/` | `.devbook/_tools/devbook-meta/` | always |
| `tools/devbook-tech/` | `.devbook/_tools/devbook-tech/` | `tech` adopted |
| `tools/scenarios/` | `.devbook/_tools/scenarios/` | `domain` adopted |
| `assets/workflows/devbook-meta.yml` | `.github/workflows/devbook-meta.yml` | GitHub Actions present |
| `assets/agents-section.md` | `AGENTS.md`, between `<!-- devbook:begin -->` and `<!-- devbook:end -->` | always |
| `assets/root-wrappers/CLAUDE.md` | `CLAUDE.md` | absent |
| `assets/root-wrappers/copilot-instructions.md` | `.github/copilot-instructions.md` | absent |
| `rules/<name>.md` | `.agents/rules/<name>.md` | per `rules/rules.json` |
| its `paths` from `rules/rules.json` | `.claude/rules/<name>.md` | with the rule |
| the same `paths`, comma-joined | `.github/instructions/<name>.instructions.md` | with the rule |
| `assets/procedures/skills/<name>.md` | `.agents/skills/<name>.md`, a wrapper per host beside it — `run` as a `.claude/skills/run-<name>/` recipe and a Copilot twin | per `procedures.adopted` |
| `assets/procedures/demo-template.html` | `.devbook/design/demo-template.html` | `prototype` and `design` adopted |

The workflow is edited on the way in — the branch name corrected and its path filters
trimmed to the adopted folders — which makes it customized from the first reconcile
onward, as intended: its hash matches no shipped release, so reconcile reports it and
leaves it alone. No `_meta/` index is materialized or committed.

The two root wrappers are the one asset created and never reconciled. `AGENTS.md` is
read natively by Copilot and not by Claude, so a repository owes each host a root file that
points at it: `CLAUDE.md` is an `@AGENTS.md` import, `.github/copilot-instructions.md` one
sentence. Both are copied only where absent and stamped `managed: false` from the first
reconcile — the file is the repository's from the moment it lands, and a later reconcile
reports drift on it and never writes to it. A present one, whatever it holds, is left alone.
The reason is `.devbook/arc42/adr/install.md`.

The `AGENTS.md` section is rendered whole rather than copied at all. It is generated
from the stamp's `adopted` list per `assets/agents-section.md`, keyed `AGENTS.md#devbook`,
and its hash is of the text between the markers as devbook wrote it. Every reconcile
renders it again and compares: text on disk still matching the stamped hash is managed,
and is rewritten when the fresh rendering differs — adoption moved, or the template did.
Text that no longer matches the stamped hash is customized: reported, left alone. Nothing
outside the markers is read or written. Absent `AGENTS.md` is created holding only the
section; present without the markers, the section is appended at the end.

The procedures are the trio with the ownership reversed: the copy under `.agents/skills/` is
the repository's from its first edit and the wrappers stay devbook's, per
`assets/procedures/skill-wrappers.md`.

The folder rules are materialized as a trio. A rule sitting in a plugin
is read by no host automatically, and the globs in `rules/rules.json` name folders in
this repository, the only place they resolve. So each rule lands as its own copy under
`.agents/rules/<name>.md`, verbatim, with a wrapper per host beside it — `.claude/rules/`
carrying `paths`, `.github/instructions/` carrying the same list comma-joined as
`applyTo` — each frontmatter and a single sentence pointing at the rule. Which rules ship,
and which adopted folder pulls each one in, is in `rules/rules.json`;
`assets/rule-wrappers.md` carries the three templates and the reasons.

Nothing is written to `.gitignore`. Every personal file — `AGENTS.local.md`, the stack-config
overlay — lives under the user's devbook config directory and never in a clone, so a
repository has nothing to ignore on devbook's behalf. The block that once did, keyed
`.gitignore#devbook`, is removed by migration `012-no-checkout-overlay`. No reconcile creates
a personal file either: writing an empty one is a decision only its owner can make, and an
empty overlay is worse than an absent one — it reads as a setting somebody chose.

`assets/routing-snippet.md` is never materialized. Routing policy is
repository-specific and is offered for the user to merge, never applied silently — and
it never goes inside the markers. Offer it only when a flow engine or specialist agents
are installed: with neither, it names nothing.

## The six phases

1. **Detect.** Read the stamp, the installed plugin version, and the actual disk
   state — which folders exist, what each materialized file hashes to. Disk wins
   on existence, the stamp wins on provenance. Never trust the stamp alone: a
   folder someone deleted is gone whatever the stamp says.

   A stamped `contractVersion` below `MINIMUM_CONTRACT_VERSION` in
   `tools/devbook-meta/graph.mjs` stops the reconcile here, before anything is
   planned: the migrations that would carry it forward no longer ship. Say which
   contract the repository is on, which the floor is, and that the way up is
   through the last release of the previous major — install that version, run
   `devbook:update`, then return. Never run the migrations that are present
   over a gap: a ledger with a hole in it is a repository nobody can reason about.

2. **Resolve.** Desired state is adopted folders × contract version × the asset
   table above. Ask the user only about genuinely new choices — which folders to
   adopt on a first install, a folder that has appeared on disk but is unstamped
   — and never re-ask what the stamp already answers.

3. **Plan.** Emit one diff table — `create`, `update`, `migrate`,
   `skip-customized`, `orphan` — and **write nothing**. This phase is what makes
   the skill safe to run against a repository nobody remembers configuring, so it
   is never skipped, not even when the plan is empty.

4. **Migrate.** Run the ledger forward, one migration at a time, oldest first.
   Each ships an idempotent `migrate.mjs`; call `--check` first, apply only if it
   exits `1`, then `--check` again to confirm. Record each in the ledger as it
   lands, or as `not-applicable` where its `appliesTo` names no adopted folder.
   A migration that prints `ask` lines needs a person's answer: put each to the
   person with its candidates, run it again with the flags the lines name, and
   repeat until none is left. An unanswered `ask` is a stop, not a failure.
   Stop at the first failure with the ledger reflecting exactly what was applied.

5. **Materialize.** Copy assets, overwriting only where the file's hash matches a
   release devbook shipped — that is stale, and stale gets replaced. A hash
   matching nothing ever shipped is customized: report it and leave it alone.
   Orphan anything no adopted folder claims any more; report it, do not delete.
   The `AGENTS.md` section follows the same rule, with the text between its
   markers standing in for the file.

6. **Stamp and verify.** Rewrite devbook's entry, run `devbook:validate`, and report
   what moved. A reconcile that ends with a failing check is reported as failing —
   never as "installed".

## Rules that hold in every phase

- Nothing is written before phase 3 has been shown.
- A customized file is never overwritten, in any phase, for any reason.
- A migration id is never invented, renamed, or removed from the ledger.
- devbook writes one component entry. Another component's entry, and the stamp's
  own top-level keys, belong to whoever owns them — except the entry of a component
  the marketplace retired, which a devbook migration removes because nothing else can.
