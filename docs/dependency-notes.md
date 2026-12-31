# Dependency notes

During implementation, the initial `npm audit` reported five advisories in the then-installed Mongoose, MongoDB Memory Server, and Zod releases. The app was moved to patched compatible major versions rather than suppressing the findings: Mongoose `9.14.2`, MongoDB Memory Server `12.1.0`, and Zod `4.6.7`. The resulting full audit reported **0 vulnerabilities**. The locked versions are recorded in `package-lock.json`.

Mongoose 9 requires Node.js `20.19.0` or later. Its upstream migration guide identifies the breaking changes and deprecates `new: true` on find-and-update; Flowboard uses `returnDocument: "after"` and the root engine requirement reflects the minimum version.

The Zod 4 migration guide notes updates to issue formats but keeps the common `path` and `message` fields; the API maps `safeParse().error.issues` into field-level response details. The MongoDB Memory Server 12 notes call out distro mapping changes and updated default MongoDB binaries; the complete isolated test suite was rerun against the upgraded version.

## Upstream references

- Mongoose 8→9 migration guide: <https://mongoosejs.com/docs/migrating_to_9.html>
- Zod 4 changelog/migration guide: <https://zod.dev/v4/changelog>
- MongoDB Memory Server release notes: <https://github.com/typegoose/mongodb-memory-server/releases>
