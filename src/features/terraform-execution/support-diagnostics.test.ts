import { describe, expect, it } from "vitest";
import { buildSupportDiagnostics } from "./support-diagnostics";

const base = {
  connected: true,
  workspaceId: "demo-workspace",
  agentUrl: "http://127.0.0.1:4318",
  agentCapabilities: { init: true, plan: true },
  workspaceRevision: 4,
  files: [{ name: "main.tf", size: 128 }],
  recentJobs: [{
    id: "0123456789abcdef01234567",
    action: "plan",
    status: "succeeded",
    startedAt: "2026-11-29T10:00:00.000Z",
    finishedAt: "2026-11-29T10:01:00.000Z",
    exitCode: 0,
    planSha256: "a".repeat(64),
    outputPreview: "sensitive command output must not be exported",
  }],
  activeOperation: null,
};

describe("privacy-filtered support diagnostics", () => {
  it("normalizes the agent endpoint to loopback origin only", () => {
    const bundle = buildSupportDiagnostics({
      ...base,
      agentUrl: "http://user:password@127.0.0.1:4318/path?token=secret#fragment",
      exportedAt: "2026-11-29T10:02:00.000Z",
    });
    expect(bundle.execution.agentUrl).toBe("http://127.0.0.1:4318");
  });

  it("excludes command output and credentials", () => {
    const bundle = buildSupportDiagnostics(base);
    const serialized = JSON.stringify(bundle);
    expect(serialized).not.toContain("sensitive command output");
    expect(serialized).not.toContain("password");
    expect(serialized).not.toContain("token=secret");
    expect(bundle.privacy.excluded).toContain("Terraform state contents");
    expect(bundle.execution.recentJobs[0].hasOutputPreview).toBe(true);
  });

  it("uses the loopback agent origin for invalid URLs", () => {
    const bundle = buildSupportDiagnostics({ ...base, agentUrl: "not a url" });
    expect(bundle.execution.agentUrl).toBe("http://127.0.0.1:4318");
  });
});