import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { Task } from "./models/Task.js";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../.env") });

const sampleTasks = [
  { title: "Map the first-run journey", description: "Sketch the smallest useful onboarding path.", status: "in-progress", priority: "high", assignee: "Maya", dueDate: daysFromNow(1) },
  { title: "Polish the empty states", description: "Give every blank screen a helpful next step.", status: "backlog", priority: "medium", assignee: "Leo", dueDate: daysFromNow(3) },
  { title: "Review mobile spacing", description: "Check the board at narrow viewport widths.", status: "backlog", priority: "low", assignee: "Ari", dueDate: null },
  { title: "Ship the status summary", description: "Show a calm snapshot of what is moving.", status: "done", priority: "medium", assignee: "Maya", dueDate: daysFromNow(-1) },
  { title: "Collect launch feedback", description: "Ask three teammates where the flow feels slow.", status: "in-progress", priority: "high", assignee: "Noah", dueDate: daysFromNow(2) }
];

function daysFromNow(offset) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

try {
  if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI before seeding; this script never silently seeds a temporary database.");
  await mongoose.connect(process.env.MONGODB_URI);
  for (const task of sampleTasks) {
    await Task.updateOne({ title: task.title }, { $setOnInsert: task }, { upsert: true });
  }
  console.info(`Sample tasks are ready (${sampleTasks.length} titles; existing matches were left unchanged).`);
} catch (error) {
  console.error("Seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
