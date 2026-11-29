import { describe, expect, it, vi } from "vitest";
import { createAgentClient, AGENT_URL, AgentError } from "./agent-client";

describe("Terraform local agent client", () => {
 it("uses the fixed loopback endpoint and bearer authentication", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ workspaces: [] }), { status: 200 }));
  const api = createAgentClient("test-token");
  await api.listFiles("workspace-1");
  expect(AGENT_URL).toBe("http://127.0.0.1:4318");
  expect(fetchMock.mock.calls[0][0]).toBe(AGENT_URL + "/v1/workspaces/workspace-1/files");
  expect((fetchMock.mock.calls[0][1]?.headers as Record<string,string>).authorization).toBe("Bearer test-token");
  fetchMock.mockRestore();
 });
 it("surfaces safe agent error messages", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }));
  await expect(createAgentClient("wrong").listFiles("workspace-1")).rejects.toBeInstanceOf(AgentError);
  vi.restoreAllMocks();
 });
});

it("sends destroy-specific approval separately", async () => {
 const fetchMock=vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify({jobId:"123",status:"running",action:"apply-destroy"}),{status:202}));
 await createAgentClient("token").startJob("workspace","apply-destroy","a".repeat(64),true,true);
 const payload=JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
 expect(payload.destroyApproved).toBe(true);
 vi.restoreAllMocks();
});



 it("requests scoped job history with the selected workspace ID", async () => {
  const fetchMock=vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify({jobs:[]}),{status:200}));
  await createAgentClient("test-token").listJobs("workspace-history");
  expect(fetchMock.mock.calls[0][0]).toBe(AGENT_URL+"/v1/jobs?workspaceId=workspace-history");
  vi.restoreAllMocks();
 });

describe("Terraform job cancellation",()=>{
 it("sends an authenticated cancellation request for a running job",async()=>{
  const fetchMock=vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify({jobId:"a".repeat(24),status:"cancelling"}),{status:202}));
  await createAgentClient("test-token").cancelJob("a".repeat(24));
  expect(fetchMock.mock.calls[0][0]).toBe(AGENT_URL+"/v1/jobs/"+"a".repeat(24)+"/cancel");
  expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
  vi.restoreAllMocks();
 });
});

it("retains an HTTP 409 status for cancellation race reconciliation", () => {
 const error = new AgentError("Only a running job can be cancelled", 409);
 expect(error.status).toBe(409);
 expect(error.name).toBe("AgentError");
});

import { buildSupportDiagnostics } from "./support-diagnostics";

describe("privacy-filtered support diagnostics", () => {
 it("exports only allowlisted metadata and strips command output", () => {
  const diagnostics = buildSupportDiagnostics({
   exportedAt: "2026-11-29T12:00:00.000Z",
   agentUrl: "http://127.0.0.1:4318",
   connected: true,
   workspaceId: "local-workspace",
   agentCapabilities: { init: true, plan: true },
   workspaceRevision: 8,
   files: [{ name: "main.tf", size: 128 }],
   recentJobs: [{
    id: "job-123",
    action: "plan",
    status: "succeeded",
    startedAt: "2026-11-29T11:00:00.000Z",
    exitCode: 0,
    outputPreview: "DO_NOT_EXPORT_COMMAND_OUTPUT",
    planSha256: "a".repeat(64),
   }],
   activeOperation: null,
  });
  const serialised = JSON.stringify(diagnostics);
  expect(diagnostics.execution.recentJobs[0].hasOutputPreview).toBe(true);
  expect(diagnostics.execution.recentJobs[0].planSha256).toBe("a".repeat(64));
  expect(serialised).not.toContain("DO_NOT_EXPORT_COMMAND_OUTPUT");
  expect(serialised).not.toContain("secret-token");
  expect(serialised).not.toContain("provider-secret");
  expect(diagnostics.privacy.excluded).toContain("Terraform source file contents");
  expect(diagnostics.privacy.excluded).toContain("Terraform state contents");
 });
});

describe("Terraform CLI preflight client", () => {
 it("returns the locally installed Terraform version", async () => {
  const fetchMock=vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify({
   installed:true,version:"1.9.8",detail:"Terraform CLI is available to the local agent."
  }),{status:200}));
  const result=await createAgentClient("test-token").terraformVersion();
  expect(fetchMock.mock.calls[0][0]).toBe(AGENT_URL+"/v1/terraform/version");
  expect(result.version).toBe("1.9.8");
  vi.restoreAllMocks();
 });
 it("preserves missing CLI diagnostics from the agent", async () => {
  vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(new Response(JSON.stringify({
   installed:false,version:null,detail:"Terraform CLI could not be started."
  }),{status:503}));
  await expect(createAgentClient("test-token").terraformVersion()).rejects.toMatchObject({ name: "AgentError", message: "Terraform CLI could not be started." });
  vi.restoreAllMocks();
 });
});
