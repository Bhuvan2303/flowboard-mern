import { z } from "zod";

const status = z.enum(["backlog", "in-progress", "done"]);
const priority = z.enum(["low", "medium", "high"]);
const isCalendarDate = (value) => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const dueDate = z.union([
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD for dueDate").refine(isCalendarDate, "Invalid dueDate"),
  z.null()
]);

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  description: z.string().trim().max(600).optional().default(""),
  status: status.optional().default("backlog"),
  priority: priority.optional().default("medium"),
  assignee: z.string().trim().max(60).optional().default(""),
  dueDate: dueDate.optional().default(null)
}).strict();

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(600).optional(),
  status: status.optional(),
  priority: priority.optional(),
  assignee: z.string().trim().max(60).optional(),
  dueDate: dueDate.optional()
}).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export const listTasksQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: status.optional(),
  priority: priority.optional(),
  assignee: z.string().trim().max(60).optional(),
  due: z.enum(["overdue", "upcoming"]).optional(),
  sortBy: z.enum(["dueDate", "priority", "createdAt"]).optional().default("dueDate"),
  order: z.enum(["asc", "desc"]).optional().default("asc")
}).strict();
