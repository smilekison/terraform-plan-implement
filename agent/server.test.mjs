import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, readFile, writeFile, chmod } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";

const reservedPorts = new Set();
async function allocatePort() {
 const probe = createServer();
 await new Promise((resolve, reject) => { probe.once("error", reject); probe.listen(0, "127.0.0.1", resolve); });
 const address = probe.address();
 if (!address || typeof address === "string") throw new Error("Could not allocate an ephemeral TCP port");
 const port = address.port;
 await new Promise(resolve => probe.close(resolve));
 if (reservedPorts.has(port)) return allocatePort();
 reservedPorts.add(port);
 return port;
}

async function withAgent(run, delayMs = 0) {
 const root = await mkdtemp(join(tmpdir(), "infrasim-agent-"));
 const port = await allocatePort();
 const mockTerraform = join(root, "mock-terraform");
 await writeFile(mockTerraform, '#!/usr/bin/env node\nimport fs from "node:fs";\nconst args=process.argv.slice(2);\nif(args[0]==="version" && args[1]==="-json"){process.stdout.write(JSON.stringify({terraform_version:"mock-version"}));process.exit(0);}\nif(args[0]==="init" && process.env.INFRASIM_AGENT_WORKSPACE_ROOT && process.cwd().endsWith("cancel-running") && Number(process.env.MOCK_TERRAFORM_DELAY_MS)>0) await new Promise(r=>setTimeout(r,Number(process.env.MOCK_TERRAFORM_DELAY_MS)));\nif(args[0]==="plan"){const out=args.find(arg=>arg.startsWith("-out="));if(out){fs.mkdirSync(".infrasim",{recursive:true});fs.writeFileSync(out.slice(5),"mock-binary-plan");}process.exit(2);}\nif(args[0]==="show"){process.stdout.write(JSON.stringify({format_version:"1.2",resource_changes:[]}));process.exit(0);}\nprocess.exit(0);\n', { mode: 0o700 });
 await chmod(mockTerraform, 0o700);
 const child = spawn(process.execPath, ["agent/server.mjs"], { env: { ...process.env, TERRAFORM_BINARY: mockTerraform, INFRASIM_AGENT_PORT: String(port), INFRASIM_AGENT_TOKEN: "test-token", INFRASIM_AGENT_WORKSPACE_ROOT: root, MOCK_TERRAFORM_DELAY_MS: String(delayMs) }, stdio: ["ignore", "pipe", "pipe"] });
 const exited = once(child, "exit");
 let stderr = "", stdout = "";
 child.stderr.on("data", chunk => { stderr = (stderr + chunk.toString()).slice(-4000); });
 child.stdout.on("data", chunk => { stdout = (stdout + chunk.toString()).slice(-4000); });
 const base = "http://127.0.0.1:" + port;
 try {
  const start = Date.now(); let response;
  while (Date.now() - start < 5000) { try { response = await fetch(base + "/health"); if (response.ok) break; } catch {} if (child.exitCode !== null) break; await new Promise(r => setTimeout(r, 50)); }
  assert.ok(response?.ok, `Agent failed to start on ${port} (exit ${child.exitCode ?? "running"}): ${stderr || stdout || "no health response"}`);
  try {
   return await run({ base, root, headers: { authorization: "Bearer test-token", "content-type": "application/json" } });
  } catch (error) {
   if (child.exitCode !== null || child.signalCode !== null) {
    const details = `\nAgent process exited (code=${child.exitCode}, signal=${child.signalCode}). stdout: ${stdout}\nstderr: ${stderr}`;
    if (error instanceof Error) error.message += details;
   }
   throw error;
  }
 } finally {
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
  await exited.catch(() => {});
  await rm(root, { recursive: true, force: true });
 }
}

test("health is public; workspace APIs require bearer auth; only safe Terraform files can be written", async () => withAgent(async ({ base, root, headers }) => {
 assert.equal((await fetch(base + "/v1/workspaces")).status, 401);
 const healthResponse = await fetch(base + "/health", { headers: { origin: "http://localhost:3000" } });
 assert.equal(healthResponse.status, 200);
 assert.equal(healthResponse.headers.get("access-control-allow-origin"), "http://localhost:3000");
 const deniedHealth = await fetch(base + "/health", { headers: { origin: "https://untrusted.example" } });
 assert.equal(deniedHealth.status, 403);
 const health = await healthResponse.json();
 assert.equal(health.version, 3);
 assert.equal(health.capabilities.applyReviewedPlan, true);
 assert.equal(health.capabilities.cancellation, true);
 const created = await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "test-workspace" }) });
 assert.equal(created.status, 201);
 const saved = await fetch(base + "/v1/workspaces/test-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }\n' }) });
 assert.equal(saved.status, 200);
 assert.equal((await readFile(join(root, "test-workspace", "main.tf"), "utf8")).includes("required_version"), true);
 const read = await fetch(base + "/v1/workspaces/test-workspace/files/main.tf", { headers });
 assert.equal(read.status, 200);
 assert.equal((await read.json()).content.includes("required_version"), true);
 assert.equal((await fetch(base + "/v1/workspaces/test-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "../escape.tf", content: "x" }) })).status, 400);
 assert.equal((await fetch(base + "/v1/workspaces/test-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "terraform.tfvars", content: 'secret = "x"' }) })).status, 400);
}));

test("workspace configuration changes invalidate prior Terraform prerequisites", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "revision-test" }) });
 await fetch(base + "/v1/workspaces/revision-test/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }' }) });
 const plan = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "revision-test", action: "plan" }) });
 assert.equal(plan.status, 409);
 const validate = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "revision-test", action: "validate" }) });
 assert.equal(validate.status, 409);
}));

test("destroy apply requires distinct approval and is not enabled by normal apply approval", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "destroy-guard" }) });
 await fetch(base + "/v1/workspaces/destroy-guard/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }' }) });
 const ordinary = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "destroy-guard", action: "apply-destroy", planSha256: "0".repeat(64), approved: true }) });
 assert.equal(ordinary.status, 409);
}));

test("agent audit history is persisted locally and never includes Terraform source contents", async () => withAgent(async ({ base, headers }) => {
 const created = await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "audit-test" }) });
 assert.equal(created.status, 201);
 const saved = await fetch(base + "/v1/workspaces/audit-test/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'resource "null_resource" "example" {}' }) });
 assert.equal(saved.status, 200);
 const response = await fetch(base + "/v1/audit?workspaceId=audit-test", { headers });
 assert.equal(response.status, 200);
 const body = await response.json();
 assert.ok(body.events.some(event => event.type === "workspace.connected"));
 assert.ok(body.events.some(event => event.type === "configuration.saved" && event.metadata.filename === "main.tf"));
 assert.equal(JSON.stringify(body.events).includes("null_resource"), false);
}));

test("destroy plan can be generated, inspected and applied only with its own approvals", async () => withAgent(async ({ base, headers }) => {
 const request = (path, body) => fetch(base + path, { method: "POST", headers, body: JSON.stringify(body) });
 await request("/v1/workspaces", { workspaceId: "destroy-flow" });
 await request("/v1/workspaces/destroy-flow/files", { name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }' });
 async function complete(action, extras = {}) {
  const started = await request("/v1/jobs", { workspaceId: "destroy-flow", action, ...extras });
  assert.equal(started.status, 202, action);
  const { jobId } = await started.json();
  for (let attempt = 0; attempt < 50; attempt++) {
   const response = await fetch(base + "/v1/jobs/" + jobId, { headers });
   const job = await response.json();
   if (job.status !== "running") return job;
   await new Promise(resolve => setTimeout(resolve, 30));
  }
  throw new Error(action + " did not finish");
 }
 assert.equal((await complete("init")).status, "succeeded");
 assert.equal((await complete("validate")).status, "succeeded");
 const plan = await complete("destroy-plan");
 assert.equal(plan.status, "succeeded");
 assert.equal((await request("/v1/jobs", { workspaceId: "destroy-flow", action: "show-destroy", planSha256: "0".repeat(64) })).status, 409);
 const inspected = await complete("show-destroy", { planSha256: plan.planSha256 });
 assert.equal(inspected.status, "succeeded");
 assert.match(inspected.output, /resource_changes/);
 assert.equal((await request("/v1/jobs", { workspaceId: "destroy-flow", action: "apply-destroy", planSha256: plan.planSha256, approved: true })).status, 409);
 const applied = await complete("apply-destroy", { planSha256: plan.planSha256, approved: true, destroyApproved: true });
 assert.equal(applied.status, "succeeded");
}));


test("workspace files are locked while a Terraform job is running", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "locked-workspace" }) });
 const started = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "locked-workspace", action: "init" }) });
 assert.equal(started.status, 202);
 const blocked = await fetch(base + "/v1/workspaces/locked-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }' }) });
 assert.equal(blocked.status, 409);
 assert.match((await blocked.json()).error, /cannot be changed while a Terraform job is running/i);
 const { jobId } = await started.json();
 for (let attempt = 0; attempt < 80; attempt++) {
  const response = await fetch(base + "/v1/jobs/" + jobId, { headers });
  const job = await response.json();
  if (job.status !== "running") { assert.equal(job.status, "succeeded"); break; }
  if (attempt === 79) throw new Error("Delayed init did not finish");
  await new Promise(resolve => setTimeout(resolve, 25));
 }
 const saved = await fetch(base + "/v1/workspaces/locked-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }' }) });
 assert.equal(saved.status, 200);
}, 500));


test("unsupported agent operations fail closed with an explicit capability error", async () => withAgent(async ({ base, headers }) => {
 const response = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "capability-check", action: "cancel" }) });
 assert.equal(response.status, 400);
 assert.match((await response.json()).error, /not allowlisted/i);
}));

test("file writes cannot implicitly create an unregistered workspace", async () => withAgent(async ({ base, headers }) => {
 const response = await fetch(base + "/v1/workspaces/not-registered/files", {
  method: "POST", headers,
  body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }' })
 });
 assert.equal(response.status, 404);
 assert.match((await response.json()).error, /has not been registered/i);
}));

test("reconnecting a registered workspace is idempotent and preserves its files", async () => withAgent(async ({ base, headers }) => {
 const register = () => fetch(base + "/v1/workspaces", {
  method: "POST", headers,
  body: JSON.stringify({ workspaceId: "reconnect-safe" })
 });
 assert.equal((await register()).status, 201);
 await fetch(base + "/v1/workspaces/reconnect-safe/files", {
  method: "POST", headers,
  body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }' })
 });
 const response = await register();
 assert.equal(response.status, 200);
 assert.equal((await response.json()).files.some(file => file.name === "main.tf"), true);
 const loaded = await fetch(base + "/v1/workspaces/reconnect-safe/files/main.tf", { headers });
 assert.match((await loaded.json()).content, /required_version/);
}));

test("workspace job history is scoped and omits full command output", async () => withAgent(async ({ base, headers }) => {
 const create = await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "job-history-a" }) });
 assert.equal(create.status, 201);
 const start = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "job-history-a", action: "init" }) });
 assert.equal(start.status, 202);
 const { jobId } = await start.json();
 let job;
 for (let i = 0; i < 50; i++) {
  job = await (await fetch(base + "/v1/jobs/" + jobId, { headers })).json();
  if (job.status !== "running") break;
  await new Promise(resolve => setTimeout(resolve, 20));
 }
 const history = await fetch(base + "/v1/jobs?workspaceId=job-history-a", { headers });
 assert.equal(history.status, 200);
 const body = await history.json();
 assert.equal(body.jobs.length, 1);
 assert.equal(body.jobs[0].id, jobId);
 assert.equal(Object.hasOwn(body.jobs[0], "output"), false);
 assert.equal(typeof body.jobs[0].outputPreview, "string");
 const other = await fetch(base + "/v1/jobs?workspaceId=job-history-b", { headers });
 assert.equal(other.status, 404);

}));

test("workspace revision prevents stale browser edits from overwriting newer configuration", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "revision-conflict" }) });
 const initial = await fetch(base + "/v1/workspaces/revision-conflict/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: "resource \"null_resource\" \"one\" {}", expectedRevision: 0 }) });
 assert.equal(initial.status, 200);
 const firstRead = await (await fetch(base + "/v1/workspaces/revision-conflict/files/main.tf", { headers })).json();
 assert.equal(firstRead.revision, 1);
 const updated = await fetch(base + "/v1/workspaces/revision-conflict/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: "resource \"null_resource\" \"two\" {}", expectedRevision: 1 }) });
 assert.equal(updated.status, 200);
 const stale = await fetch(base + "/v1/workspaces/revision-conflict/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: "resource \"null_resource\" \"stale\" {}", expectedRevision: 1 }) });
 assert.equal(stale.status, 409);
 const final = await (await fetch(base + "/v1/workspaces/revision-conflict/files/main.tf", { headers })).json();
 assert.match(final.content, /two/);
 assert.doesNotMatch(final.content, /stale/);
}));

test("job requests reject unsupported actions before creating workspace directories", async () => withAgent(async ({ base, headers, root }) => {
 const response = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "should-not-exist", action: "shell" }) });
 assert.equal(response.status, 400);
 assert.match((await response.json()).error, /not allowlisted/i);
 const dirs = await (await import("node:fs/promises")).readdir(root);
 assert.equal(dirs.includes("should-not-exist"), false);
}));

test("file reads and lists do not implicitly create an unregistered workspace", async () => withAgent(async ({ base, headers, root }) => {
 const list = await fetch(base + "/v1/workspaces/ghost-workspace/files", { headers });
 assert.equal(list.status, 404);
 const read = await fetch(base + "/v1/workspaces/ghost-workspace/files/main.tf", { headers });
 assert.equal(read.status, 404);
 const dirs = await (await import("node:fs/promises")).readdir(root);
 assert.equal(dirs.includes("ghost-workspace"), false);
}));

test("valid job actions require explicit workspace registration", async () => withAgent(async ({ base, headers, root }) => {
 const response = await fetch(base + "/v1/jobs", {
  method: "POST", headers,
  body: JSON.stringify({ workspaceId: "unregistered-job", action: "init" })
 });
 assert.equal(response.status, 404);
 assert.match((await response.json()).error, /workspace has not been registered/i);
 const dirs = await (await import("node:fs/promises")).readdir(root);
 assert.equal(dirs.includes("unregistered-job"), false);
}));

test("agent audit records terminal job success and failure metadata without command output", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "job-audit" }) });
 const start = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "job-audit", action: "init" }) });
 assert.equal(start.status, 202);
 const { jobId } = await start.json();
 for (let attempt = 0; attempt < 80; attempt++) {
  const job = await (await fetch(base + "/v1/jobs/" + jobId, { headers })).json();
  if (job.status !== "running") break;
  await new Promise(resolve => setTimeout(resolve, 20));
 }
 const response = await fetch(base + "/v1/audit?workspaceId=job-audit", { headers });
 const events = (await response.json()).events;
 assert.ok(events.some(event => event.type === "terraform.job_started" && event.metadata.jobId === jobId));
 const completed = events.find(event => event.type === "terraform.job_succeeded" && event.metadata.jobId === jobId);
 assert.ok(completed);
 assert.equal(completed.metadata.exitCode, 0);
 assert.equal(JSON.stringify(events).includes("No command output should be logged"), false);
}));

test("concurrent writes using one workspace revision serialize and reject the stale writer", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "concurrent-save" }) });
 const create = await fetch(base + "/v1/workspaces/concurrent-save/files", {
  method: "POST", headers,
  body: JSON.stringify({ name: "main.tf", content: 'resource "null_resource" "initial" {}', expectedRevision: 0 })
 });
 assert.equal(create.status, 200);
 const revision = (await create.json()).revision;
 const bodyA = { name: "main.tf", content: 'resource "null_resource" "winner_a" {}', expectedRevision: revision };
 const bodyB = { name: "main.tf", content: 'resource "null_resource" "winner_b" {}', expectedRevision: revision };
 const responses = await Promise.all([
  fetch(base + "/v1/workspaces/concurrent-save/files", { method: "POST", headers, body: JSON.stringify(bodyA) }),
  fetch(base + "/v1/workspaces/concurrent-save/files", { method: "POST", headers, body: JSON.stringify(bodyB) })
 ]);
 const statuses = responses.map(response => response.status).sort();
 assert.deepEqual(statuses, [200, 409]);
 const final = await (await fetch(base + "/v1/workspaces/concurrent-save/files/main.tf", { headers })).json();
 assert.match(final.content, /winner_[ab]/);
}));


test("cancellation terminates an active Terraform process and marks its job cancelled", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "cancel-running" }) });
 const started = await fetch(base + "/v1/jobs", { method: "POST", headers, body: JSON.stringify({ workspaceId: "cancel-running", action: "init" }) });
 assert.equal(started.status, 202);
 const { jobId } = await started.json();
 let observedRunning = false;
 for (let attempt = 0; attempt < 40; attempt++) {
  const response = await fetch(base + "/v1/jobs/" + jobId, { headers });
  assert.equal(response.status, 200);
  const job = await response.json();
  if (job.status === "running") { observedRunning = true; break; }
  await new Promise(resolve => setTimeout(resolve, 10));
 }
 assert.equal(observedRunning, true);
 const cancel = await fetch(base + "/v1/jobs/" + jobId + "/cancel", { method: "POST", headers });
 assert.equal(cancel.status, 202);
 let result;
 for (let attempt = 0; attempt < 80; attempt++) {
  const response = await fetch(base + "/v1/jobs/" + jobId, { headers });
  assert.equal(response.status, 200);
  result = await response.json();
  if (result.status !== "running") break;
  await new Promise(resolve => setTimeout(resolve, 25));
 }
 assert.equal(result.status, "cancelled");
 const again = await fetch(base + "/v1/jobs/" + jobId + "/cancel", { method: "POST", headers });
 assert.equal(again.status, 409);
}, 1200));


test("job history is reconstructed from persistent local audit after an agent restart", async () => {
 const root = await mkdtemp(join(tmpdir(), "infrasim-agent-restart-"));
 const port = await allocatePort();
 const mockTerraform = join(root, "mock-terraform");
 await writeFile(mockTerraform, '#!/usr/bin/env node\nprocess.exit(0);\n', { mode: 0o700 });
 await chmod(mockTerraform, 0o700);
 async function launch() {
  const child = spawn(process.execPath, ["agent/server.mjs"], { env: { ...process.env, TERRAFORM_BINARY: mockTerraform, INFRASIM_AGENT_PORT: String(port), INFRASIM_AGENT_TOKEN: "restart-token", INFRASIM_AGENT_WORKSPACE_ROOT: root }, stdio: ["ignore","pipe","pipe"] });
  const exited = once(child, "exit");
  let stdout = "", stderr = "";
  child.stdout.on("data", chunk => { stdout = (stdout+chunk.toString()).slice(-2000); });
  child.stderr.on("data", chunk => { stderr = (stderr+chunk.toString()).slice(-2000); });
  const base = "http://127.0.0.1:"+port;
  const start=Date.now();let healthy=false;
  while(Date.now()-start<5000){try{const response=await fetch(base+"/health");healthy=response.ok;if(healthy)break;}catch{} if(child.exitCode!==null)break;await new Promise(r=>setTimeout(r,30));}
  assert.equal(healthy,true,stderr||stdout||"agent not healthy");
  return {child,exited,base,stdout:()=>stdout,stderr:()=>stderr};
 }
 const headers={authorization:"Bearer restart-token","content-type":"application/json"};
 let first;
 try {
  first=await launch();
  await fetch(first.base+"/v1/workspaces",{method:"POST",headers,body:JSON.stringify({workspaceId:"persist-history"})});
  const started=await fetch(first.base+"/v1/jobs",{method:"POST",headers,body:JSON.stringify({workspaceId:"persist-history",action:"init"})});
  assert.equal(started.status,202);
  const {jobId}=await started.json();
  let current;
  for(let i=0;i<80;i++){current=await(await fetch(first.base+"/v1/jobs/"+jobId,{headers})).json();if(current.status!=="running")break;await new Promise(r=>setTimeout(r,20));}
  assert.equal(current.status,"succeeded");
  first.child.kill("SIGTERM");await first.exited;
  const second=await launch();
  try {
   await fetch(second.base+"/v1/workspaces",{method:"POST",headers,body:JSON.stringify({workspaceId:"persist-history"})});
   const history=await(await fetch(second.base+"/v1/jobs?workspaceId=persist-history",{headers})).json();
   const recovered = history.jobs.find(item => item.id === jobId);
   assert.equal(recovered?.status, "succeeded");
   assert.equal(typeof recovered?.finishedAt, "string");
   assert.equal(Object.hasOwn(recovered || {}, "output"), false);
  } finally {second.child.kill("SIGTERM");await second.exited;}
 } finally {
  if(first && first.child.exitCode===null && first.child.signalCode===null){first.child.kill("SIGTERM");await first.exited;}
  await rm(root,{recursive:true,force:true});
 }
});

test("agent restart marks an unfinished Terraform job as interrupted", async () => {
 const root = await mkdtemp(join(tmpdir(), "infrasim-agent-interrupted-"));
 const port = await allocatePort();
 const mockTerraform = join(root, "mock-terraform");
 await writeFile(mockTerraform, '#!/usr/bin/env node\\nsetInterval(() => {}, 1000);\\n', { mode: 0o700 });
 await chmod(mockTerraform, 0o700);
 const headers = { authorization: "Bearer restart-token", "content-type": "application/json" };
 async function launch() {
  const child = spawn(process.execPath, ["agent/server.mjs"], { env: { ...process.env, TERRAFORM_BINARY: mockTerraform, INFRASIM_AGENT_PORT: String(port), INFRASIM_AGENT_TOKEN: "restart-token", INFRASIM_AGENT_WORKSPACE_ROOT: root }, stdio: ["ignore","pipe","pipe"] });
  const exited = once(child, "exit");
  let stderr = "";
  child.stderr.on("data", chunk => { stderr = (stderr+chunk.toString()).slice(-2000); });
  const base = "http://127.0.0.1:"+port;
  const started = Date.now(); let healthy = false;
  while(Date.now()-started<5000){try{healthy=(await fetch(base+"/health")).ok;if(healthy)break;}catch{} if(child.exitCode!==null)break;await new Promise(r=>setTimeout(r,30));}
  assert.equal(healthy,true,stderr||"agent failed to start");
  return { child, exited, base };
 }
 let first;
 try {
  first=await launch();
  await fetch(first.base+"/v1/workspaces",{method:"POST",headers,body:JSON.stringify({workspaceId:"interrupted-work"})});
  const started=await fetch(first.base+"/v1/jobs",{method:"POST",headers,body:JSON.stringify({workspaceId:"interrupted-work",action:"init"})});
  const {jobId}=await started.json();
  await new Promise(r=>setTimeout(r,80));
  first.child.kill("SIGTERM"); await first.exited;
  const second=await launch();
  try {
   await fetch(second.base+"/v1/workspaces",{method:"POST",headers,body:JSON.stringify({workspaceId:"interrupted-work"})});
   const history=await(await fetch(second.base+"/v1/jobs?workspaceId=interrupted-work",{headers})).json();
   const recovered=history.jobs.find(item=>item.id===jobId);
   assert.equal(recovered?.status,"interrupted");
   assert.ok(recovered?.finishedAt);
  } finally {second.child.kill("SIGTERM");await second.exited;}
 } finally {
  if(first && first.child.exitCode===null && first.child.signalCode===null){first.child.kill("SIGTERM");await first.exited;}
  await rm(root,{recursive:true,force:true});
 }
});

test("Terraform CLI version endpoint is authenticated and returns only a safe version string", async () => withAgent(async ({ base, headers }) => {
 const unauthenticated = await fetch(base + "/v1/terraform/version");
 assert.equal(unauthenticated.status, 401);
 const response = await fetch(base + "/v1/terraform/version", { headers });
 assert.equal(response.status, 200);
 const result = await response.json();
 assert.equal(result.installed, true);
 assert.equal(typeof result.version, "string");
 assert.match(result.version, /^mock-version$/);
 assert.equal(Object.hasOwn(result, "path"), false);
 assert.equal(Object.hasOwn(result, "environment"), false);
}));

test("Terraform CLI version endpoint fails safely when the binary is unavailable", async () => {
 const root = await mkdtemp(join(tmpdir(), "infrasim-agent-no-terraform-"));
 const port = await allocatePort();
 const child = spawn(process.execPath, ["agent/server.mjs"], {
  env: {
   ...process.env,
   TERRAFORM_BINARY: join(root, "terraform-does-not-exist"),
   INFRASIM_AGENT_PORT: String(port),
   INFRASIM_AGENT_TOKEN: "test-token",
   INFRASIM_AGENT_WORKSPACE_ROOT: root,
  },
  stdio: ["ignore", "ignore", "ignore"],
 });
 const exited = once(child, "exit");
 const base = "http://127.0.0.1:" + port;
 try {
  const start = Date.now();
  let healthy = false;
  while (Date.now() - start < 5000) {
   try { healthy = (await fetch(base + "/health")).ok; if (healthy) break; } catch {}
   await new Promise(resolve => setTimeout(resolve, 30));
  }
  assert.equal(healthy, true);
  const response = await fetch(base + "/v1/terraform/version", {
   headers: { authorization: "Bearer test-token" },
  });
  assert.equal(response.status, 503);
  const result = await response.json();
  assert.equal(result.installed, false);
  assert.equal(result.version, null);
  assert.match(result.detail, /Install Terraform/i);
 } finally {
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
  await exited.catch(() => {});
  await rm(root, { recursive: true, force: true });
 }
});


test("workspace supports local Terraform variable files without exposing them in directory listings", async () => withAgent(async ({ base, headers, root }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "variables-workspace" }) });
 const saved = await fetch(base + "/v1/workspaces/variables-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "terraform.tfvars", content: 'aws_region = "eu-west-1"\ndb_password = "local-only-secret"\n', expectedRevision: 0 }) });
 assert.equal(saved.status, 200);
 const listing = await fetch(base + "/v1/workspaces/variables-workspace/files", { headers });
 const listed = await listing.json();
 assert.equal(listed.files.some(file => file.name === "terraform.tfvars"), true);
 assert.equal(JSON.stringify(listed).includes("local-only-secret"), false);
 const read = await fetch(base + "/v1/workspaces/variables-workspace/files/terraform.tfvars", { headers });
 assert.match((await read.json()).content, /local-only-secret/);
 const variableFile = await readFile(join(root, "variables-workspace", "terraform.tfvars"), "utf8");
 assert.match(variableFile, /db_password/);
 const variableStat = await (await import("node:fs/promises")).stat(join(root, "variables-workspace", "terraform.tfvars"));
 assert.equal(variableStat.mode & 0o777, 0o600);
 const rejected = await fetch(base + "/v1/workspaces/variables-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "terraform.tfstate", content: "{}" }) });
 assert.equal(rejected.status, 400);
 const hidden = await fetch(base + "/v1/workspaces/variables-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: ".secrets.tfvars", content: "secret = true" }) });
 assert.equal(hidden.status, 400);
}));

test("Terraform state and plan artefacts are never accepted as editable agent files", async () => withAgent(async ({ base, headers }) => {
 await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "reject-state-files" }) });
 for (const name of ["terraform.tfstate","terraform.tfstate.backup","terraform.tfplan","approved.tfplan","terraform.tfstate.json"]) {
  const response=await fetch(base+"/v1/workspaces/reject-state-files/files",{method:"POST",headers,body:JSON.stringify({name,content:"{}"})});
  assert.equal(response.status,400,name);
 }
 const accepted=await fetch(base+"/v1/workspaces/reject-state-files/files",{method:"POST",headers,body:JSON.stringify({name:"env.production.tfvars",content:"region = \"eu-west-1\""})});
 assert.equal(accepted.status,200);
}));
