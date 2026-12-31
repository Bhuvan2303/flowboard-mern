# Flowboard — Product Requirements

## Problem and audience
Small teams need a lightweight shared view of what is queued, in progress, or finished, without the overhead of a large project-management suite. Flowboard is a single-board task tracker for teammates who need to capture and organize work quickly.

## Core workflows
1. View tasks grouped by workflow status and understand the board at a glance.
2. Create, edit, move, and delete tasks. Each task has a title, optional description, status, priority, due date, and assignee.
3. Search by task text and filter by status, priority, assignee, and due date; sort by due date or priority.
4. Inspect task counts and completion progress.
5. Persist changes using a Node.js/Express API and MongoDB via Mongoose.

## Functional requirements
- Three statuses: `backlog`, `in-progress`, and `done`.
- Priorities: `low`, `medium`, and `high`.
- Titles are required and bounded; optional text fields and enum/date inputs are validated on the API.
- Invalid IDs, malformed requests, missing records, and database errors return consistent, useful HTTP errors.
- Board updates refresh the displayed data; empty and loading states are understandable.
- The app must run locally with Node.js and MongoDB. Docker Compose supplies a local MongoDB option. Development without a configured MongoDB URI may use an explicitly ephemeral in-memory MongoDB; it must never be presented as durable storage.
- Automated tests exercise observable HTTP behavior against an isolated MongoDB Memory Server, never a shared/prod database.

## Assessment / documentation requirements
- Include project description, features, stack, architecture, setup/run/test instructions, demo/screenshot, and limitations in README.
- The assessment requires Code0 VS Code Extension usage and a report of 3–5 actual Code0 activities with independent verification and outcomes. This implementation environment does not expose VS Code or the Code0 extension. Do not claim Code0 was used. Provide an explicit, fill-in evidence template and mark this assessment item as pending until the developer performs and records genuine Code0 sessions.
- The candidate should be able to explain every implementation choice and verify the project independently.

## Out of scope
Authentication, multi-tenant permissions, real-time collaboration, notifications, file attachments, and production hosting. This is a focused internship assessment application, not a production-ready multi-user service.