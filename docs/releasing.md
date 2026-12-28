# Versioning and releases

The source is public on GitHub. Releases go to npm as `@yossyi0323/flexible-calendar`; each one needs the owner's explicit approval.

## Version policy

Flexible Calendar uses [Semantic Versioning](https://semver.org/). Version numbers describe compatibility for consumers, not the size or number of commits.

| Change                                                                | Before 1.0                                 | From 1.0 onward                            |
| --------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------ |
| Backward-compatible bug fix                                           | Patch: 0.2.0 → 0.2.1                       | Patch: 1.2.0 → 1.2.1                       |
| Backward-compatible public feature                                    | Minor: 0.2.1 → 0.3.0                       | Minor: 1.2.1 → 1.3.0                       |
| Breaking public change                                                | Minor: 0.2.1 → 0.3.0, with migration notes | Major: 1.2.1 → 2.0.0, with migration notes |
| Public API deprecation                                                | Minor, with replacement guidance           | Minor, with replacement guidance           |
| Documentation, tests, or internal maintenance with no consumer impact | No release required                        | No release required                        |

SemVer treats 0.x as unstable; the pre-1.0 rules above are this project's additional policy. Patch releases must preserve compatibility even during 0.x. Reset lower version components when raising a higher component. When several changes ship together, use the highest required bump.

A fix that breaks documented behavior must be classified as breaking, even if its commit uses the `fix:` prefix. Performance improvements and dependency updates are classified by their effect on consumers.

### Public compatibility contract

The contract covers:

- Exports from the package's declared entry points, including TypeScript types, DOM APIs, and React/Vue adapters.
- Documented options, defaults, callbacks and payloads, rendering hooks, date/time semantics, and interaction behavior.
- The stylesheet entry point and documented public CSS tokens and classes.
- Documented runtime, browser, framework, and module-format support.

Removing or renaming a public option, requiring a previously optional field, changing a callback payload incompatibly, or dropping a supported environment is a breaking change. An optional feature that preserves existing behavior is normally a compatible addition.

Undocumented internals, deep imports outside declared entry points, private DOM structure, and structural CSS classes are not supported extension APIs. Examples and playground UI are not public library APIs. Explicitly documented public CSS classes remain covered by the contract.

### Initial release and 1.0

The first release is `0.1.0`. After it, collect pending changes under `Unreleased`. Choose the next version when preparing a release, not on every merge. Keep core, DOM, React, Vue, and CSS entry points on the same package version.

Release `1.0.0` when the maintainer is ready to maintain the documented public contract and supported environments under the post-1.0 rules. It does not require feature parity with another library or completion of every planned feature.

## Recording changes

Each PR must state its release classification: no release, patch, minor, or breaking. For breaking changes, state the old behavior, new behavior, and migration steps. During 0.x, “breaking” maps to a minor version bump; it remains explicitly labeled as breaking in release notes.

Add consumer-visible changes to the pending section of [CHANGELOG.md](../CHANGELOG.md), grouped as appropriate under Added, Changed, Deprecated, Removed, or Fixed. Label breaking entries explicitly and include migration guidance. Compatible additions should state when no migration is required. Write entries for consumers rather than copying commit messages.

Documentation-only, test-only, and internal changes without consumer impact need no changelog entry; explain the no-release classification in the PR. Conventional Commits help describe history but do not determine version bumps automatically.

## Release procedure

1. Review [features and differences](features.md), [date semantics](dates.md) and [verification](verification.md). Try all views in light/dark themes, keyboard operation and the intended touch devices.
2. Run `npm ci`, `npm run format:check`, `npm run check`, `npm run test:package`, and the browser suite after `npx playwright install`.
3. Run `npm pack --dry-run` and inspect the file list. Run `npm pack`, install that tarball in clean plain-TypeScript, React and Vue consumer projects, and verify the exports. `style.css` is a bundler asset, not a JavaScript module; the type-resolution checker excludes that asset entry only.
4. Prepare a release PR: choose the version using the policy above, update `package.json` and the root package version entries in `package-lock.json`, update version references in the README, and move the pending changelog entries under a `X.Y.Z — YYYY-MM-DD` heading. Leave a fresh `Unreleased` section and include migration instructions for breaking changes.
5. Merge the release PR after the checks pass and the owner approves the release. Wait for CI on `main` to pass too.
6. Tag the merged commit `vX.Y.Z` and push the tag. The [publish workflow](../.github/workflows/publish.yml) checks that the tag matches `package.json`, has a changelog section and is on `main`, reruns the non-browser checks, publishes to npm, and creates the GitHub Release from the changelog section.
7. Verify that the registry package, tag, and release all identify the same version and source.
8. Never replace a published version or move its tag to different code. Correct released defects in a new version. If publication fails partway through, check which artifacts exist before retrying, then rerun the workflow; it skips a version already on npm and a GitHub Release that already exists.

### First release only

npm lets a package use trusted publishing only after the package exists, so the owner publishes `0.1.0` by hand from a clean checkout of the merged release commit, using `npm login` and then `npm publish`. Push `v0.1.0` afterwards: the workflow sees the version on npm, skips publishing, and creates the GitHub Release.

### Trusted publishing

Later releases use [npm trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is stored in GitHub. In the package settings on npmjs.com, add a GitHub Actions trusted publisher with user `yossyi0323`, repository `flexible-calendar` and workflow filename `publish.yml`, and allow `npm publish`. Leave the environment name empty.

A new configuration expires unless it completes a publish within two days. Add it just before the second release, not right after the first.

Do not publish from an unreviewed working tree.

The package is ESM-only. Supported consumers use Node16/NodeNext ESM resolution or a modern bundler. CommonJS requires dynamic `import`; no legacy Node10 resolution bundle is shipped. The engine and DOM renderer do not need React/Vue. Framework users install the matching optional peer dependencies themselves.
