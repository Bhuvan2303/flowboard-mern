import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";

const app = createApp();
const http = request(app);
let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test("task workflow validates, creates, filters, updates, aggregates, and deletes", async () => {
  const invalid = await http.post("/api/tasks").send({ title: "  " });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, "VALIDATION_ERROR");

  const created = await http.post("/api/tasks").send({
    title: "Ship the onboarding notes",
    description: "Review the first-run experience",
    status: "in-progress",
    priority: "high",
    assignee: "Maya",
    dueDate: "2035-05-14"
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.title, "Ship the onboarding notes");
  const id = created.body.data._id;

  const secondTask = await http.post("/api/tasks").send({ title: "Plan user interviews", assignee: "Noor" });
  assert.equal(secondTask.status, 201);

  const filtered = await http.get("/api/tasks?status=in-progress&priority=high&search=onboarding");
  assert.equal(filtered.status, 200);
  assert.equal(filtered.body.count, 1);
  assert.equal(filtered.body.data[0]._id, id);

  const assignees = await http.get("/api/tasks/assignees");
  assert.equal(assignees.status, 200);
  assert.deepEqual(assignees.body.data, ["Maya", "Noor"]);

  const stats = await http.get("/api/stats");
  assert.equal(stats.status, 200);
  assert.equal(stats.body.data.total, 2);
  assert.equal(stats.body.data.byStatus["in-progress"], 1);
  assert.equal(stats.body.data.byPriority.high, 1);

  const updated = await http.patch(`/api/tasks/${id}`).send({ status: "done" });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.status, "done");

  const deleted = await http.delete(`/api/tasks/${id}`);
  assert.equal(deleted.status, 204);
  const missing = await http.delete(`/api/tasks/${id}`);
  assert.equal(missing.status, 404);
});

test("rejects malformed IDs, unsupported fields, bad enums, and malformed JSON", async () => {
  const badId = await http.patch("/api/tasks/not-an-id").send({ status: "done" });
  assert.equal(badId.status, 400);
  assert.equal(badId.body.error.code, "INVALID_ID");

  const extra = await http.post("/api/tasks").send({ title: "Allowed", owner: "unexpected" });
  assert.equal(extra.status, 400);

  const enumFailure = await http.post("/api/tasks").send({ title: "Bad status", status: "blocked" });
  assert.equal(enumFailure.status, 400);

  const impossibleDate = await http.post("/api/tasks").send({ title: "Bad date", dueDate: "2035-02-31" });
  assert.equal(impossibleDate.status, 400);

  const emptyDate = await http.post("/api/tasks").send({ title: "Empty date", dueDate: "" });
  assert.equal(emptyDate.status, 400);
  assert.equal(emptyDate.body.error.code, "VALIDATION_ERROR");

  const malformed = await http.post("/api/tasks").set("Content-Type", "application/json").send("{oops");
  assert.equal(malformed.status, 400);
  assert.equal(malformed.body.error.code, "INVALID_JSON");

  const route = await http.get("/api/no-such-route");
  assert.equal(route.status, 404);
  assert.equal(route.body.error.code, "NOT_FOUND");
});
