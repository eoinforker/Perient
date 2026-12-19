# Design System Schema & Generic Archetype Index

Compact, brand-free contract and catalog for design-system projects using the `od-design-system-project/v1` schema.

## Contents

- `_schema/manifest-types.ts` — TypeScript contract types for `od-design-system-project/v1` (`manifest.json`).
- `_schema/manifest-assertions.ts` — Field validation primitives used by the manifest validator.
- `_schema/manifest.schema.ts` — Public entry point re-exporting types plus `parseDesignSystemProjectManifest` / `validateDesignSystemProjectManifest`.
- `_schema/tokens.schema.ts` — Layer A1/A2/B-slot `TOKEN_SCHEMA` and extension allowlist (self-contained copy of upstream `packages/contracts/src/design-systems/token-schema.ts`, excluding third-party/borderline extension keys).
- `_schema/defaults.css` — Fallback CSS custom property values mirroring every Layer A2 token in `tokens.schema.ts`.
- `archetypes.json` — Lightweight index of **57 verified brand-free generic style archetypes** (`id`, `name`, `category`, `description`, `tags`, `suggestedCraft`).

## Exclusions

Only the 57 generic style archetypes are indexed here (no HTML previews, SVGs, or font binaries are bundled). The following upstream packages are intentionally excluded:

- 87 third-party commercial, product, and game brand-inspired kits
- 4 open-source UI library packs (`ant`, `cloudflare-kumo`, `material`, `shadcn`)
- 4 borderline/event/brand-referencing packs (`levels`, `tom-modern`, `totality-festival`, `trading-terminal`)

## Provenance & License

- **Upstream:** [`nexu-io/open-design`](https://github.com/nexu-io/open-design) (`design-systems/` at commit `cf58d3857424853f2307c92566c48cdd314c2c12`, `v0.27.4`)
- **Copyright:** Copyright 2026 Open Design contributors
- **License:** Apache License 2.0 — see [`resources/licenses/open-design/LICENSE`](../licenses/open-design/LICENSE).
- **Changes:** Split `manifest.schema.ts` into modular files to stay within this repository's 300-line TypeScript budget; inlined `token-schema.ts` into `tokens.schema.ts` and removed excluded `BRAND_EXTENSIONS` keys; generalized one CJK font comment in `defaults.css`; indexed only the 57 generic archetypes' metadata.
