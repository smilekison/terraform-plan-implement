"use client";

export const AGENT_URL = "http://127.0.0.1:4318";
export type AgentJob = { id: string; workspaceId: string; action: string; mode?: string; status: "running" | "succeeded" | "failed" | "cancelled" | "interrupted" | "unknown"; startedAt: string; finishedAt?: string; output: string; outputPreview?: string; exitCode: number | null; planSha256?: string };
export type AgentFile = { name: string; size: number };
export type AgentAuditEvent = { id: string; type: string; workspaceId: string; summary: string; occurredAt: string; metadata?: Record<string, string | number | boolean> };
export type AgentCapabilities = { workspaces: boolean; terraformFmt: boolean; init: boolean; validate: boolean; plan: boolean; inspectPlan: boolean; applyReviewedPlan: boolean; destroyPlan: boolean; applyDestroyWithSeparateApproval: boolean; cancellation: boolean; remoteExecution: boolean };
export type AgentHealth = { status: string; service: string; version?: number; capabilities?: AgentCapabilities };
export type TerraformVersionResult = { installed: boolean; version: string | null; detail: string };
export class AgentError extends Error { constructor(message: string, readonly status?: number) { super(message); this.name = "AgentError"; } }

export function createAgentClient(token: string) {
 const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
 async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try { response = await fetch(AGENT_URL + path, { ...init, headers: { ...headers, ...(init.headers || {}) }, cache: "no-store", signal: init.signal ?? AbortSignal.timeout(10000) }); }
  catch (error) { throw new AgentError(error instanceof Error ? error.message : "Could not reach the local agent"); }
  const body = await response.json().catch(() => ({})) as { error?: string; detail?: string };
  if (!response.ok) throw new AgentError(body.error || body.detail || `Agent request failed (${response.status})`, response.status);
  return body as T;
 }
 return {
  terraformVersion: () => request<TerraformVersionResult>("/v1/terraform/version"),
  health: async () => { const response = await fetch(AGENT_URL + "/health", { cache: "no-store", signal: AbortSignal.timeout(5000) }).catch(() => null); if (!response?.ok) throw new AgentError("Local agent is not reachable. Start it on this computer first."); return response.json() as Promise<AgentHealth>; },
  createWorkspace: (workspaceId: string) => request<{ workspaceId: string; ready: boolean; files: AgentFile[] }>("/v1/workspaces", { method: "POST", body: JSON.stringify({ workspaceId }) }),
  readFile: async (workspaceId: string, name: string) => { try { return await request<{ name: string; content: string; size: number; revision: number }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}/files/${encodeURIComponent(name)}`); } catch (error) { if (error instanceof AgentError && error.status === 404) return null; throw error; } },
  saveFile: (workspaceId: string, name: string, content: string, expectedRevision?: number) => request<{ saved: boolean; revision: number; file: AgentFile; files: AgentFile[] }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}/files`, { method: "POST", body: JSON.stringify({ name, content, ...(expectedRevision !== undefined ? { expectedRevision } : {}) }) }),
  listFiles: (workspaceId: string) => request<{ files: AgentFile[]; revision: number }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}/files`),
  startJob: (workspaceId: string, action: string, planSha256?: string, approved?: boolean, destroyApproved?: boolean) => request<{ jobId: string; status: string; action: string }>("/v1/jobs", { method: "POST", body: JSON.stringify({ workspaceId, action, ...(planSha256 ? { planSha256 } : {}), ...(approved ? { approved: true } : {}), ...(destroyApproved ? { destroyApproved: true } : {}) }) }),
  getJob: (jobId: string) => request<AgentJob>(`/v1/jobs/${encodeURIComponent(jobId)}`),
  cancelJob: (jobId: string) => request<{jobId:string;status:string}>(`/v1/jobs/${encodeURIComponent(jobId)}/cancel`, { method: "POST" }),
  listJobs: (workspaceId: string) => request<{ jobs: Array<Omit<AgentJob, "output"> & { outputPreview: string }> }>(`/v1/jobs?workspaceId=${encodeURIComponent(workspaceId)}`),
  listAuditEvents: (workspaceId?: string) => request<{ events: AgentAuditEvent[] }>(`/v1/audit${workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : ""}`)
 };
}
