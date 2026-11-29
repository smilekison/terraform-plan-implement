import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { mkdir, realpath, readFile, stat, writeFile, lstat, readdir, appendFile, chmod } from "node:fs/promises";
import { resolve, join, sep } from "node:path";
import { homedir } from "node:os";

const host = "127.0.0.1";
const port = Number(process.env.INFRASIM_AGENT_PORT || 4318);
const root = resolve(process.env.INFRASIM_AGENT_WORKSPACE_ROOT || join(homedir(), ".infrasim", "workspaces"));
const token = process.env.INFRASIM_AGENT_TOKEN || randomBytes(32).toString("base64url");
const jobs = new Map();
const jobProcesses = new Map();
const workspaces = new Map();
const plans = new Map();
const workspaceState = new Map();
const workspaceSaveQueues = new Map();
const auditDir = join(root, ".agent-data");
const auditFile = join(auditDir, "audit.jsonl");
const AUDIT_LIMIT = 2000;
const AUDIT_MAX_BYTES = 2 * 1024 * 1024;
let auditQueue = Promise.resolve();
async function recordEvent(type, workspaceId, summary, metadata = {}) {
 const event = { id: randomBytes(12).toString("hex"), type, workspaceId, summary: String(summary).slice(0, 240), occurredAt: new Date().toISOString(), metadata };
 const write = auditQueue.then(async () => {
  await mkdir(auditDir, { recursive: true, mode: 0o700 });
  await appendFile(auditFile, JSON.stringify(event) + "\n", { encoding: "utf8", mode: 0o600 });
  if ((await stat(auditFile)).size > AUDIT_MAX_BYTES) {
   const lines = (await readFile(auditFile, "utf8")).split("\n").filter(Boolean).slice(-AUDIT_LIMIT);
   await writeFile(auditFile, lines.join("\n") + "\n", { encoding: "utf8", mode: 0o600 });
  }
  await chmod(auditFile, 0o600);
 });
 auditQueue = write.catch(() => {});
 await write;
 return event;
}
async function recoverInterruptedJobs() {
 const events = await readEvents();
 const latest = new Map();
 for (const event of [...events].reverse()) {
  const jobId = event.metadata?.jobId;
  if (!jobId || !String(event.type).startsWith("terraform.job_")) continue;
  const entry = latest.get(jobId) || { jobId, workspaceId: event.workspaceId, action: event.metadata.action || "unknown", startedAt: event.occurredAt, terminal: false };
  if (event.type === "terraform.job_started") {
   entry.startedAt = event.occurredAt;
   entry.action = event.metadata.action || entry.action;
   entry.mode = event.metadata.mode || "normal";
  } else {
   entry.terminal = true;
  }
  latest.set(jobId, entry);
 }
 for (const entry of latest.values()) {
  if (entry.terminal) continue;
  await recordEvent("terraform.job_interrupted", entry.workspaceId, `Terraform ${entry.action} interrupted by local agent shutdown`, {
   jobId: entry.jobId, action: entry.action, mode: entry.mode || "normal", reason: "agent_restart"
  });
 }
}
async function readEvents(workspaceId) {
 await auditQueue;
 const content = await readFile(auditFile, "utf8").catch(() => "");
 return content.split("\n").filter(Boolean).slice(-AUDIT_LIMIT).flatMap(line => {
  try { const event = JSON.parse(line); return !workspaceId || event.workspaceId === workspaceId ? [event] : []; } catch { return []; }
 }).reverse();
}
const origins = new Set((process.env.INFRASIM_AGENT_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000").split(",").map(x => x.trim()).filter(Boolean));
const idOk = x => typeof x === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(x);
const fileOk = x => typeof x === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}(?:\.[a-zA-Z0-9_-]+)*\.(?:tf|tfvars)$/.test(x) && !x.includes("..") && !x.startsWith(".");
const equal = (a, b) => { const x = Buffer.from(a || ""), y = Buffer.from(b || ""); return x.length === y.length && timingSafeEqual(x, y); };
const send = (res, status, data, origin) => {
 res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...(origin ? { "access-control-allow-origin": origin, vary: "Origin" } : {}) });
 res.end(JSON.stringify(data));
};
async function getTerraformVersion() {
 return await new Promise(resolveVersion => {
  const child = spawn(process.env.TERRAFORM_BINARY || "terraform", ["version", "-json"], {
   cwd: root,
   env: process.env,
   shell: false,
   windowsHide: true,
   stdio: ["ignore", "pipe", "ignore"],
  });
  let output = "";
  let settled = false;
  const finish = result => {
   if (settled) return;
   settled = true;
   resolveVersion(result);
  };
  child.stdout.on("data", chunk => {
   output = (output + chunk.toString()).slice(0, 16 * 1024);
  });
  child.once("error", () => finish({ installed: false, version: null, detail: "Terraform CLI could not be started. Install Terraform and ensure it is on the agent PATH." }));
  child.once("close", code => {
   if (code !== 0) return finish({ installed: false, version: null, detail: "Terraform version check failed. Confirm the configured binary and local installation." });
   try {
    const parsed = JSON.parse(output);
    if (typeof parsed.terraform_version !== "string") throw new Error("Missing version");
    finish({ installed: true, version: parsed.terraform_version, detail: "Terraform CLI is available to the local agent." });
   } catch {
    finish({ installed: false, version: null, detail: "Terraform CLI returned an unexpected version response." });
   }
  });
 });
}

async function readBody(req, max = 16384) {
 let s = "";
 for await (const c of req) { s += c; if (Buffer.byteLength(s) > max) throw Error("Request body exceeds the allowed size"); }
 try { return s ? JSON.parse(s) : {}; } catch { throw Error("Invalid JSON body"); }
}
async function getWorkspace(id) {
 if (!idOk(id)) throw Error("Invalid workspace id");
 await mkdir(root, { recursive: true, mode: 0o700 });
 const base = await realpath(root), path = resolve(base, id);
 if (!path.startsWith(base + sep)) throw Error("Workspace path rejected");
 await mkdir(path, { recursive: true, mode: 0o700 });
 const actual = await realpath(path);
 if (!actual.startsWith(base + sep)) throw Error("Workspace symlink rejected");
 await mkdir(join(actual, ".infrasim"), { recursive: true, mode: 0o700 });
 workspaces.set(id, actual);
 if (!workspaceState.has(id)) workspaceState.set(id, { revision: 0, init: false, validate: false });
 return actual;
}
async function withWorkspaceSaveLock(workspaceId, operation) {
 const previous = workspaceSaveQueues.get(workspaceId) || Promise.resolve();
 let release;
 const current = new Promise(resolve => { release = resolve; });
 workspaceSaveQueues.set(workspaceId, current);
 await previous;
 try { return await operation(); }
 finally {
  release();
  if (workspaceSaveQueues.get(workspaceId) === current) workspaceSaveQueues.delete(workspaceId);
 }
}
async function listFiles(id) {
 const cwd = await getWorkspace(id);
 const names = (await readdir(cwd, { withFileTypes: true })).filter(e => e.isFile() && fileOk(e.name)).map(e => e.name).sort();
 return Promise.all(names.map(async name => ({ name, size: (await stat(join(cwd, name))).size })));
}
function appendJobNotice(job, message) { job.output = (job.output + "\n" + message).slice(0, 1048576); }
function startJob(workspaceId, action) {
 const cwd = workspaces.get(workspaceId);
 const id = randomBytes(12).toString("hex");
 const state = workspaceState.get(workspaceId);
 const revision = state.revision;
 const args = {
  init: ["init", "-input=false", "-no-color", "-lock-timeout=2m"],
  fmt: ["fmt", "-check", "-recursive", "-diff"],
  validate: ["validate", "-no-color"],
  plan: ["plan", "-input=false", "-no-color", "-lock-timeout=2m", "-detailed-exitcode", "-out=.infrasim/approved.tfplan"],
  "destroy-plan": ["plan", "-destroy", "-input=false", "-no-color", "-lock-timeout=2m", "-detailed-exitcode", "-out=.infrasim/destroy.tfplan"],
  show: ["show", "-json", ".infrasim/approved.tfplan"],
  "show-destroy": ["show", "-json", ".infrasim/destroy.tfplan"],
  apply: ["apply", "-input=false", "-no-color", "-lock-timeout=2m", ".infrasim/approved.tfplan"],
  "apply-destroy": ["apply", "-input=false", "-no-color", "-lock-timeout=2m", ".infrasim/destroy.tfplan"]
 }[action];
 const job = { id, workspaceId, action, mode: ["destroy-plan", "show-destroy", "apply-destroy"].includes(action) ? "destroy" : "normal", revision, status: "running", startedAt: new Date().toISOString(), output: "", exitCode: null };
 void recordEvent("terraform.job_started", workspaceId, `Started ${action}`, { jobId: id, action, mode: job.mode }).catch(() => {});
 jobs.set(id, job);
 const child = spawn(process.env.TERRAFORM_BINARY || "terraform", args, {
  cwd, shell: false, windowsHide: true,
  env: {
   PATH: process.env.PATH || "", HOME: process.env.HOME || homedir(), USERPROFILE: process.env.USERPROFILE || homedir(),
   TF_CLI_CONFIG_FILE: process.env.TF_CLI_CONFIG_FILE || "", TF_IN_AUTOMATION: "1", TF_INPUT: "0",
   AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID || "", AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY || "",
   AWS_SESSION_TOKEN: process.env.AWS_SESSION_TOKEN || "", AWS_PROFILE: process.env.AWS_PROFILE || "",
   AWS_REGION: process.env.AWS_REGION || "", AWS_DEFAULT_REGION: process.env.AWS_DEFAULT_REGION || ""
  },
  stdio: ["ignore", "pipe", "pipe"]
 });
 const append = chunk => {
  job.output = (job.output + chunk.toString())
   .replace(/(AWS_SECRET_ACCESS_KEY|AWS_SESSION_TOKEN)(\s*[=:]\s*)[^\s]+/gi, "$1$2[REDACTED]")
   .slice(0, 1048576);
 };
 jobProcesses.set(id, child);
 child.stdout.on("data", append);
 child.stderr.on("data", append);
 const timer = setTimeout(() => child.kill("SIGTERM"), 900000);
 child.on("error", error => {
  clearTimeout(timer);
  jobProcesses.delete(id);
  job.status = "failed";
  append("\nTerraform launch error: " + error.message);
  job.finishedAt = new Date().toISOString();
 });
 child.on("close", async (code, signal) => {
  clearTimeout(timer);
  jobProcesses.delete(id);
  job.exitCode = code;
  job.finishedAt = new Date().toISOString();
  let terminalStatus = code === 0 || (["plan", "destroy-plan"].includes(action) && code === 2) ? "succeeded" : "failed";
  if (signal) append("\nTerminated: " + signal);
  if (job.cancelRequested) { terminalStatus = "cancelled"; append("\nJob cancelled by operator."); }
  const current = workspaceState.get(workspaceId);
  if (terminalStatus === "succeeded" && current && current.revision === revision) {
   if (action === "init") { current.init = true; current.validate = false; }
   if (action === "validate") {
    if (current.init) current.validate = true;
    else terminalStatus = "failed";
   }
   if (action === "plan" || action === "destroy-plan") {
    try {
     const file = join(cwd, ".infrasim", job.mode === "destroy" ? "destroy.tfplan" : "approved.tfplan");
     const sha256 = createHash("sha256").update(await readFile(file)).digest("hex");
     plans.set(workspaceId, { file, sha256, revision, mode: job.mode, createdAt: job.finishedAt });
     job.planSha256 = sha256;
    } catch (error) {
     terminalStatus = "failed";
     append("\nPlan artifact verification failed: " + (error instanceof Error ? error.message : "unknown error"));
    }
   }
   if (action === "apply" || action === "apply-destroy") plans.delete(workspaceId);
  } else if (terminalStatus === "succeeded" && current?.revision !== revision) {
   terminalStatus = "failed";
   append("\nWorkspace configuration changed while the job was running; result was not approved.");
  }
  const finalType = terminalStatus === "cancelled" ? "terraform.job_cancelled" : terminalStatus === "succeeded" ? "terraform.job_succeeded" : "terraform.job_failed";
  await recordEvent(finalType, workspaceId, `Terraform ${action} ${terminalStatus}`, { jobId: id, action, mode: job.mode, exitCode: job.exitCode ?? -1, ...(signal ? { signal } : {}), ...(job.cancelRequested ? { cancelled: true } : {}), ...(job.planSha256 ? { planSha256: job.planSha256 } : {}) }).catch(() => {});
  // Publish the terminal status only after plan verification and audit persistence.
  job.status = terminalStatus;
 });
 return job;
}

const server = createServer(async (req, res) => {
 const origin = req.headers.origin;
 if (origin && !origins.has(origin)) return send(res, 403, { error: "Origin not allowed" });
 if (req.method === "OPTIONS") {
  res.writeHead(204, { "access-control-allow-origin": origin || "null", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "Authorization,Content-Type", vary: "Origin" });
  return res.end();
 }
 if (req.url === "/health" && req.method === "GET") return send(res, 200, { status: "ok", service: "infrasim-local-agent", version: 3, capabilities: { workspaces: true, terraformFmt: true, init: true, validate: true, plan: true, inspectPlan: true, applyReviewedPlan: true, destroyPlan: true, applyDestroyWithSeparateApproval: true, cancellation: true, remoteExecution: false } }, origin);
 if (!equal(req.headers.authorization?.replace(/^Bearer\s+/i, ""), token)) return send(res, 401, { error: "Unauthorized" }, origin);
 try {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  if (req.method === "GET" && url.pathname === "/v1/terraform/version") {
   const result = await getTerraformVersion();
   return send(res, result.installed ? 200 : 503, result, origin);
  }
  if (req.method === "POST" && url.pathname === "/v1/workspaces") {
   const body = await readBody(req);
   const created = !workspaces.has(body.workspaceId);
   await getWorkspace(body.workspaceId);
   await recordEvent(created ? "workspace.connected" : "workspace.reconnected", body.workspaceId, created ? "Workspace connected" : "Workspace reconnected");
   return send(res, created ? 201 : 200, { workspaceId: body.workspaceId, ready: true, files: await listFiles(body.workspaceId) }, origin);
  }
  if (req.method === "GET" && url.pathname === "/v1/audit") {
    const workspaceId = url.searchParams.get("workspaceId") || "";
    if (workspaceId && !idOk(workspaceId)) return send(res, 400, { error: "Invalid workspace id" }, origin);
    return send(res, 200, { events: await readEvents(workspaceId) }, origin);
   }
   if (req.method === "GET" && url.pathname === "/v1/workspaces") {
   const registered = await Promise.all([...workspaces.keys()].map(async id => ({ id, files: await listFiles(id), plan: plans.get(id) ? { sha256: plans.get(id).sha256, mode: plans.get(id).mode, createdAt: plans.get(id).createdAt } : null })));
   return send(res, 200, { workspaces: registered }, origin);
  }
  const fileContentMatch = url.pathname.match(/^\/v1\/workspaces\/([a-zA-Z0-9_-]{1,64})\/files\/([^/]+)$/);
   if (fileContentMatch && req.method === "GET") {
    const workspaceId = fileContentMatch[1];
    const name = decodeURIComponent(fileContentMatch[2]);
    if (!fileOk(name)) return send(res, 400, { error: "Only named Terraform .tf or .tfvars files can be read" }, origin);
    const cwd = workspaces.get(workspaceId);
    if (!cwd) return send(res, 404, { error: "Workspace has not been registered" }, origin);
    const target = join(cwd, name);
    const entry = await lstat(target).catch(() => null);
    if (!entry) return send(res, 404, { error: "Terraform file not found" }, origin);
    if (entry.isSymbolicLink() || !entry.isFile()) return send(res, 409, { error: "Target is not a regular file" }, origin);
    if (entry.size > 1024 * 1024) return send(res, 413, { error: "Terraform file exceeds 1 MB" }, origin);
    return send(res, 200, { name, content: await readFile(target, "utf8"), size: entry.size, revision: workspaceState.get(workspaceId)?.revision ?? 0 }, origin);
   }
   const fileMatch = url.pathname.match(/^\/v1\/workspaces\/([a-zA-Z0-9_-]{1,64})\/files$/);
  if (fileMatch && req.method === "GET") {
   const workspacePath = workspaces.get(fileMatch[1]);
   if (!workspacePath) return send(res, 404, { error: "Workspace has not been registered" }, origin);
   const names = (await readdir(workspacePath, { withFileTypes: true })).filter(entry => entry.isFile() && fileOk(entry.name)).map(entry => entry.name).sort();
   const files = await Promise.all(names.map(async name => ({ name, size: (await stat(join(workspacePath, name))).size })));
   return send(res, 200, { files, revision: workspaceState.get(fileMatch[1])?.revision ?? 0 }, origin);
  }
  if (fileMatch && req.method === "POST") {
   const body = await readBody(req, 1024 * 1024 + 2048);
   return await withWorkspaceSaveLock(fileMatch[1], async () => {
   if (!fileOk(body.name) || typeof body.content !== "string") return send(res, 400, { error: "Only named UTF-8 .tf or .tfvars files are accepted" }, origin);
   if (Buffer.byteLength(body.content, "utf8") > 1024 * 1024) return send(res, 413, { error: "Terraform file exceeds 1 MB" }, origin);
   if (body.content.includes("\u0000")) return send(res, 400, { error: "Binary content is not allowed" }, origin);
   if ([...jobs.values()].some(job => job.workspaceId === fileMatch[1] && job.status === "running")) return send(res, 409, { error: "Workspace files cannot be changed while a Terraform job is running" }, origin);
   const workspacePath = workspaces.get(fileMatch[1]);
   if (!workspacePath) return send(res, 404, { error: "Workspace has not been registered" }, origin);
   const cwd = workspacePath;
   const target = join(cwd, body.name);
   const prior = await lstat(target).catch(() => null);
   if (prior?.isSymbolicLink() || (prior && !prior.isFile())) return send(res, 409, { error: "Target is not a regular file" }, origin);
   const suppliedRevision = body.expectedRevision;
   if (prior && (typeof suppliedRevision !== "number" || !Number.isInteger(suppliedRevision) || suppliedRevision !== workspaceState.get(fileMatch[1])?.revision)) return send(res, 409, { error: "Workspace revision changed. Reload the file before saving your edits." }, origin);
   if (!prior && suppliedRevision !== undefined && suppliedRevision !== workspaceState.get(fileMatch[1])?.revision) return send(res, 409, { error: "Workspace revision changed. Reload the workspace before saving." }, origin);
   await writeFile(target, body.content, { encoding: "utf8", mode: 0o600 });
   await recordEvent("configuration.saved", fileMatch[1], `Saved ${body.name}`, { filename: body.name, bytes: Buffer.byteLength(body.content, "utf8") });
   const state = workspaceState.get(fileMatch[1]);
   state.revision += 1; state.init = false; state.validate = false;
   plans.delete(fileMatch[1]);
   return send(res, 200, { saved: true, revision: state.revision, file: { name: body.name, size: Buffer.byteLength(body.content, "utf8") }, files: await listFiles(fileMatch[1]) }, origin);
   });
  }
  if (req.method === "POST" && url.pathname === "/v1/jobs") {
   const body = await readBody(req);
   if (!idOk(body.workspaceId)) return send(res, 400, { error: "Invalid workspace id" }, origin);
   const action = body.action;
   if (!["init", "fmt", "validate", "plan", "show", "apply", "destroy-plan", "show-destroy", "apply-destroy"].includes(action)) return send(res, 400, { error: "Action not allowlisted" }, origin);
   const cwd = workspaces.get(body.workspaceId);
   if (!cwd) return send(res, 404, { error: "Workspace has not been registered" }, origin);
   if ([...jobs.values()].some(j => j.workspaceId === body.workspaceId && j.status === "running")) return send(res, 409, { error: "A job is already running for this workspace" }, origin);
   if (!["init", "fmt"].includes(action) && !((await stat(join(cwd, "main.tf")).catch(() => null))?.isFile())) return send(res, 409, { error: "main.tf is required in this workspace" }, origin);
   const state = workspaceState.get(body.workspaceId);
   if (!["init", "fmt"].includes(action) && !state.init) return send(res, 409, { error: "Run init successfully for the current configuration first" }, origin);
   if ((action === "plan" || action === "destroy-plan") && !state.validate) return send(res, 409, { error: "Run terraform validate successfully for the current configuration before planning" }, origin);
   if (action === "show" || action === "show-destroy" || action === "apply" || action === "apply-destroy") {
    const savedPlan = plans.get(body.workspaceId);
    const requestedMode = action === "show-destroy" || action === "apply-destroy" ? "destroy" : "normal";
    const isApply = action === "apply" || action === "apply-destroy";
    const destroyApproved = action !== "apply-destroy" || body.destroyApproved === true;
    if (!savedPlan || savedPlan.revision !== state.revision || savedPlan.mode !== requestedMode || body.planSha256 !== savedPlan.sha256 || (isApply && body.approved !== true) || !destroyApproved) {
     return send(res, 409, { error: "Exact current plan SHA and explicit approval are required" }, origin);
    }
    if (createHash("sha256").update(await readFile(savedPlan.file)).digest("hex") !== savedPlan.sha256) return send(res, 409, { error: "Saved plan changed; generate a new plan" }, origin);
   }
   const job = startJob(body.workspaceId, action);
   return send(res, 202, { jobId: job.id, status: job.status, action }, origin);
  }
  const cancelMatch = url.pathname.match(/^\/v1\/jobs\/([a-f0-9]{24})\/cancel$/);
  if (req.method === "POST" && cancelMatch) {
   const job = jobs.get(cancelMatch[1]);
   if (!job) return send(res, 404, { error: "Job not found" }, origin);
   if (job.status !== "running") return send(res, 409, { error: "Only a running job can be cancelled" }, origin);
   const child = jobProcesses.get(job.id);
   if (!child || child.killed) return send(res, 409, { error: "Job process is no longer available" }, origin);
   job.cancelRequested = true;
   appendJobNotice(job, "Cancellation requested by the local operator.");
   child.kill("SIGTERM");
   return send(res, 202, { jobId: job.id, status: "cancelling" }, origin);
  }
  if (req.method === "GET" && url.pathname === "/v1/jobs") {
   const workspaceId = url.searchParams.get("workspaceId") || "";
   if (!idOk(workspaceId)) return send(res, 400, { error: "A registered workspaceId is required" }, origin);
   if (!workspaces.has(workspaceId)) return send(res, 404, { error: "Workspace has not been registered" }, origin);
   const events = await readEvents(workspaceId);
   const byJob = new Map();
   for (const event of [...events].reverse()) {
    if (!event.metadata?.jobId || !String(event.type).startsWith("terraform.job_")) continue;
    const prior = byJob.get(event.metadata.jobId) || { id: event.metadata.jobId, workspaceId, action: event.metadata.action || "unknown", mode: event.metadata.mode || "normal", status: "unknown", startedAt: event.occurredAt, exitCode: null, planSha256: undefined, outputPreview: "" };
    if (event.type === "terraform.job_started") {
     prior.startedAt = event.occurredAt; prior.status = "running";
     prior.action = event.metadata.action || prior.action; prior.mode = event.metadata.mode || prior.mode;
    } else {
     prior.finishedAt = event.occurredAt;
     prior.status = event.type === "terraform.job_cancelled" ? "cancelled" : event.type === "terraform.job_interrupted" ? "interrupted" : event.type === "terraform.job_succeeded" ? "succeeded" : "failed";
     prior.exitCode = typeof event.metadata.exitCode === "number" ? event.metadata.exitCode : null;
     prior.planSha256 = typeof event.metadata.planSha256 === "string" ? event.metadata.planSha256 : undefined;
    }
    byJob.set(event.metadata.jobId, prior);
   }
   const live = [...jobs.values()].filter(job => job.workspaceId === workspaceId);
   for (const job of live) {
    const item = byJob.get(job.id) || { id: job.id, workspaceId, action: job.action, mode: job.mode, startedAt: job.startedAt, status: job.status, exitCode: job.exitCode, finishedAt: job.finishedAt, planSha256: job.planSha256, outputPreview: "" };
    item.status = job.status; item.exitCode = job.exitCode; item.finishedAt = job.finishedAt; item.planSha256 = job.planSha256;
    item.outputPreview = job.output.slice(-4000);
    byJob.set(job.id, item);
   }
   const results = [...byJob.values()].sort((a,b) => b.startedAt.localeCompare(a.startedAt)).slice(0,100);
   return send(res, 200, { jobs: results }, origin);
  }
  const jobMatch = url.pathname.match(/^\/v1\/jobs\/([a-f0-9]{24})$/);
  if (req.method === "GET" && jobMatch) {
   const job = jobs.get(jobMatch[1]);
   return job ? send(res, 200, job, origin) : send(res, 404, { error: "Job not found" }, origin);
  }
  return send(res, 404, { error: "Route not found" }, origin);
 } catch (error) {
  return send(res, 400, { error: error instanceof Error ? error.message : "Request failed" }, origin);
 }
});
await mkdir(root, { recursive: true, mode: 0o700 });
await recoverInterruptedJobs();
server.listen(port, host, () => {
 console.log("InfraSim agent listening on http://" + host + ":" + port);
 console.log("Workspace root: " + root);
 console.log("Bearer token (copy into local-agent settings): " + token);
 console.log("Never expose this localhost-only agent publicly.");
});
