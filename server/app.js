import express from "express";
import mongoose from "mongoose";
import { taskRouter } from "./routes/tasks.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.use("/api", taskRouter);
  app.use("/api", (req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "API route not found." } }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "The task could not be saved.", details: Object.values(error.errors).map((item) => ({ field: item.path, message: item.message })) } });
    }
    if (error.name === "CastError") {
      return res.status(400).json({ error: { code: "INVALID_VALUE", message: "One or more submitted values are invalid." } });
    }
    const status = error.status || 500;
    if (status >= 500) console.error("API error:", error.message);
    return res.status(status).json({ error: { code: error.code || "INTERNAL_ERROR", message: status >= 500 ? "Something went wrong. Please try again." : error.message, ...(error.details ? { details: error.details } : {}), database: mongoose.connection.readyState === 1 ? "connected" : "unavailable" } });
  });
  return app;
}
