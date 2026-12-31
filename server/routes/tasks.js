import { Router } from "express";
import mongoose from "mongoose";
import { Task, TASK_STATUSES, TASK_PRIORITIES } from "../models/Task.js";
import { createTaskSchema, listTasksQuerySchema, updateTaskSchema } from "../validation/tasks.js";

export const taskRouter = Router();

function parseOrThrow(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error("Please check the submitted fields.");
    error.status = 400;
    error.code = "VALIDATION_ERROR";
    error.details = result.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
    throw error;
  }
  return result.data;
}

function validIdOrThrow(id) {
  if (!mongoose.isValidObjectId(id)) {
    const error = new Error("This task ID is not valid.");
    error.status = 400;
    error.code = "INVALID_ID";
    throw error;
  }
}

function filtersFromQuery(query) {
  const filters = {};
  if (query.status) filters.status = query.status;
  if (query.priority) filters.priority = query.priority;
  if (query.assignee) filters.assignee = { $regex: query.assignee.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filters.$or = [{ title: { $regex: escaped, $options: "i" } }, { description: { $regex: escaped, $options: "i" } }];
  }
  const now = new Date();
  if (query.due === "overdue") filters.dueDate = { $lt: new Date(now.toISOString().slice(0, 10)), $ne: null };
  if (query.due === "upcoming") filters.dueDate = { $gte: new Date(now.toISOString().slice(0, 10)), $ne: null };
  return filters;
}

const priorityRank = { high: 0, medium: 1, low: 2 };

taskRouter.get("/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  res.json({ status: "ok", database: states[mongoose.connection.readyState] ?? "unknown", timestamp: new Date().toISOString() });
});

taskRouter.get("/tasks", async (req, res, next) => {
  try {
    const query = parseOrThrow(listTasksQuerySchema, req.query);
    const rows = await Task.find(filtersFromQuery(query)).lean();
    const { sortBy, order } = query;
    const direction = order === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (sortBy === "priority") return (priorityRank[a.priority] - priorityRank[b.priority]) * direction;
      if (sortBy === "createdAt") return (new Date(a.createdAt) - new Date(b.createdAt)) * direction;
      if (!a.dueDate || !b.dueDate) return a.dueDate ? -1 : b.dueDate ? 1 : 0;
      const left = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      const right = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
      return (left - right) * direction;
    });
    res.json({ data: rows, count: rows.length });
  } catch (error) { next(error); }
});

taskRouter.get("/tasks/assignees", async (req, res, next) => {
  try {
    const assignees = await Task.distinct("assignee", { assignee: { $nin: [null, ""] } });
    res.json({ data: assignees.sort((a, b) => a.localeCompare(b)) });
  } catch (error) { next(error); }
});

taskRouter.post("/tasks", async (req, res, next) => {
  try {
    const input = parseOrThrow(createTaskSchema, req.body);
    const task = await Task.create({ ...input, dueDate: input.dueDate ? new Date(`${input.dueDate}T00:00:00.000Z`) : null });
    res.status(201).json({ data: task });
  } catch (error) { next(error); }
});

taskRouter.patch("/tasks/:id", async (req, res, next) => {
  try {
    validIdOrThrow(req.params.id);
    const input = parseOrThrow(updateTaskSchema, req.body);
    if (typeof input.dueDate === "string") input.dueDate = new Date(`${input.dueDate}T00:00:00.000Z`);
    const task = await Task.findByIdAndUpdate(req.params.id, input, { returnDocument: "after", runValidators: true });
    if (!task) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Task not found." } });
    return res.json({ data: task });
  } catch (error) { return next(error); }
});

taskRouter.delete("/tasks/:id", async (req, res, next) => {
  try {
    validIdOrThrow(req.params.id);
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Task not found." } });
    return res.status(204).end();
  } catch (error) { return next(error); }
});

taskRouter.get("/stats", async (req, res, next) => {
  try {
    const [statuses, priorities, total] = await Promise.all([
      Task.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Task.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
      Task.countDocuments()
    ]);
    const byStatus = Object.fromEntries(TASK_STATUSES.map((key) => [key, 0]));
    const byPriority = Object.fromEntries(TASK_PRIORITIES.map((key) => [key, 0]));
    statuses.forEach(({ _id, count }) => { byStatus[_id] = count; });
    priorities.forEach(({ _id, count }) => { byPriority[_id] = count; });
    res.json({ data: { total, byStatus, byPriority, completionRate: total ? Math.round((byStatus.done / total) * 100) : 0 } });
  } catch (error) { next(error); }
});
