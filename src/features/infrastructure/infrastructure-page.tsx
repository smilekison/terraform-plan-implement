"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, Database, Network, Search, Shield, Workflow } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { useActiveProjectId, useTopologyModel } from "@/features/topology/model";
import { useWorkspaceSelection } from "@/lib/workspace/workspace-selection-store";
import { filterInfrastructureResources, summarizeInfrastructure } from "./inventory-model";

export function InfrastructurePage() {
  const projectId = useActiveProjectId();
  const [topology, , hydrated] = useTopologyModel(projectId);
  const project = useWorkspaceSelection(state => state.projects.find(item => item.id === projectId));
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const summary = useMemo(() => summarizeInfrastructure(topology), [topology]);
  const resources = useMemo(
    () => filterInfrastructureResources(topology.resources, query, status),
    [topology.resources, query, status],
  );

  return (
    <div className="page">
      <PageHeader
        eyebrow="Engineering / resource model"
        title="Infrastructure"
        description={`Project-scoped inventory for ${project?.name ?? "the active project"}. This view reads the local topology model, not live cloud accounts.`}
        action={<Link className="btn btn-primary" href="/topology/editor">Open topology editor</Link>}
      />
      {!hydrated ? <div className="card" role="status">Loading the selected project inventory…</div> : (
        <>
          <div className="stat-grid">
            <div className="card"><Network color="#80e0c1" /><div className="stat-value">{summary.resources}</div><div className="card-sub">Modelled resources</div></div>
            <div className="card"><Workflow color="#80e0c1" /><div className="stat-value">{summary.connections}</div><div className="card-sub">Modelled connections</div></div>
            <div className="card"><Shield color="#80e0c1" /><div className="stat-value">{summary.securityBoundaries}</div><div className="card-sub">Firewall boundaries</div></div>
            <div className="card"><Database color="#80e0c1" /><div className="stat-value">{summary.dataServices}</div><div className="card-sub">Data services</div></div>
          </div>
          <section className="card">
            <div className="section-row">
              <div><div className="card-title">Resource inventory</div><div className="card-sub">{topology.name} · {resources.length} of {summary.resources} resources</div></div>
              <span className="tag">Local model</span>
            </div>
            <div className="two-col" style={{ marginTop: 14 }}>
              <label>
                <span className="field-label">Search resources</span>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}><Search size={15} color="#8290a5" /><input className="field" aria-label="Search resources" placeholder="Name, ID, type, region or CIDR" value={query} onChange={event => setQuery(event.target.value)} /></span>
              </label>
              <label><span className="field-label">Health status</span><select className="field" aria-label="Filter by health status" value={status} onChange={event => setStatus(event.target.value)}><option value="all">All statuses</option><option value="healthy">Healthy</option><option value="warning">Warning</option><option value="failed">Failed</option><option value="unknown">Unknown</option></select></label>
            </div>
            {resources.length ? (
              <div style={{ overflowX: "auto" }}>
                <table className="table">
                  <thead><tr><th>Resource / Terraform address</th><th>Type</th><th>Region</th><th>Zone / CIDR</th><th>Status</th></tr></thead>
                  <tbody>{resources.map(resource => <tr key={resource.id}><td style={{ color: "#e3edf8" }}>{resource.name}<div className="mini-meta">{resource.metadata?.terraformAddress ?? resource.id}</div></td><td>{resource.kind}</td><td>{resource.region}</td><td>{resource.zone ?? resource.cidr ?? "—"}</td><td><span className={`status${resource.status === "failed" || resource.status === "warning" ? " warn" : ""}`}>{resource.status}</span></td></tr>)}</tbody>
                </table>
              </div>
            ) : (
              <EmptyState title={summary.resources ? "No matching resources" : "No resources in this project"} description={summary.resources ? "Change the search or health filter to see more resources." : "Add infrastructure resources to this project's topology. The inventory will update automatically."} action={summary.resources ? <button className="btn" onClick={() => { setQuery(""); setStatus("all"); }}>Clear filters</button> : <Link className="btn btn-primary" href="/topology/editor">Add infrastructure resources</Link>} />
            )}
          </section>
          <section className="card" style={{ marginTop: 15 }}>
            <div className="section-row"><div className="card-title">Model health summary</div><Activity size={17} color="#80e0c1" /></div>
            <div className="mini-list">
              {(["healthy", "warning", "failed", "unknown"] as const).map(key => <div className="mini-row" key={key}><span className="mini-main">{key[0].toUpperCase() + key.slice(1)}</span><span className="mini-meta">{summary[key]}</span></div>)}
            </div>
            <p className="card-sub" style={{ marginTop: 12 }}>These are statuses recorded in the selected local topology model. They are not observed cloud health checks or live provider inventory.</p>
          </section>
        </>
      )}
    </div>
  );
}
