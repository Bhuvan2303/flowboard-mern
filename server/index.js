import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { createApp } from "./app.js";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, "../.env") });
const app = createApp();
let memoryServer;

async function connectDatabase() {
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    console.info("Connected to MongoDB.");
    return;
  }
  if (process.env.NODE_ENV === "production") throw new Error("MONGODB_URI must be configured in production.");
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri(), { serverSelectionTimeoutMS: 8000 });
  console.warn("No MONGODB_URI set: using ephemeral MongoDB for local preview. Data will be lost when the process stops.");
}

async function main() {
  await connectDatabase();
  const server = http.createServer(app);
  if (process.env.NODE_ENV === "production") {
    const { default: express } = await import("express");
    const dist = path.resolve(here, "../client/dist");
    app.use(express.static(dist));
    app.get("*", (req, res) => res.sendFile(path.join(dist, "index.html")));
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      configFile: path.resolve(here, "../client/vite.config.js"),
      root: path.resolve(here, "../client"),
      server: { middlewareMode: true, hmr: { server } },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  const port = Number(process.env.PORT || 3000);
  server.listen(port, "0.0.0.0", () => console.info(`Flowboard listening on http://0.0.0.0:${port}`));
  const shutdown = async () => {
    server.close();
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error("Unable to start Flowboard:", error.message);
  process.exitCode = 1;
});
