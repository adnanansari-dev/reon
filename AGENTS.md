# Working on VetMate

VetMate is a Next.js App Router and TypeScript application for livestock keepers and veterinarians. Read the relevant source before describing a feature as available. The README and journals also describe designs and future work.

## Project boundaries

- Use `app/` for pages, layouts and server endpoints. Public landing sections live in `components/`, usually alongside their display data. The signed-in keeper interface lives in `livestock/`.
- Keep changes within the requested feature. A landing-page edit should not change authentication, onboarding, dashboard behavior or the chat API. Prefer styles scoped to the page when a global change would affect other screens.
- Match the surrounding TypeScript, React and Tailwind conventions. Reuse existing components and types. Keep server-only work on the server and add client components where interactions or browser APIs require them. Add dependencies only when the project needs them.

## Design and accessibility

- Follow `design-system.md` for the palette, surface shapes and motion guidance. Preserve the established visual identity, floating navbar and desktop layout. The landing page specifically uses self-hosted Plus Jakarta Sans. Preserve that approved choice even though the general design guide lists Geist.
- Support smartphones, tablets, laptops and wide desktops. For significant landing layout changes, check 320, 375, 390, 430, 768, 1024, 1366, 1920, 2560 and 3840 CSS pixels. Check content inside cards and dialogs as well as page-wide overflow.
- Empty screenshot containers reserve space for real VetMate application screenshots. Preserve their dimensions and responsive layout. Leave them empty until real screenshots are supplied. Do not insert stock, generated or mock images or request nonexistent assets.
- Use semantic links, buttons and headings. Keep keyboard focus visible, touch targets usable, and dialogs scrollable with focus returned to the opener. Respect reduced motion and pause unnecessary off-screen animation. Keep the page usable while scripts and fonts load.

## Security and product messaging

- Never expose API keys, credentials, session tokens or environment variable values in client code, tool output, logs, screenshots, documentation or commits. Keep local environment files and other secret-bearing files out of Git.
- Treat browser input and model output as untrusted. Check permissions on the server before serving private data or calling paid services. Validate inputs and return useful errors without exposing internal details.
- Distinguish working features from the roadmap. Publish clinical, privacy, security, offline and reliability claims only when supported by the implementation and appropriate evidence.

## Verification, communication and Git

- Inspect status and diffs before editing. Preserve unrelated uncommitted work, including untracked files. Review the precise file list and any mixed-purpose changes before proposing a commit.
- Verify changes in proportion to their scope. For a landing release, run TypeScript, ESLint and a production build. Open the page in a browser and check affected links, interactions, styles, fonts and media requests. Report any errors, warnings or checks that could not be completed.
- Explain significant technical decisions in beginner-friendly language. State what changed, why it matters to the user, and how it was checked.
- Use focused conventional commit messages such as `fix(landing): repair mobile navigation` or `docs: add project instructions`. Never commit, push or deploy without the owner's explicit approval for that action.
- **Development journals belong to the owner.** The owner writes them at the end of each development day. Agents may read them for context. Never create, update, rename or otherwise modify journal entries, including as part of a documentation task.
