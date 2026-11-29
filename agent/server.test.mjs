import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("health is public; workspace APIs require bearer auth; only safe Terraform files can be written", async () => {
 const root = await mkdtemp(join(tmpdir(), "infrasim-agent-"));
 const port = 44000 + Math.floor(Math.random() * 1000);
 const child = spawn(process.execPath, ["agent/server.mjs"], { env: { ...process.env, INFRASIM_AGENT_PORT: String(port), INFRASIM_AGENT_TOKEN: "test-token", INFRASIM_AGENT_WORKSPACE_ROOT: root }, stdio: "ignore" });
 const base = "http://127.0.0.1:" + port, headers = { authorization: "Bearer test-token", "content-type": "application/json" };
 try {
  const start = Date.now(); let response;
  while (Date.now() - start < 5000) { try { response = await fetch(base + "/health"); if (response.ok) break; } catch {} await new Promise(r => setTimeout(r, 50)); }
  assert.ok(response?.ok); assert.equal((await response.json()).service, "infrasim-local-agent");
  assert.equal((await fetch(base + "/v1/workspaces")).status, 401);
  const created = await fetch(base + "/v1/workspaces", { method: "POST", headers, body: JSON.stringify({ workspaceId: "test-workspace" }) });
  assert.equal(created.status, 201);
  const saved = await fetch(base + "/v1/workspaces/test-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "main.tf", content: 'terraform { required_version = ">= 1.5.0" }\n' }) });
  assert.equal(saved.status, 200);
  assert.equal((await readFile(join(root, "test-workspace", "main.tf"), "utf8")).includes("required_version"), true);
  const badName = await fetch(base + "/v1/workspaces/test-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "../escape.tf", content: "x" }) });
  assert.equal(badName.status, 400);
  const badExtension = await fetch(base + "/v1/workspaces/test-workspace/files", { method: "POST", headers, body: JSON.stringify({ name: "terraform.tfvars", content: "secret = \"x\"" }) });
  assert.equal(badExtension.status, 400);
 } finally { child.kill("SIGTERM"); await once(child, "exit").catch(() => {}); await rm(root, { recursive: true, force: true }); }
});
