# 039 — the committed index leaves with devbook-derived

```meta
contractVersion: 39
appliesTo: [arc42, domain, tech, design, ai]
breaking: no
```

## What

`devbook-derived` is retired from the marketplace, and nothing ships to keep a committed
`_meta/` index, the rendered C4 views, or their refresh paths current. A repository that ran
`devbook-derived:init` still holds its `components.derived` stamp and what it materialized,
and no `update` of that plugin will ever touch them again.

This migration, while `components.derived` is present:

- Deletes each path its `materialized` lists — `build/Update-DevbookIndex.ps1`,
  `.devbook/_tools/c4-render/`, the `devbook-derived-artifacts` rule and its two host
  wrappers — when the path hashes to what landed or to any release `devbook-derived` shipped,
  stamped or not, and its entry is not `managed: false`. A key that resolves outside the
  repository is never deleted.
- Asks about the `devbook-meta-nightly.yml` and `devbook-meta-drift.yml` workflows, which
  `init` edited as they landed and so never hash to a release. Left, the nightly would
  recreate `_meta/` and open a refresh pull request every night. Each prints an `ask:`
  line, and nothing is written until the run is repeated with `--remove-workflows` or
  `--keep-workflows`.
- Removes the `AGENTS.md` section between `<!-- devbook-derived:begin -->` and
  `<!-- devbook-derived:end -->` on the same terms.
- Deletes every `_meta/` folder under `.devbook/` outside `_tools/`: generated files nothing
  refreshes any more.
- Removes `components.derived` from `.devbook/config.json` last, keeping every other key and
  the file's line endings.

A customized path, or one stamped `managed: false`, is printed as `left:` and stays for a person
to delete. `--check` exits `1` while the stamp entry exists; with none, the migration has
nothing to do.

## Why

The plugin was adopted nowhere but the repository that authored it, and its version there had
fallen twenty releases behind. Its stamp's writer is gone, so devbook, which runs the ledger,
removes the entry. The decision is `.devbook/arc42/adr/checks-and-indexes.md`.

## What breaks

Nothing the marketplace reads. A reader outside it that opened the committed `_meta/` files —
the Backlog desktop app, spec-manager — runs `node .devbook/_tools/devbook-meta/build.mjs --print`
or `--write` itself. A `.claude/settings.json` deny on `Read(_meta/**)`, offered by the plugin
and never applied by it, is the repository's to keep or remove.
