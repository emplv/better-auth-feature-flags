# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0] — 2026-12-02

### Added

- `metadata` on features: a free-form JSON object (`FeatureMetadata`, `Record<string, unknown>`), e.g.
  `{ module: "sales" }` to group features. `createFeature` and `updateFeature` accept it, and every endpoint that
  returns features returns it as an object (`null` when unset). On update it replaces the whole object, `null`
  clears it and leaving it out keeps it. Anything else is refused with `metadata must be a JSON object or null`.
- `parseFeatureMetadata(stored)` exported from the server entry, for code that reads the `feature` table directly.
- Tests (`npm test`): unit tests for the metadata conversion and endpoint tests on better-auth's memory adapter.
  The publish workflow runs them before publishing.

### Changed

- **Schema:** new nullable string column `feature.metadata`. Consumers add it with their usual better-auth
  migration (`npx @better-auth/cli migrate` / `generate`) or by hand (Prisma: `metadata String?`). It holds JSON
  text rather than using better-auth's `"json"` type, because the adapters do not store `"json"` alike: the Prisma
  adapter writes a JSON string into a `Json` column. The plugin converts the value both ways.

### Fixed

- `createFeature`, `updateFeature`, `toggleFeature` and `setFeatureFlag` read their body from `ctx.body` instead
  of `ctx.request.json()`. Under better-auth 1.7 the request body is already consumed before the endpoint runs,
  so over HTTP these four failed with `Body is unusable: Body has already been read`, and called through
  `auth.api.*` they had no body at all.

### Known issues

- Errors these endpoints return (`{ error }`) reach the client with HTTP status 200, not the status the code sets.
  Unchanged in this release.

## [0.3.1] — 2026-11-25

### Security

- Raised the `better-auth` peer dependency floor from `^1.7.2` to `^1.7.7`. Versions
  `1.4.0-beta.18`–`1.7.6` pull in a vulnerable `@better-auth/drizzle-adapter`
  ([GHSA-44jh-23m7-hpcf](https://github.com/advisories/GHSA-44jh-23m7-hpcf)). With the new floor,
  installing this plugin no longer accepts a vulnerable host version.
- Refreshed the dev lockfile (`better-auth` 1.7.28, `zod` 4.6.7, `defu` 6.1.7). `npm audit` now
  reports 0 vulnerabilities.

### Notes

- No source or API changes. Builds and typechecks against both `better-auth@1.7.7` (the floor) and
  `1.7.28` (the latest 1.7.x).

## [0.3.0] — 2026-08-31

### Changed

- **BREAKING (peer dep):** Bumped `better-auth` peer dependency from `^1.6.9` to `^1.7.2`.
- **BREAKING (client types/runtime):** Client actions are now namespaced under `features`
  in `getActions`, matching the documented `authClient.features.*` API. Calls are served by
  typed closures (correct HTTP methods) instead of better-auth's dynamic path proxy, and the
  flat root-level actions (`authClient.createFeature`, ...) no longer exist.
- `featureFlagsClientPlugin()` now returns the precise `FeatureFlagsClientPlugin` literal type
  instead of the widened `BetterAuthClientPlugin`. better-auth 1.7's client inference collapses
  every plugin's API to `never` when any plugin in the array is widened; with this release,
  `createAuthClient` infers `authClient.features.*` directly and consumer-side casts can be removed.
- `featureFlagsPlugin()` (server) likewise returns its literal type so `auth.api.*` endpoint
  inference works under better-auth 1.7.

### Removed

- The `declare module "better-auth/client"` augmentation of `BetterAuthClient`; the interface
  no longer exists in better-auth 1.7 and actions are now inferred without it.

### Notes

- `FeatureFlagsClientPlugin.getActions` is deliberately typed without its `$fetch` parameter:
  referencing `BetterFetch` in the public declaration ties it to this package's copy of
  `@better-fetch/fetch` and breaks assignability against the host app's copy.

## [0.2.0] — 2026-05-06

### Changed

- **BREAKING (peer dep):** Bumped `better-auth` peer dependency from `^1.4.13` to `^1.6.9`.
  Consumers must upgrade to `better-auth@1.6.9` (or any compatible 1.6.x release) before installing this version.

### Notes

- Plugin source uses only stable `better-auth` public API (`BetterAuthPlugin`, `createAuthEndpoint`,
  `sessionMiddleware`, `BetterAuthClientPlugin`); no internal-API changes were required.
- See [better-auth v1.5 release notes](https://github.com/better-auth/better-auth/releases/tag/v1.5.0)
  and [v1.6 release notes](https://github.com/better-auth/better-auth/releases/tag/v1.6.0)
  for upstream breaking changes consumers may need to address in their own apps
  (notably `freshAge` semantics and the `apiKey` plugin moving to `@better-auth/api-key`).
