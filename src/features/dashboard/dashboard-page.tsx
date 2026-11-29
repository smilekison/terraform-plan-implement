"use client";

import Link from "next/link";
import { Activity, ArrowUpRight, Boxes, CheckCircle2, GitBranch, Network, Play, Plus, ShieldCheck, Zap } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { useActiveProjectId, useTopologyModel } from "@/features/topology/model";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { scenarios } from "@/lib/demo-data";
import { validateTopology } from "@core/topology/validate";
import type { SimulationResult } from "@core/domain";
import type { Project } from "@/features/projects/types";
import { initialProjects } from "@/features/projects/project-data";
import { WORKSPACE_KEYS, isProjectList } from "@/lib/workspace";

export function DashboardPage() {
  const projectId = useActiveProjectId();
  const [topology, , topologyHydrated] = useTopologyModel(projectId);
  const [projects] = usePersistentState<Project[]>(WORKSPACE_KEYS.projects, initialProjects, isProjectList);
  const project = projects.find((item) => item.id === projectId);
  const [allHistory] = usePersistentState<SimulationResult[]>(WORKSPACE_KEYS.simulations, []);
  const history = allHistory.filter((run) => run.projectId === projectId);
  const findings = validateTopology(topology);
  const errors = findings.filter((issue) => issue.severity === "error").length;
  const warnings = findings.filter((issue) => issue.severity === "warning").length;
  const latest = history[0];
  const latestScore = latest && latest.summary.checks
    ? Math.round((latest.summary.passed / latest.summary.checks) * 100)
    : null;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Workspace overview"
        title="Infrastructure, understood."
        description={`Project workspace · ${project?.name ?? topology.name}`}
        action={<Link className="btn btn-primary" href="/simulations/new"><Plus size={15} /> New simulation</Link>}
      />
      <div className="stat-grid">
        <StatCard label="Simulation runs" value={String(history.length)} detail="Saved for this project" icon={Activity} />
        <StatCard label="Model findings" value={topologyHydrated ? String(findings.length) : "—"} detail={topologyHydrated ? errors + " errors · " + warnings + " warnings" : "Loading project model"} icon={CheckCircle2} />
        <StatCard label="Topology resources" value={topologyHydrated ? String(topology.resources.length) : "—"} detail={topology.name} icon={Network} />
        <StatCard label="Current validation" value={topologyHydrated ? (errors === 0 ? "Pass" : "Review") : "—"} detail="Structural model checks" icon={ShieldCheck} />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="section-row">
            <div><div className="card-title">{topology.name}</div><div className="card-sub">{topology.description}</div></div>
            <span className={errors > 0 ? "status warn" : "status"}>{topologyHydrated ? errors > 0 ? "Needs attention" : "Model loaded" : "Loading"}</span>
          </div>
          <div className="flow">
            <div className="flow-node"><Network size={18} color="#80e0c1" /><strong>Resources</strong><small>{topology.resources.length} modeled</small></div>
            <span className="flow-arrow">→</span>
            <div className="flow-node"><Boxes size={18} color="#79a9ff" /><strong>Connections</strong><small>{topology.links.length} modeled</small></div>
            <span className="flow-arrow">→</span>
            <div className="flow-node"><GitBranch size={18} color="#e7bc79" /><strong>Validation</strong><small>{findings.length} findings</small></div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#8795a8" }}>
            <span>Active project topology</span>
            <Link href="/topology" style={{ color: "#80e0c1" }}>Open topology <ArrowUpRight size={12} style={{ verticalAlign: "middle" }} /></Link>
          </div>
        </section>

        <section className="card">
          <div className="section-row"><div><div className="card-title">Latest simulation</div><div className="card-sub">Latest run for this project</div></div>{latest && <span className={latest.status === "failed" ? "status warn" : "status"}>{latest.status}</span>}</div>
          {latest ? <>
            <div style={{ font: "800 30px Manrope", margin: "19px 0 4px" }}>{latestScore ?? "—"}<span style={{ fontSize: 14, color: "#8392a5" }}>/100</span></div>
            <div className="card-sub">{latest.summary.passed} passed · {latest.summary.warnings} warnings · {latest.summary.failed} errors</div>
            <div className="progress"><span style={{ width: (latestScore ?? 0) + "%" }} /></div>
            <div className="mini-list" style={{ marginTop: 19 }}>
              <div className="mini-row"><span className="mini-main">Execution duration</span><span className="mini-meta">{latest.durationMs} ms</span></div>
              <div className="mini-row"><span className="mini-main">Resources evaluated</span><span className="mini-meta">{topology.resources.length}</span></div>
            </div>
          </> : <div className="empty" style={{ marginTop: 15 }}>No simulation has been run for this project yet.</div>}
          <Link href="/simulations/new" className="btn btn-primary" style={{ marginTop: 16 }}><Play size={14} /> Run simulation</Link>
        </section>
      </div>

      <div style={{ marginTop: 24 }}>
        <div className="section-row">
          <div><div className="card-title">Quick actions</div><div className="card-sub">Work with this project&apos;s infrastructure model</div></div>
          <Link href="/projects" className="muted" style={{ fontSize: 10 }}>All projects →</Link>
        </div>
        <div className="quick-grid">
          <Link className="quick-card" href="/simulations/new"><Play /><strong>Run simulation</strong><small>Validate this topology</small></Link>
          <Link className="quick-card" href="/topology/editor"><Network /><strong>Open topology editor</strong><small>Design this project</small></Link>
          <Link className="quick-card" href="/scenarios"><Zap /><strong>Explore scenarios</strong><small>Test failure modes</small></Link>
          <Link className="quick-card" href="/imports/terraform"><Plus /><strong>Import Terraform</strong><small>Review plan changes</small></Link>
        </div>
      </div>

      <div className="dashboard-grid" style={{ marginTop: 15 }}>
        <section className="card">
          <div className="section-row"><div><div className="card-title">Recent simulation runs</div><div className="card-sub">Actual activity for this project</div></div><Link href="/simulations" className="muted" style={{ fontSize: 10 }}>View all →</Link></div>
          {history.length ? <div className="mini-list">{history.slice(0, 5).map((run) => (
            <div className="mini-row" key={run.id}><div><div className="mini-main">{run.id}</div><div className="mini-meta">{new Date(run.startedAt).toLocaleString()} · {run.summary.checks} checks</div></div><span className={run.status === "failed" ? "status warn" : "status"}>{run.status}</span></div>
          ))}</div> : <div className="empty">Your simulation history will appear here after this project&apos;s first run.</div>}
        </section>
        <section className="card">
          <div className="section-row"><div><div className="card-title">Scenario library</div><div className="card-sub">{scenarios.length} built-in profiles available</div></div><Link href="/scenarios" className="muted" style={{ fontSize: 10 }}>Browse →</Link></div>
          <div className="mini-list">{scenarios.slice(0, 4).map((item) => (
            <div className="mini-row" key={item.id}><div><div className="mini-main">{item.name}</div><div className="mini-meta">{item.category} · {item.durationSeconds}s</div></div><span className="tag">{item.enabled ? "Ready" : "Disabled"}</span></div>
          ))}</div>
        </section>
      </div>
    </div>
  );
}
