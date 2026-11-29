export interface DiagnosticJob {
  id: string;
  action: string;
  mode?: string;
  status: string;
  startedAt: string;
  finishedAt?: string;
  exitCode: number | null;
  planSha256?: string;
  outputPreview?: string;
}

export interface DiagnosticFile {
  name: string;
  size: number;
}

export interface DiagnosticInput {
  exportedAt?: string;
  connected: boolean;
  workspaceId: string;
  agentUrl: string;
  agentCapabilities: Record<string, boolean> | null;
  workspaceRevision: number | null;
  files: DiagnosticFile[];
  recentJobs: DiagnosticJob[];
  activeOperation: { action: string; running: boolean } | null;
}

export interface SupportDiagnostics {
  product: "InfraSim";
  supportBundleVersion: 1;
  exportedAt: string;
  privacy: {
    included: string[];
    excluded: string[];
  };
  execution: {
    agentUrl: string;
    connected: boolean;
    workspaceId: string;
    agentCapabilities: Record<string, boolean> | null;
    workspaceRevision: number | null;
    files: Array<{ name: string; size: number }>;
    recentJobs: Array<{
      id: string;
      action: string;
      mode: string;
      status: string;
      startedAt: string;
      finishedAt: string | null;
      exitCode: number | null;
      planSha256: string | null;
      hasOutputPreview: boolean;
    }>;
    currentOperation: { action: string; running: boolean } | null;
  };
}

const INCLUDED = [
  "product version metadata",
  "workspace identifier",
  "agent capabilities",
  "configuration file names and sizes",
  "job lifecycle metadata",
  "plan SHA-256 fingerprints",
];

const EXCLUDED = [
  "bearer tokens",
  "Terraform source file contents",
  "provider credentials",
  "process environment variables",
  "Terraform plan JSON",
  "Terraform state contents",
  "command output",
];

function safeAgentOrigin(value: string): string {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" || parsed.hostname !== "127.0.0.1" || parsed.port !== "4318") {
      return "http://127.0.0.1:4318";
    }
    return "http://127.0.0.1:4318";
  } catch {
    return "http://127.0.0.1:4318";
  }
}

export function buildSupportDiagnostics(input: DiagnosticInput): SupportDiagnostics {
  return {
    product: "InfraSim",
    supportBundleVersion: 1,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    privacy: { included: [...INCLUDED], excluded: [...EXCLUDED] },
    execution: {
      agentUrl: safeAgentOrigin(input.agentUrl),
      connected: input.connected,
      workspaceId: input.workspaceId,
      agentCapabilities: input.agentCapabilities ? { ...input.agentCapabilities } : null,
      workspaceRevision: input.workspaceRevision,
      files: input.files.map(file => ({ name: file.name, size: file.size })),
      recentJobs: input.recentJobs.map(job => ({
        id: job.id,
        action: job.action,
        mode: job.mode ?? "normal",
        status: job.status,
        startedAt: job.startedAt,
        finishedAt: job.finishedAt ?? null,
        exitCode: job.exitCode,
        planSha256: job.planSha256 ?? null,
        hasOutputPreview: Boolean(job.outputPreview),
      })),
      currentOperation: input.activeOperation ? { ...input.activeOperation } : null,
    },
  };
}
