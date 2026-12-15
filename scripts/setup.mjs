#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const pageHtml = readFileSync(path.join(scriptDir, "setup-page.html"), "utf8");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const appPort = Number(process.env.OVERLAP_PORT) || 5173;
const appUrl = `http://localhost:${appPort}/`;
const noOpen = process.argv.includes("--no-open") || process.env.NO_OPEN === "1";
const allowedActions = new Set(["install", "dev", "test", "build", "icons", "install-and-start"]);
const clients = new Set();
const results = { install: null, dev: null, test: null, build: null, icons: null };
let currentAction = null;
let devChild = null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function broadcast(payload) {
  const frame = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    try {
      res.write(frame);
    } catch {
      clients.delete(res);
    }
  }
}

function stripAnsi(text) {
  return text.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, "");
}

function log(text) {
  broadcast({ type: "log", text });
}

async function isAppUp() {
  for (const host of ["127.0.0.1", "localhost"]) {
    try {
      const res = await fetch(`http://${host}:${appPort}/`, { signal: AbortSignal.timeout(900) });
      if (!res.ok) continue;
      const text = await res.text();
      if (text.includes("Overlap")) return true;
    } catch {
      // Try the next loopback address.
    }
  }
  return false;
}

async function getStatus() {
  const appReady = await isAppUp();
  return {
    node: process.version,
    nodeOk: Number(process.versions.node.split(".")[0]) >= 20,
    platform: process.platform,
    installed: existsSync(path.join(root, "node_modules")),
    built: existsSync(path.join(root, "dist", "index.html")),
    icons:
      existsSync(path.join(root, "public", "icon-192.png")) &&
      existsSync(path.join(root, "public", "icon-512.png")),
    appReady,
    devRunning: Boolean(devChild && devChild.exitCode === null),
    busy: currentAction !== null,
    currentAction,
    results: { ...results },
    appUrl,
  };
}

function openBrowser(url) {
  if (noOpen) return;
  const [command, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", "", url]]
        : ["xdg-open", [url]];
  try {
    const child = spawn(command, args, { stdio: "ignore", detached: true });
    child.on("error", () => {});
    child.unref();
  } catch {
    // Opening a browser is optional. The URL is printed in the terminal.
  }
}

function runCommand(args, display) {
  return new Promise((resolve) => {
    log(`\n$ ${display}\n`);
    const child = spawn(npm, args, {
      cwd: root,
      env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const send = (chunk) => log(stripAnsi(chunk.toString()));
    child.stdout.on("data", send);
    child.stderr.on("data", send);
    child.on("error", (error) => {
      log(`\n${error.message}\n`);
      resolve(1);
    });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

async function ensureDevServer() {
  if (await isAppUp()) {
    log(`\nOverlap is already running at ${appUrl}\n`);
    return true;
  }
  if (!devChild || devChild.exitCode !== null) {
    log(`\n$ npm run dev -- --host 127.0.0.1 --port ${appPort} --strictPort\n`);
    devChild = spawn(
      npm,
      ["run", "dev", "--", "--host", "127.0.0.1", "--port", String(appPort), "--strictPort"],
      {
        cwd: root,
        env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
        stdio: ["ignore", "pipe", "pipe"],
        detached: process.platform !== "win32",
      },
    );
    const send = (chunk) => log(stripAnsi(chunk.toString()));
    devChild.stdout.on("data", send);
    devChild.stderr.on("data", send);
    devChild.on("error", (error) => {
      log(`\n${error.message}\n`);
      devChild = null;
    });
    devChild.on("exit", () => {
      devChild = null;
    });
  }
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    if (await isAppUp()) return true;
    if (!devChild || devChild.exitCode !== null) return false;
    await sleep(350);
  }
  log("\nThe dev server did not become ready in time. Read the output above for the cause.\n");
  return false;
}

const actions = {
  install: () => runCommand(["install"], "npm install"),
  test: () => runCommand(["test"], "npm test"),
  build: () => runCommand(["run", "build"], "npm run build"),
  icons: () => runCommand(["run", "icons"], "npm run icons"),
  dev: async () => ((await ensureDevServer()) ? 0 : 1),
  "install-and-start": async () => {
    const code = await runCommand(["install"], "npm install");
    if (code !== 0) return code;
    return (await ensureDevServer()) ? 0 : 1;
  },
};

async function executeAction(action) {
  broadcast({ type: "clear" });
  let ok = false;
  let code = 1;
  try {
    broadcast({ type: "state", state: await getStatus() });
    code = await actions[action]();
    ok = code === 0;
    const result = { ok, at: Date.now() };
    if (action === "install-and-start") {
      results.install = result;
      results.dev = result;
    } else {
      results[action] = result;
    }
    if (ok && (action === "dev" || action === "install-and-start")) {
      log(`\nOverlap is ready at ${appUrl}\n`);
      openBrowser(appUrl);
    }
    log(ok ? "\nDone.\n" : `\nFailed with exit code ${code}.\n`);
  } catch (error) {
    log(`\n${error instanceof Error ? error.message : String(error)}\n`);
    log("\nFailed.\n");
  } finally {
    broadcast({ type: "done", action, ok });
    currentAction = null;
    try {
      broadcast({ type: "state", state: await getStatus() });
    } catch {
      // The client will refresh its status after the done event.
    }
  }
}

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(data);
}

function allowedHost(host) {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host || "");
}

function allowedOrigin(origin) {
  if (!origin) return true;
  try {
    const url = new URL(origin);
    return url.protocol === "http:" && /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(url.hostname);
  } catch {
    return false;
  }
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10000) throw new Error("Request body is too large.");
  }
  return raw ? JSON.parse(raw) : {};
}

async function handleRequest(req, res) {
  const host = req.headers.host || "";
  if (!allowedHost(host)) {
    sendJson(res, 403, { error: "This setup server only accepts localhost requests." });
    return;
  }
  const url = new URL(req.url || "/", `http://${host}`);
  const route = url.pathname;

  if (req.method === "GET" && (route === "/" || route === "/setup" || route === "/setup/")) {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(pageHtml);
    return;
  }

  if (req.method === "GET" && route === "/favicon.svg") {
    const svg = readFileSync(path.join(root, "public", "favicon.svg"));
    res.writeHead(200, { "Content-Type": "image/svg+xml", "Cache-Control": "no-store" });
    res.end(svg);
    return;
  }

  if (req.method === "GET" && route === "/api/status") {
    sendJson(res, 200, await getStatus());
    return;
  }

  if (req.method === "GET" && route === "/api/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    });
    res.write(": connected\n\n");
    clients.add(res);
    const ping = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        // The close handler removes the client.
      }
    }, 15000);
    req.on("close", () => {
      clearInterval(ping);
      clients.delete(res);
    });
    return;
  }

  if (req.method === "POST" && route === "/api/run") {
    if (!allowedOrigin(req.headers.origin)) {
      sendJson(res, 403, { error: "Cross-origin requests are not allowed." });
      return;
    }
    if (!(req.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
      sendJson(res, 415, { error: "Send JSON with Content-Type: application/json." });
      return;
    }
    let body;
    try {
      body = await readJson(req);
    } catch (error) {
      sendJson(res, 400, { error: error instanceof Error ? error.message : "Invalid JSON." });
      return;
    }
    const action = typeof body.action === "string" ? body.action : "";
    if (!allowedActions.has(action)) {
      sendJson(res, 400, { error: "Unknown action." });
      return;
    }
    if (currentAction !== null) {
      sendJson(res, 409, { error: "A command is already running. Wait for it to finish." });
      return;
    }
    currentAction = action;
    sendJson(res, 202, { started: true, action });
    setImmediate(() => {
      void executeAction(action);
    });
    return;
  }

  sendJson(res, 404, { error: "Not found." });
}

function cleanupDev() {
  if (!devChild || devChild.exitCode !== null) return;
  try {
    if (process.platform !== "win32" && devChild.pid) {
      process.kill(-devChild.pid, "SIGTERM");
    } else {
      devChild.kill("SIGTERM");
    }
  } catch {
    try {
      devChild.kill("SIGTERM");
    } catch {
      // The child is already gone.
    }
  }
}
process.on("exit", cleanupDev);
process.on("SIGINT", () => {
  cleanupDev();
  process.exit(0);
});
process.on("SIGTERM", () => {
  cleanupDev();
  process.exit(0);
});

async function listen(server, port) {
  await new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.off("error", onError);
      resolve();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, "localhost");
  });
}

let startPort = Number(process.env.SETUP_PORT) || 4317;
let activeServer = null;
for (let attempt = 0; attempt < 20; attempt += 1) {
  const candidate = createServer((req, res) => {
    handleRequest(req, res).catch((error) => {
      if (!res.headersSent) {
        sendJson(res, 500, { error: error instanceof Error ? error.message : "Server error." });
      } else {
        res.end();
      }
    });
  });
  try {
    await listen(candidate, startPort);
    activeServer = candidate;
    break;
  } catch (error) {
    if (error && error.code === "EADDRINUSE") {
      startPort += 1;
      continue;
    }
    throw error;
  }
}

if (!activeServer) {
  console.error("Could not find a free localhost port for the setup page.");
  process.exit(1);
}

const pageUrl = `http://localhost:${startPort}/`;
console.log(`Overlap local setup page: ${pageUrl}`);
console.log("Press Ctrl+C to stop this setup server.");
openBrowser(pageUrl);
