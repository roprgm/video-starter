# Project guidelines

- Write all repository content and application text in English.
- Give each function and module one responsibility. Keep encoding, storage, catalog access and presentation independently replaceable.
- Favor idiomatic React and readable TypeScript. Use braces, parenthesize multiline JSX, wrap long prop lists and move multi-step event handlers out of markup.
- Prevent avoidable layout shifts. Show expanded empty states only when the entire workflow is empty. Verify that persistent controls stay in place as items move between steps on mobile and desktop.
- Reserve responsive space for changing labels, previews, progress and actions. Use ellipses for long labels or a bounded scroll area for essential text. Check that state changes never push adjacent content around.
- Use Bun workspaces. Keep the React Router app, server adapters and end-to-end tests in `apps/web/`. Run the usual scripts from the repository root.
- Within `apps/web/`, register pages and resource routes in `src/routes.ts`. Keep route modules thin, feature UI in `src/features/` and platform adapters in `server/`. Keep `packages/video/` independent of the app, router and hosting provider.
- Keep reusable controls and UI library imports in `apps/web/src/components/ui/`, independent of routing and video logic. Place CSS modules beside the components they style.
- Use relative imports within a folder. Across folders use `@/` in the site, `#server/` on the server, `#video/` inside the package and `@app/video` exports for consumers. Avoid parent-relative imports.
- Keep media out of Git. Put local examples in the ignored `examples/` folder and generate synthetic test inputs at runtime.
- Follow current library conventions. Check upstream documentation, prefer the simplest maintainable design and resolve technical debt where it arises.
- Keep the test suite small and fast. Prefer end-to-end checks for important user journeys and regressions that are hard to catch in review. Avoid tests tied to implementation details.
- Make every feature verifiable locally or in an isolated preview without changing production. Document setup, sample inputs, commands and expected results in the README. Run the affected workflow before integration and report any unverified steps.
