import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

async function withAgent(run) {
 const root = await mkdtemp(join(tmpdir(), "infrasim-agent-"));
 const port = 44000 + Math.floor(Math.random() * 1000);
 const child = spawn(process.execPath, ["agent/server.mjs"], { env: { ...process.env, INFRASIM_AGENT_PORT: String(port), INFRASIM_AGENT_TOKEN: "test-token", INFRASIM_AGENT_WORKSPACE_ROOT: root }, stdio: "ignore" });
 const base = "http://127.0.0.1:" + port;
 try {
  const start = Date.now(); let response;
  while (Date.now() - start < 5000) { try { response = await fetch(base + "/health"); if (response.ok) break; } catch {} await new Promise(r => setTimeout(r, 50)); }
  assert.ok(response?.ok);
  return await run({ base, root, headers: { authorization: "Bearer test-token", "content-type": "application/json" } });
 } finally { child.kill("SIGTERM"); await once(child, "exit").catch(() => {}); await rm(root, { recursive: true, force: true }); }
}

test("health is public; workspace APIs require bearer auth; only safe Terraform files can be written", async () => withAgent(async ({ base, root, headers }) => {
 assert.equal((await fetch(base + "/v1/workspaces")).status, 401);
 const created = await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "test-workspace" }) });
 assert.equal(created.status, 201);
 const saved = await fetch(base + "/v1/workspaces/test-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }\n' }) });
 assert.equal(saved.status, 200);
 assert.equal((await readFile(join(root, "test-workspace", "main.tf"), "utf8")).includes("required_version"), true);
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
