"use client";

import React from "react";

import { ShieldCheck } from "lucide-react";
import type { PolicyResult } from "@core/governance/plan-policy";
import type { TerraformPlanMode } from "../model";

export interface TerraformPlanResource {
  address?: string;
  type?: string;
  change?: { actions?: string[] };
}

export interface TerraformPlanCounts {
  add: number;
  destroy: number;
  update: number;
  replace: number;
}

interface TerraformPlanReviewProps {
  hasPlan: boolean;
  resources: TerraformPlanResource[];
  counts: TerraformPlanCounts;
  planMode: TerraformPlanMode;
  planSha: string;
  policyResult: PolicyResult | null;
  approval: boolean;
  destroyConfirmOpen: boolean;
  destroyApproval: boolean;
  canApply: boolean;
  targetLabel: string;
  canApplyDestroy: boolean;
  onApprovalChange: (approved: boolean) => void;
  onDestroyApprovalChange: (approved: boolean) => void;
  onApply: () => void;
  onCancelApply: () => void;
  onApplyDestroy: () => void;
  onCancelDestroy: () => void;
}

export function TerraformPlanReview({
  hasPlan,
  resources,
  counts,
  planMode,
  planSha,
  policyResult,
  approval,
  destroyConfirmOpen,
  destroyApproval,
  canApply,
  canApplyDestroy,
  targetLabel,
  onApprovalChange,
  onDestroyApprovalChange,
  onApply,
  onCancelApply,
  onApplyDestroy,
  onCancelDestroy,
}: TerraformPlanReviewProps) {
  return (
    <>
      {hasPlan && (
        <section className="card">
          <div className="section-row">
            <div>
              <div className="card-title">{planMode === "destroy" ? "Reviewed destroy plan" : "Reviewed execution plan"}</div>
              <div className="card-sub">Confirmed target: {targetLabel}</div>
              <div className="card-sub">
                Resource actions parsed from the saved Terraform plan JSON{planMode === "destroy" ? " · explicit destroy plan" : ""}
              </div>
            </div>
            <ShieldCheck color="#80e0c1" />
          </div>

          <div className="three-col">
            {[
              { label: "Add", value: counts.add },
              { label: "Change", value: counts.update },
              { label: "Destroy", value: counts.destroy },
            ].map(item => (
              <div key={item.label} className="card" style={{ padding: 12 }}>
                <div className="card-sub">{item.label}</div>
                <div className="stat-value" style={{ fontSize: 22, marginTop: 6 }}>{item.value}</div>
              </div>
            ))}
          </div>

          {counts.replace > 0 && (
            <div className="card-sub" style={{ marginTop: 10 }}>Replacement actions: {counts.replace}</div>
          )}

          <div style={{ marginTop: 13, display: "grid", gap: 7 }}>
            {resources.slice(0, 30).map((resource, index) => (
              <div
                key={resource.address || index}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  fontSize: 10,
                  borderBottom: "1px solid #202b3a",
                  padding: "8px 0",
                }}
              >
                <code>{resource.address || resource.type || "Resource"}</code>
                <span className="tag">{(resource.change?.actions || []).join(" → ")}</span>
              </div>
            ))}
          </div>

          {planSha && (
            <div className="card-sub" style={{ marginTop: 12, wordBreak: "break-all" }}>Plan SHA-256: {planSha}</div>
          )}

          {policyResult && (
            <div style={{ marginTop: 14, padding: 12, border: "1px solid " + (policyResult.allowed ? "#285b4c" : "#70423d"), borderRadius: 9 }}>
              <div className="mini-row">
                <strong style={{ fontSize: 11 }}>Plan policy evaluation</strong>
                <span className={policyResult.allowed ? "status" : "status warn"}>
                  {policyResult.allowed ? "Policy checks passed" : "Apply blocked"}
                </span>
              </div>
              <div className="card-sub">
                {policyResult.counts.critical} critical · {policyResult.counts.warning} warnings · {policyResult.counts.info} informational
              </div>
              {planMode === "destroy" && (
                <p className="card-sub">
                  The delete-protection rule is not treated as a violation for an explicitly generated destroy plan.
                  Other critical policy findings still block execution, and a separate destruction approval is required.
                </p>
              )}
              {policyResult.findings.map(finding => (
                <div key={finding.id} style={{ padding: "9px 0", borderBottom: "1px solid #202b3a" }}>
                  <div className="mini-row">
                    <strong style={{ fontSize: 10 }}>{finding.title}</strong>
                    <span className={finding.severity === "critical" ? "status warn" : "tag"}>{finding.severity}</span>
                  </div>
                  <p className="card-sub">{finding.message}</p>
                  <p className="card-sub">Remediation: {finding.remediation}</p>
                </div>
              ))}
            </div>
          )}

          <label style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 10, marginTop: 14 }}>
            <input type="checkbox" checked={approval} onChange={event => onApprovalChange(event.target.checked)} />
            I reviewed the resources, actions, target account or project, and region in this exact plan.
          </label>
        </section>
      )}

      {approval && canApply && (
        <section className="card" style={{ borderColor: "#795c34" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#efc17c" }}>Final apply confirmation</div>
          <p className="card-sub" style={{ lineHeight: 1.6, marginTop: 7 }}>
            Applying this saved plan changes the state managed by this workspace. It may create, change or delete cloud resources and can incur charges or downtime. Confirm the target account or project, region, credentials and exact resource actions before proceeding.
          </p>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button className="btn btn-primary" onClick={onApply} disabled={!approval}>Apply reviewed plan</button>
            <button className="btn" onClick={onCancelApply}>Cancel</button>
          </div>
        </section>
      )}

      {destroyConfirmOpen && canApplyDestroy && (
        <section className="card" style={{ borderColor: "#8a4a42" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#f0a99a" }}>Destructive apply confirmation</div>
          <p className="card-sub" style={{ lineHeight: 1.6, marginTop: 7 }}>
            This applies a separately generated Terraform destroy plan. It will permanently remove infrastructure
            resources and may cause data loss or downtime. Confirm every target before proceeding.
          </p>
          <label style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 10, marginTop: 12 }}>
            <input type="checkbox" checked={destroyApproval} onChange={event => onDestroyApprovalChange(event.target.checked)} />
            I explicitly approve destruction of the resources listed in this destroy plan.
          </label>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button
              className="btn"
              style={{ background: "#572a28", borderColor: "#8a4a42" }}
              onClick={onApplyDestroy}
              disabled={!destroyApproval}
            >
              Apply destroy plan
            </button>
            <button className="btn" onClick={onCancelDestroy}>Cancel</button>
          </div>
        </section>
      )}
    </>
  );
}
