import { watch } from "node:fs";
import { execFile } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const tokenFile = path.join(root, ".deploy-token");
const token = process.env.GITHUB_TOKEN ?? (existsSync(tokenFile) ? readFileSync(tokenFile, "utf8").trim() : "");
const remote = "https://github.com/digitalmartbd07-glitch/digitalmart.git";
const branch = process.env.DEPLOY_BRANCH ?? "main";
const delay = Number(process.env.DEPLOY_DEBOUNCE_MS ?? 15000);
const ignore = /(^|[\\/])(\.git|node_modules|\.next|\.vercel|public[\\/]uploads)([\\/]|$)/;

if (!token) {
  console.error("Missing GitHub token. Put a PAT (repo scope) in .deploy-token or set GITHUB_TOKEN.");
  process.exit(1);
}

const git = (args) =>
  new Promise((resolve, reject) =>
    execFile("git", args, { cwd: root, windowsHide: true }, (error, stdout, stderr) =>
      error ? reject(new Error(stderr || error.message)) : resolve(stdout.trim())
    )
  );

let timer = null;
let running = false;
let pending = false;

async function sync(reason) {
  if (running) {
    pending = true;
    return;
  }
  running = true;
  try {
    const auth = remote.replace("https://", `https://x-access-token:${token}@`);
    await git(["add", "-A"]);
    const status = await git(["status", "--porcelain"]);
    if (!status) {
      console.log(`[${new Date().toLocaleTimeString()}] nothing to sync (${reason})`);
      return;
    }
    await git(["-c", "user.name=DigitalMart Auto Sync", "-c", "user.email=auto@digitalmartbd.com", "commit", "-m", `Auto-sync: ${reason}`]);
    await git(["-c", "credential.helper=", "push", auth, `HEAD:${branch}`]);
    console.log(`[${new Date().toLocaleTimeString()}] pushed ${reason} -> Vercel is building`);
  } catch (error) {
    console.error(`[${new Date().toLocaleTimeString()}] sync failed:`, error.message);
  } finally {
    running = false;
    if (pending) {
      pending = false;
      schedule("pending changes");
    }
  }
}

function schedule(reason) {
  clearTimeout(timer);
  timer = setTimeout(() => sync(reason), delay);
}

for (const dir of ["src", "public", "scripts"]) {
  if (!existsSync(path.join(root, dir))) continue;
  watch(path.join(root, dir), { recursive: true }, (_event, filename) => {
    if (!filename || ignore.test(filename)) return;
    schedule(`edit ${filename}`);
  });
}

watch(root, (_event, filename) => {
  if (!filename || !/^(next\.config\.ts|package\.json|\.env\.example)$/.test(filename)) return;
  schedule(`edit ${filename}`);
});

console.log(`Watching src/, public/, scripts/ — pushing to ${branch} ${delay / 1000}s after each change.`);
console.log("Content edits made in the admin panel go to MongoDB and are live instantly; this watcher covers code changes.");
