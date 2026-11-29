"use client";

import React from "react";

import { AlertTriangle, Copy, Terminal } from "lucide-react";
import type { AgentJob } from "../agent-client";

type HistoricalJob = Omit<AgentJob, "output"> & { outputPreview: string };

interface TerraformJobHistoryProps {
  recentJobs: HistoricalJob[];
  selectedJobId: string | null;
  job: AgentJob | null;
  busy: boolean;
  activeJobId: string | null;
  onSelectJob: (id: string) => void;
  onClearSelectedJob: () => void;
  onCancelJob: () => void;
  onExportDiagnostics: () => void;
}

export function TerraformJobHistory({
  recentJobs,
  selectedJobId,
  job,
  busy,
  activeJobId,
  onSelectJob,
  onClearSelectedJob,
  onCancelJob,
  onExportDiagnostics,
}: TerraformJobHistoryProps) {
  const selected = recentJobs.find(item => item.id === selectedJobId);

  return (
    <section className="card">
      <div className="section-row">
        <div>
          <div className="card-title">Command output</div>
          <div className="card-sub">Job output · refreshed once per second while running</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button className="btn" onClick={onExportDiagnostics}><Copy size={12} /> Export diagnostics</button>
          {busy && activeJobId && (
            <button className="btn" onClick={onCancelJob}><AlertTriangle size={12} /> Cancel job</button>
          )}
          <Terminal size={16} color="#80e0c1" />
        </div>
      </div>

      <div className="card-sub" style={{ marginTop: 9 }}>Recent jobs in this workspace</div>
      {recentJobs.length ? (
        <div className="mini-list">
          {recentJobs.slice(0, 8).map(item => {
            const isSelected = selectedJobId === item.id;
            const hasOutput = Boolean(item.outputPreview);
            const statusClass = item.status === "failed" ? "status warn" : item.status === "succeeded" ? "status" : "tag";
            const historyMessage = hasOutput
              ? "Output preview available"
              : item.status === "interrupted" || item.status === "unknown"
                ? "Recovered lifecycle metadata · output not retained"
                : "Output not retained in history";
            return (
              <button
                type="button"
                className="mini-row"
                key={item.id}
                aria-pressed={isSelected}
                onClick={() => onSelectJob(item.id)}
                style={{
                  textAlign: "left",
                  background: isSelected ? "#192b37" : "transparent",
                  border: isSelected ? "1px solid #47766b" : "1px solid transparent",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="mini-main">
                    {item.action} · <span className="mini-meta">{new Date(item.startedAt).toLocaleString()}</span>
                  </div>
                  <div className="mini-meta">
                    Exit {item.exitCode ?? (item.status === "running" ? "running" : "—")} · {item.id.slice(0, 12)}
                    {item.planSha256 ? " · plan " + item.planSha256.slice(0, 10) : ""}
                  </div>
                  <div className="mini-meta">{historyMessage}</div>
                </div>
                <span className={statusClass}>{item.status}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="empty" style={{ marginTop: 8 }}>No previous jobs in this workspace.</div>
      )}

      {selected && (
        <div className="card" style={{ marginTop: 10, padding: 12, background: "#111c27" }}>
          <div className="section-row">
            <div className="card-title">Selected run details</div>
            <button className="btn" onClick={onClearSelectedJob}>Clear</button>
          </div>
          <div className="two-col" style={{ marginTop: 8 }}>
            <div>
              <div className="card-sub">Action / mode</div>
              <div className="mini-main">{selected.action} · {selected.mode || "normal"}</div>
            </div>
            <div>
              <div className="card-sub">Result</div>
              <div className="mini-main">{selected.status} · exit {selected.exitCode ?? "—"}</div>
            </div>
            <div>
              <div className="card-sub">Started</div>
              <div className="mini-main">{new Date(selected.startedAt).toLocaleString()}</div>
            </div>
            <div>
              <div className="card-sub">Finished</div>
              <div className="mini-main">{selected.finishedAt ? new Date(selected.finishedAt).toLocaleString() : "Not finished"}</div>
            </div>
          </div>
          {selected.planSha256 && (
            <>
              <div className="card-sub" style={{ marginTop: 10 }}>Saved plan SHA-256</div>
              <code style={{ fontSize: 10, wordBreak: "break-all" }}>{selected.planSha256}</code>
            </>
          )}
          {!selected.outputPreview && (
            <p className="card-sub" style={{ marginTop: 10 }}>
              This is recovered lifecycle metadata. Command output is intentionally not persisted across agent restarts.
            </p>
          )}
        </div>
      )}

      <pre
        aria-live="polite"
        style={{
          background: "#080d14",
          border: "1px solid #253446",
          borderRadius: 9,
          padding: 13,
          minHeight: 170,
          maxHeight: 350,
          overflow: "auto",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          fontSize: 10,
          lineHeight: 1.6,
          color: "#b8c8da",
        }}
      >
        {job?.output || "No Terraform command has been run yet."}
      </pre>
      {job && (
        <div className="card-sub" style={{ marginTop: 8 }}>
          Job {job.id} · {job.status} · exit {job.exitCode ?? "running"}
        </div>
      )}
    </section>
  );
}
