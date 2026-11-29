import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AgentCapabilities } from "../agent-client";
import { AgentConnectionPanel } from "./agent-connection-panel";
import { TerraformExecutionPipeline } from "./terraform-execution-pipeline";
import { TerraformFileEditor } from "./terraform-file-editor";
import { TerraformJobHistory } from "./terraform-job-history";
import { TerraformPlanReview } from "./terraform-plan-review";

const capabilities: AgentCapabilities = {
  workspaces: true,
  terraformFmt: true,
  init: true,
  validate: true,
  plan: true,
  inspectPlan: true,
  applyReviewedPlan: true,
  destroyPlan: true,
  applyDestroyWithSeparateApproval: true,
  cancellation: true,
  remoteExecution: false,
};

describe("Terraform execution components", () => {
  it("shows the local connection form without persisting or revealing the bearer token", () => {
    const html = renderToStaticMarkup(createElement(AgentConnectionPanel, {
      connected: false,
      connecting: false,
      checkingTerraform: false,
      terraformVersion: null,
      agentCapabilities: null,
      workspaceId: "demo-workspace",
      workspaceInput: "demo-workspace",
      tokenInput: "not-a-real-secret",
      agentUrl: "http://127.0.0.1:4318",
      onWorkspaceInputChange: vi.fn(),
      onTokenInputChange: vi.fn(),
      onConnect: vi.fn(),
      onDisconnect: vi.fn(),
      onSave: vi.fn(),
      onCheckTerraform: vi.fn(),
    }));

    expect(html).toContain("Local workspace ID");
    expect(html).toContain('type="password"');
    expect(html).toContain("Connect agent");
    expect(html).toContain('value="not-a-real-secret"');
  });

  it("renders the Terraform editor with explicit unsaved state and separate file controls", () => {
    const html = renderToStaticMarkup(createElement(TerraformFileEditor, {
      connected: true,
      busy: false,
      loadingFile: false,
      sourceDirty: true,
      files: [{ name: "main.tf", size: 120 }, { name: "network.tf", size: 80 }],
      activeFile: "main.tf",
      source: 'terraform { required_version = ">= 1.5.0" }',
      newFileName: "network.tf",
      onSelectFile: vi.fn(),
      onRefresh: vi.fn(),
      onCopy: vi.fn(),
      onReset: vi.fn(),
      onSourceChange: vi.fn(),
      onSave: vi.fn(),
      onNewFileNameChange: vi.fn(),
      onAddFile: vi.fn(),
    }));

    expect(html).toContain("Unsaved edits");
    expect(html).toContain('aria-label="Terraform main.tf editor"');
    expect(html).toContain("Refresh workspace");
    expect(html).toContain("Add .tf file");
  });

  it("keeps downstream Terraform operations disabled until prerequisites are met", () => {
    const html = renderToStaticMarkup(createElement(TerraformExecutionPipeline, {
      connected: true,
      busy: false,
      activeAction: "init",
      completed: [],
      planSha: "",
      planMode: "normal",
      canValidate: false,
      canPlan: false,
      canShow: false,
      canShowDestroy: false,
      canApply: false,
      canApplyDestroy: false,
      onRunAction: vi.fn(),
      onRequestApply: vi.fn(),
      onRequestDestroy: vi.fn(),
    }));

    expect(html).toContain("terraform fmt -check");
    expect(html).toContain("terraform init");
    expect(html).toContain("terraform validate");
    expect(html).toContain("Create plan");
    expect(html).toContain('disabled=""');
  });

  it("explains when an interrupted run has lifecycle metadata but no retained output", () => {
    const html = renderToStaticMarkup(createElement(TerraformJobHistory, {
      recentJobs: [{
        id: "0123456789abcdef01234567",
        workspaceId: "demo-workspace",
        action: "plan",
        mode: "normal",
        status: "interrupted",
        startedAt: "2026-11-29T10:00:00.000Z",
        finishedAt: "2026-11-29T10:01:00.000Z",
        exitCode: null,
        planSha256: undefined,
        outputPreview: "",
      }],
      selectedJobId: null,
      job: null,
      busy: false,
      activeJobId: null,
      onSelectJob: vi.fn(),
      onClearSelectedJob: vi.fn(),
      onCancelJob: vi.fn(),
      onExportDiagnostics: vi.fn(),
    }));

    expect(html).toContain("Recovered lifecycle metadata");
    expect(html).toContain("interrupted");
    expect(html).toContain("Export diagnostics");
  });

  it("does not show apply confirmations without a reviewed saved plan", () => {
    const html = renderToStaticMarkup(createElement(TerraformPlanReview, {
      hasPlan: false,
      resources: [],
      counts: { add: 0, destroy: 0, update: 0, replace: 0 },
      planMode: "normal",
      planSha: "",
      policyResult: null,
      approval: true,
      destroyConfirmOpen: true,
      destroyApproval: true,
      canApply: false,
      canApplyDestroy: false,
      onApprovalChange: vi.fn(),
      onDestroyApprovalChange: vi.fn(),
      onApply: vi.fn(),
      onCancelApply: vi.fn(),
      onApplyDestroy: vi.fn(),
      onCancelDestroy: vi.fn(),
    }));

    expect(html).not.toContain("Apply reviewed plan");
    expect(html).not.toContain("Apply destroy plan");
  });
});
