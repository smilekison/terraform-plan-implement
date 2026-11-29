"use client";

import React from "react";

import { Circle, CircleCheck, LoaderCircle, Terminal } from "lucide-react";
import { EXECUTION_ACTIONS, type TerraformActionId, type TerraformPlanMode } from "../model";

interface TerraformExecutionPipelineProps {
  connected: boolean;
  busy: boolean;
  activeAction: TerraformActionId;
  completed: TerraformActionId[];
  planSha: string;
  planMode: TerraformPlanMode;
  canValidate: boolean;
  canPlan: boolean;
  canShow: boolean;
  canShowDestroy: boolean;
  canApply: boolean;
  canApplyDestroy: boolean;
  onRunAction: (action: TerraformActionId, planSha?: string) => void;
  onRequestApply: () => void;
  onRequestDestroy: () => void;
}

export function TerraformExecutionPipeline({
  connected,
  busy,
  activeAction,
  completed,
  planSha,
  planMode,
  canValidate,
  canPlan,
  canShow,
  canShowDestroy,
  canApply,
  canApplyDestroy,
  onRunAction,
  onRequestApply,
  onRequestDestroy,
}: TerraformExecutionPipelineProps) {
  return (
    <section className="card">
      <div className="section-row">
        <div>
          <div className="card-title">Execution pipeline</div>
          <div className="card-sub">Prerequisites are enforced by the UI and local agent. Unsaved editor changes disable infrastructure-mutating actions.</div>
        </div>
        <Terminal size={17} color="#80e0c1" />
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        {EXECUTION_ACTIONS.map(item => {
          const action = item.id as TerraformActionId;
          const done = completed.includes(action);
          const current = activeAction === action && busy;
          const allowed = action === "fmt" || action === "init"
            ? true
            : action === "validate"
              ? canValidate
              : action === "plan" || action === "destroy-plan"
                ? canPlan
                : action === "show"
                  ? canShow && planMode === "normal"
                  : action === "show-destroy"
                    ? canShowDestroy && planMode === "destroy"
                    : action === "apply"
                      ? canApply
                      : action === "apply-destroy"
                        ? canApplyDestroy
                        : false;

          const label = action === "apply" || action === "apply-destroy"
            ? "Review"
            : action === "show" || action === "show-destroy"
              ? "Inspect"
              : action === "fmt"
                ? "Check formatting"
                : action === "init"
                  ? "Run init"
                  : action === "validate"
                    ? "Validate"
                    : action === "destroy-plan"
                      ? "Plan destroy"
                      : "Create plan";

          const run = () => {
            if (action === "show" || action === "show-destroy") onRunAction(action, planSha);
            else if (action === "apply") onRequestApply();
            else if (action === "apply-destroy") onRequestDestroy();
            else onRunAction(action);
          };

          return (
            <div
              key={action}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: 10,
                border: "1px solid #263648",
                borderRadius: 9,
                background: current ? "#18283a" : "#101923",
              }}
            >
              <div style={{ color: done ? "#80e0c1" : current ? "#79a9ff" : "#617187" }}>
                {done ? <CircleCheck size={17} /> : current ? <LoaderCircle size={17} /> : <Circle size={17} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 700 }}>{item.label}</div>
                <div className="card-sub">{item.detail}</div>
              </div>
              <button className="btn" disabled={!connected || busy || !allowed} onClick={run}>
                {label}
              </button>
            </div>
          );
        })}
      </div>
      <p className="card-sub" style={{ marginTop: 12, lineHeight: 1.6 }}>
        Editing configuration marks the editor as unsaved. Saving uses the last server revision; if another browser
        or process has changed the workspace, the save is rejected so changes are not silently overwritten. Every
        successful save invalidates the current plan and resets prerequisites. Apply always uses the exact saved
        plan artifact, not a fresh implicit plan.
      </p>
    </section>
  );
}
