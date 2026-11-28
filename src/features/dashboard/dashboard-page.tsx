"use client";

import Link from "next/link";
import { Activity, ArrowUpRight, Boxes, CheckCircle2, GitBranch, Network, Play, Plus, ShieldCheck, Zap } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { useTopologyModel } from "@/features/topology/model";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { scenarios } from "@/lib/demo-data";
import { validateTopology } from "@core/topology/validate";
import type { SimulationResult } from "@core/domain";

export function DashboardPage() {
  const [topology] = useTopologyModel();
  const [history] = usePersistentState<SimulationResult[]>("infrasim-simulation-history-v1", []);
  const findings = validateTopology(topology);
  const errors = findings.filter((issue) => issue.severity === "error").length;
  const warnings = findings.filter((issue) => issue.severity === "warning").length;
  const checks = history.reduce((total, run) => total + run.summary.checks, 0);
  const latest = history[0];
  const latestScore = latest && latest.summary.checks > 0
    ? Math.round((latest.summary.passed / latest.summary.checks) * 100)
    : null;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Workspace overview"
        title="Infrastructure, understood."
        description="Design your systems, test failure paths, and build confidence before deployment."
        action={<Link className="btn btn-primary" href="/simulations/new"><Plus size={15} /> New simulation</Link>}
      />
      <div className="stat-grid">
        <StatCard label="Simulation runs" value={String(history.length)} detail="Saved in this browser workspace" icon={Activity} />
        <StatCard label="Validation checks" value={checks.toLocaleString()} detail="Across recorded runs" icon={CheckCircle2} />
        <StatCard label="Topology resources" value={String(topology.resources.length)} detail={topology.name} icon={Network} />
        <StatCard label="Current findings" value={String(errors + warnings)} detail={errors + " errors · " + warnings + " warnings"} icon={ShieldCheck} />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="section-row">
            <div><div className="card-title">{topology.name}</div><div className="card-sub">{topology.description}</div></div>
            <span className={errors > 0 ? "status warn" : "status"}>{errors > 0 ? "Needs attention" : "Model loaded"}</span>
          </div>
          <div className="flow">
            <div className="flow-node"><Network size={18} color="#80e0c1" /><strong>Resources</strong><small>{topology.resources.length} modeled</small></div>
            <span className="flow-arrow">→</span>
            <div className="flow-node"><Boxes size={18} color="#79a9ff" /><strong>Connections</strong><small>{topology.links.length} modeled</small></div>
            <span className="flow-arrow">→</span>
            <div className="flow-node"><GitBranch size={18} color="#e7bc79" /><strong>Validation</strong><small>{findings.length} findings</small></div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#8795a8" }}>
            <span>Active local topology</span>
            <Link href="/topology" style={{ color: "#80e0c1" }}>Open topology <ArrowUpRight size={12} style={{ verticalAlign: "middle" }} /></Link>
          </div>
        </section>

        <section className="card">
          <div className="section-row">
            <div><div className="card-title">Latest simulation</div><div className="card-sub">Results from your most recent local run</div></div>
            {latest && <span className={latest.status === "failed" ? "status warn" : "status"}>{latest.status}</span>}
          </div>
          {latest ? <>
            <div style={{ font: "800 30px Manrope", margin: "19px 0 4px" }}>{latestScore ?? "—"}<span style={{ fontSize: 14, color: "#8392a5" }}>/100</span></div>
            <div className="card-sub">{latest.summary.passed} passed · {latest.summary.warnings} warnings · {latest.summary.failed} errors</div>
            <div className="progress"><span style={{ width: (latestScore ?? 0) + "%" }} /></div>
            <div className="mini-list" style={{ marginTop: 19 }}>
              <div className="mini-row"><span className="mini-main">Execution duration</span><span className="mini-meta">{latest.durationMs} ms</span></div>
              <div className="mini-row"><span className="mini-main">Resources evaluated</span><span className="mini-meta">{topology.resources.length}</span></div>
            </div>
          </> : <div className="empty" style={{ marginTop: 15 }}>No simulation has been run yet. Start with a baseline validation to create your first result.</div>}
          <Link href="/simulations/new" className="btn btn-primary" style={{ marginTop: 16 }}><Play size={14} /> Run simulation</Link>
        </section>
      </div>

      <div style={{ marginTop: 24 }}>
        <div className="section-row">
          <div><div className="card-title">Quick actions</div><div className="card-sub">Work with your infrastructure model</div></div>
          <Link href="/projects" className="muted" style={{ fontSize: 10 }}>All projects →</Link>
        </div>
        <div className="quick-grid">
          <Link className="quick-card" href="/simulations/new"><Play /><strong>Run simulation</strong><small>Validate the active topology</small></Link>
          <Link className="quick-card" href="/topology/editor"><Network /><strong>Open topology editor</strong><small>Design infrastructure</small></Link>
          <Link className="quick-card" href="/scenarios"><Zap /><strong>Explore scenarios</strong><small>Test failure modes</small></Link>
          <Link className="quick-card" href="/imports/terraform"><Plus /><strong>Import Terraform</strong><small>Review infrastructure plans</small></Link>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginTop: 15 }}>
        <section className="card">
          <div className="section-row"><div><div className="card-title">Recent simulation runs</div><div className="card-sub">Actual activity saved in this workspace</div></div><Link href="/simulations" className="muted" style={{ fontSize: 10 }}>View all →</Link></div>
          {history.length ? <div className="mini-list">{history.slice(0, 5).map((run) => <div className="mini-row" key={run.id}><div><div className="mini-main">{run.id}</div><div className="mini-meta">{new Date(run.startedAt).toLocaleString()} · {run.summary.checks} checks</div></div><span className={run.status === "failed" ? "status warn" : "status"}>{run.status}</span></div>)}</div> : <div className="empty">Your simulation history will appear here after the first run.</div>}
        </section>
        <section className="card">
          <div className="section-row"><div><div className="card-title">Scenario library</div><div className="card-sub">{scenarios.length} available scenario profiles</div></div><Link href="/scenarios" className="muted" style={{ fontSize: 10 }}>Browse →</Link></div>
          <div className="mini-list">{scenarios.slice(0, 4).map((scenario) => <div className="mini-row" key={scenario.id}><div><div className="mini-main">{scenario.name}</div><div className="mini-meta">{scenario.category} · {scenario.durationSeconds}s</div></div><span className="tag">{scenario.enabled ? "Ready" : "Disabled"}</span></div>)}</div>
        </section>
      </div>
    </div>
  );
}
