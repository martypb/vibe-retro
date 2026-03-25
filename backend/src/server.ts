import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { initDb } from "./db.js";
import { Repository } from "./repository.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultStaticDir = path.resolve(currentDir, "../../frontend/dist");
const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "127.0.0.1";
const dbPath = process.env.DB_PATH;
const staticDir = process.env.STATIC_DIR ?? defaultStaticDir;

const db = initDb(dbPath);
const repo = new Repository(db);
const app = createApp(repo);

const indexHtmlPath = path.join(staticDir, "index.html");
if (fs.existsSync(indexHtmlPath)) {
  app.use(express.static(staticDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }

    res.sendFile(indexHtmlPath);
  });
}

app.listen(port, host, () => {
  console.log(`Retro Board backend listening on http://${host}:${port}`);
});
