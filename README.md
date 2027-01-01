# Flowboard

**Flowboard** is a calm, small-team task board for collecting work and moving it from “up next” to “finished.” It is a full-stack internship assessment project built with MongoDB, Express.js, React, and Node.js.

![Flowboard team board preview](docs/flowboard-preview.png)

## Features

- Three-lane board with drag-and-drop task movement and a compact list view.
- Create, edit, and delete tasks with validation, status, priority, optional due date, and assignee.
- Search and filter by status, priority, assignee, and due date; sort by due date, priority, or date added.
- Summary counts and completion percentage, plus clear loading, empty, and API error states.
- Responsive editorial “Paper Ledger” styling, keyboard-visible focus, and reduced-motion support.
- Express REST API backed by Mongoose/MongoDB, with Zod request validation and consistent error responses.
- Integration tests exercise HTTP requests against an isolated MongoDB Memory Server.

## Technology

| Layer | Technologies |
|---|---|
| UI | React 18, Vite, lucide-react |
| API | Node.js 20+, Express 4, Zod |
| Storage | MongoDB 7+, Mongoose 9 |
| Tests | Node test runner, Supertest, MongoDB Memory Server |
| Local infrastructure | npm workspaces, Docker Compose, optional Docker production image |

## Architecture

The repository is an npm-workspace monorepo. `client/` contains the React interface, `server/` contains the Express API and Mongoose domain model, and the root contains the local MongoDB Compose service and production Dockerfile. In development, Express and Vite share one port; in production, Express serves the built React app and API from the same process.

```mermaid
flowchart LR
  Browser[React client] -->|same-origin /api| Express[Express REST API]
  Express --> Validation[Zod request validation]
  Express --> Model[Mongoose Task model]
  Model --> Mongo[(MongoDB)]
  Tests[Supertest integration tests] --> Express
  Tests -->|isolated fixture| MemoryMongo[(MongoDB Memory Server)]
```

More detail is in [`architecture.md`](architecture.md) and [`requirements.md`](requirements.md).

## Setup and run

Requirements: Node.js 20.19.0 or newer and npm. To use durable local storage, install Docker Desktop/Engine with Compose or have a MongoDB instance available.

```bash
# 1. Install the workspaces
npm install

# 2. Start MongoDB locally (optional if using your own MongoDB URI)
docker compose up -d mongodb

# 3. Configure the database and port
cp .env.example .env
# Default URI: mongodb://127.0.0.1:27017/flowboard

# 4. Add the sample tasks (safe to repeat; does not delete existing tasks)
npm run seed

# 5. Start the app
npm run dev
```

Open `http://localhost:3000`. The same Express process serves the React/Vite development app and `/api` endpoints. For a quick disposable local preview, remove/unset `MONGODB_URI` and run `npm run dev`: development then starts an ephemeral MongoDB Memory Server. **That preview database is deleted when the process stops.** Production startup requires `MONGODB_URI` and refuses to silently use an in-memory database.

To stop the local database, run `docker compose down`. The named `flowboard-mongo` volume keeps its data; remove it only if you intend to delete the local database with `docker compose down -v`.

## Tests and production build

```bash
npm test       # HTTP/API integration tests against a disposable MongoDB Memory Server
npm run build  # optimized React bundle in client/dist
npm start      # production Express server; requires MONGODB_URI
```

The test fixture is separate from local or hosted databases. The suite verifies invalid input, unknown fields, malformed JSON, CRUD behavior, search/filter queries, stats, and not-found/invalid-ID responses. The first MongoDB Memory Server run may download its MongoDB binary if one is not cached. Dependency remediation and upstream compatibility references are documented in [`docs/dependency-notes.md`](docs/dependency-notes.md).

## API reference

All API responses are JSON except `DELETE /api/tasks/:id`, which returns `204 No Content` on success. Errors use `{ "error": { "code": "...", "message": "...", "details": [] } }` where details apply.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Liveness and MongoDB connection state |
| `GET` | `/api/tasks` | List/filter/sort tasks |
| `GET` | `/api/tasks/assignees` | List distinct assignee filter options, independent of active task filters |
| `POST` | `/api/tasks` | Create a task |
| `PATCH` | `/api/tasks/:id` | Update task fields |
| `DELETE` | `/api/tasks/:id` | Delete a task |
| `GET` | `/api/stats` | Total, per-status/per-priority counts, completion rate |

List query parameters: `search`, `status=backlog|in-progress|done`, `priority=low|medium|high`, `assignee`, `due=overdue|upcoming`, `sortBy=dueDate|priority|createdAt`, and `order=asc|desc`.

Example:

```bash
curl 'http://localhost:3000/api/tasks?status=in-progress&priority=high&sortBy=dueDate'
curl -X POST http://localhost:3000/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Review onboarding","priority":"high","assignee":"Maya","dueDate":"2030-06-15"}'
```

## Screenshots / demonstration

The screenshot above is captured from the running application. For a narrow-screen view, open the [mobile board screenshot](docs/flowboard-mobile.png). Run `npm run dev` and open `http://localhost:3000` for the interactive demo. `npm run seed` fills the board with five repeatable example tasks so board movement, filters, and summary counts are visible.

## AI development tool — Code0

An AI-assisted development session used [CodeZero in VS Code](https://marketplace.visualstudio.com/items?itemName=frigga.code0) with the OpenRouter free provider for three read-only reviews.

- Traced task creation through request validation, Mongoose and error handling. The route, schema and middleware were checked against the explanation.
- Reviewed date validation. The empty-string case was checked and an HTTP regression assertion was added. The MongoDB integration suite passed.
- Traced board drag-and-drop through the PATCH request and error toast. Source inspection confirmed that a drop updates immediately and failures display a temporary message.

The [Code0 activity log](docs/code0-activity-log.md) contains the prompts, checks and outcomes.

## Known limitations

This is an assessment/demo app, not a production multi-user service: it has no login, authorization, tenant isolation, audit trail, or real-time collaboration. Everyone using the same configured database sees the same board. List filtering is intended for a small dataset and there is no pagination. The unauthenticated local Compose service is for local development only; use an appropriately secured MongoDB deployment, environment secrets, and authentication before public production use. No hosted demo is published.

## License

MIT; see [`LICENSE`](LICENSE).
