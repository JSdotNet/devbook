---
name: update
description: 'Move a repository''s change lane forward after upgrading devbook-changes: replace the vendored change.mjs and the change-folder rule where unmodified, report customized ones, re-stamp. Refused where no components.changes stamp exists: run devbook-changes:init. Use when: "devbook-changes update", after a devbook-changes release.'
---

# devbook-changes update

Open the reply with `devbook-changes@<version>`, `version` read from `../../.claude-plugin/plugin.json`, not recalled.

Reconcile what `../init/SKILL.md` materialized with this release. What lands is init's table;
the stamp and hash rules are devbook's `assets/reconcile-protocol.md` under **The stamp**.

**Refuse when `components.changes` is absent**: say "not initialized, run
`devbook-changes:init`" and stop.

1. **Detect.** Hash every path in `components.changes.materialized` against its stamped hash:
   equal is replaceable, different is customized.
2. **Plan.** One table — `update`, `skip-customized`, `orphan` — and write nothing. A path this
   release no longer ships is an orphan: reported, never deleted.
3. **Materialize** only what step 1 found replaceable.
4. **Stamp** `pluginVersion` and `materialized`.
5. **Verify** with `node .devbook/_tools/devbook-changes/change.mjs check` and devbook's
   `build.mjs --check`, report, and leave the commit to the person.
