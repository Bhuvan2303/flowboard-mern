import mongoose from "mongoose";

export const TASK_STATUSES = ["backlog", "in-progress", "done"];
export const TASK_PRIORITIES = ["low", "medium", "high"];

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 600, default: "" },
    status: { type: String, enum: TASK_STATUSES, default: "backlog", index: true },
    priority: { type: String, enum: TASK_PRIORITIES, default: "medium", index: true },
    assignee: { type: String, trim: true, maxlength: 60, default: "" },
    dueDate: { type: Date, default: null, index: true }
  },
  { timestamps: true, versionKey: false }
);

taskSchema.index({ title: "text", description: "text" });
taskSchema.index({ status: 1, priority: 1, dueDate: 1 });

export const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);
