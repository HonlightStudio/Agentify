# Architecture and contributing

The scanner runs before deployment. It navigates approved links, combines observed facts and local AST hints in a versioned file, and keeps manual overrides separate. Review each artifact. The service reads public knowledge at startup and selects a path by breadth-first search.

The runtime imports no scanner or .NET code. Preact draws a Shadow DOM view. Native DOM code resolves targets and coalesces mutations. The guide moves from locating to waiting, paused or recovering, then completed or cancelled. Only host-authored flows resume across documents. AI plans pin live elements and require a new request after replacement. Local matching uses words in titles. It does not interpret general language.

The optional Minimal API accepts recent client history and returns a constrained plan. There is no user database or shared prompt cache. Extend IProvider for a different protocol. Demo mode is deterministic. Use a real endpoint to evaluate model quality.

## Maintainer workflow

Run `pnpm verify` after installing browsers, `dotnet test server/server.slnx` and `node --test tests/integration/manifest.mjs`. Check English and Persian layouts, cancellation, private-field filtering and the effects of route changes. Add synthetic regression fixtures. Document public API changes and provide before and after screenshots for visual changes. Start with a focused pull request and explain the user-visible result. See CONTRIBUTING.md in the repository root for package and capture instructions.
