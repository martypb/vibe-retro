import fs from "node:fs";

export default async function globalSetup(): Promise<void> {
  fs.rmSync("/tmp/retroboard-e2e.db", { force: true });
}
