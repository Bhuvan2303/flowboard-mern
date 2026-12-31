# Flowboard — Architecture & Design

## Product architecture
Flowboard is a conventional MERN monorepo with an npm workspace root:

- `client/`: React + Vite single-page app; API requests use same-origin `/api` paths.
- `server/`: Express application, Zod request validation, Mongoose model, REST routes, seed utility, and Node's test runner integration tests.
- `server/index.js`: runtime entry. In development it mounts the Vite middleware in the same Express process (port 3000); in production it serves the built client and API from the same process.
- `docker-compose.yml`: opt-in local MongoDB service, persisted to a named Docker volume.
- Automated API tests start a separate ephemeral MongoDB Memory Server instance; they do not touch user or production data.

### Data and API
`Task` fields: `title`, `description`, `status` (`backlog | in-progress | done`), `priority` (`low | medium | high`), `assignee`, `dueDate` (nullable), and timestamps. Mongoose schema validation and indexes backstop the HTTP contract.

- `GET /api/health`: unauthenticated liveness and Mongo connection state.
- `GET /api/tasks`: list with optional text, status, priority, assignee, due-date, and sort query parameters.
- `POST /api/tasks`: create after schema validation.
- `PATCH /api/tasks/:id`: validate and update allowed fields.
- `DELETE /api/tasks/:id`: delete one task.
- `GET /api/stats`: counts by status and priority plus completion rate.

Errors use a consistent JSON envelope. `/api/*` never falls through to the React SPA. No credentials or external service keys are required.

## Selected visual design: Paper Ledger

- **Design movement:** Contemporary editorial stationery, translated into a warm, tactile productivity workspace.
- **Core principles:** Calm hierarchy; low-friction scanning; warm-but-legible contrast; controls appear exactly where they are needed.
- **Color philosophy:** Soft ivory `#F4EFE6` creates a reassuring paper-like canvas. Ink `#25241F` anchors information. Restrained terracotta `#C96A4A` marks the primary action and active states; muted sage and sand differentiate workflow lanes without competing with task content.
- **Layout paradigm:** A narrow persistent navigation rail and a broad, horizontally flowing three-lane work surface. Compact summary and filter controls precede the board; task details remain in-place through a focused dialog.
- **Signature elements:** Fine ink-like dividers; warm paper surfaces with subtle grain-free depth; small terracotta status marks and numbered lane counts.
- **Interaction philosophy:** Direct and reversible. Create/edit flows use a single dialog; task movement uses a visible status control; destructive removal asks for confirmation. Filters/search announce and preserve the current board context.
- **Animation:** Short (140–200ms) opacity/translate transitions for dialogs and hover states. Respect `prefers-reduced-motion`; no motion is required to understand state.
- **Typography system:** DM Sans for headings and interface text, using a restrained scale: 12px metadata, 14px task content, 16px body, 24px section headings. System fallbacks keep the app usable offline.
- **Brand essence:** A small-team work board that feels as clear and unhurried as a well-kept paper planner. Personality: composed, tactile, practical.
- **Brand voice:** Clear, human, matter-of-fact. Examples: “Make room for the next thing.” “A small step still moves the work forward.”
- **Wordmark & logo:** “flowboard” in a lower-case editorial wordmark paired with a simple terracotta page-corner/check glyph built from CSS/SVG primitives.
- **Signature brand color:** Terracotta `#C96A4A`.

## Known limitations
No user accounts or server-side authorization; the app is intended for a local assessment/demo. The optional no-URI development fallback is ephemeral and in-memory. A real MongoDB URI or local Compose database is required for durable persistence. No production deployment link is supplied. Code0 extension activity is pending external verification because the extension is unavailable in the implementation environment.