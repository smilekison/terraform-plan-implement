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
