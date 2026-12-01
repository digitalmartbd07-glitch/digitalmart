import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const tokenFile = path.join(root, ".deploy-token");
const token = process.env.GITHUB_TOKEN ?? (existsSync(tokenFile) ? readFileSync(tokenFile, "utf8").trim() : "");

const dev = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "dev", "-p", "4100"], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (!token) {
  console.warn("\n[dev:live] No .deploy-token file — code edits will stay local. Admin content edits still sync live through MongoDB.\n");
} else {
  const watcher = spawn(process.execPath, ["scripts/watch-deploy.mjs"], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, GITHUB_TOKEN: token },
  });
  watcher.on("exit", (code) => console.warn(`[dev:live] watcher stopped (${code})`));
}

const shutdown = () => {
  dev.kill();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
dev.on("exit", (code) => process.exit(code ?? 0));
