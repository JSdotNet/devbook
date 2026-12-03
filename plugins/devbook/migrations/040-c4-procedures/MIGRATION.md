# 040 — each generated C4 level is a repository procedure

```meta
contractVersion: 40
appliesTo: [arc42]
breaking: yes
```

## What

devbook ships no C4 generator any more. `devbook:c4-update` invokes three repository
procedures instead, one per generated level, each with a goal devbook fixes and a recipe the
repository owns:

| Level | Procedure | Recipe | Wrote, before |
| --- | --- | --- | --- |
| Containers | `c4-containers` | `.agents/skills/c4-containers.md` | `c4/generated/containers.dsl`, from `aspire describe` and `c4/aspire-map.json` |
| Components | `c4-components` | `.agents/skills/c4-components.md` | `c4/generated/components.dsl`, from the `.csproj` graph and `<C4Tags>` |
| Code | `c4-code` | `.agents/skills/c4-code.md` | `c4/generated/code.dsl` and `code/*.mmd`, from a Roslyn-loaded solution |

This migration, where `arc42` is adopted, for each level whose file sits under
`.devbook/arc42/c4/generated/`:

- Writes the recipe where none exists: the seed, its **Source** section saying to invoke the
  `app-defaults` skill of the same name — `app-defaults:c4-containers`, `app-defaults:c4-components`,
  `app-defaults:c4-code` — with the inputs the old generator read, and to skip the level and say so
  where that skill is not installed. It is stamped `managed: false`: the repository's from the
  moment it lands, like a run recipe.
- Keeps a recipe that is already there, stamping it `managed: false` when no entry records it.
- Adds the procedure to `components.devbook.procedures.adopted`, keeping every other byte of
  `.devbook/config.json` and its line endings.

The two wrappers of each adopted level are not written here: the materialize phase of the same
`devbook:update` creates them, as for any newly adopted procedure. A level with no generated
file is not adopted, and `update` reports it as available. `--check` exits `1` while a
generated level is unadopted or has no recipe.

## Why

devbook carried one stack's generators — Node scripts over `aspire describe` and `.csproj`
files, and a .NET console over Roslyn — and a .NET SDK in its CI for their sake. A repository
on any other stack could not generate a level at all. Now the goal is devbook's and the recipe
the repository's, and the .NET and Aspire generators live in `app-defaults`. The decision is
`.devbook/arc42/adr/c4-model.md`.

## What breaks

Without this migration, a repository whose generated levels came from the old generators would
have `c4-update` skip every level, and its generated files would stop being refreshed without
an error. With it, the levels keep refreshing once `app-defaults` serves the three skills;
until then each recipe skips its level and says why. `aspire-map.json`, each `<Description>`,
and each `<C4Tags>` stay where they are and keep their meaning.
