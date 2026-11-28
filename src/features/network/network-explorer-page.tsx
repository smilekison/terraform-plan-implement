"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { useTopologyModel } from "@/features/topology/model";
import { checkReachability } from "@core/network/reachability";

export function NetworkExplorerPage() {
  const [topology] = useTopologyModel();
  const [source, setSource] = useState("internet");
  const [target, setTarget] = useState("db");
  const [protocol, setProtocol] = useState("any");
  const sourceId = topology.resources.some((resource) => resource.id === source)
    ? source
    : (topology.resources[0]?.id ?? "");
  const lastResource = topology.resources[topology.resources.length - 1];
  const targetId = topology.resources.some((resource) => resource.id === target)
    ? target
    : (lastResource?.id ?? "");
  const result = useMemo(
    () => checkReachability(topology, sourceId, targetId, protocol === "any" ? undefined : protocol),
    [topology, sourceId, targetId, protocol],
  );

  return (
    <div className="page">
      <PageHeader
        eyebrow="Engineering / network analysis"
        title="Network Path Explorer"
        description="Trace directed connectivity through the active workspace topology and constrain checks by protocol."
        action={<span className="tag">Logical network model</span>}
      />
      {topology.resources.length === 0 ? (
        <section className="card">
          <div className="card-title">No resources in this topology</div>
          <div className="card-sub">Add infrastructure in Topology Studio before exploring network paths.</div>
        </section>
      ) : (
        <>
          <section className="card">
            <div className="two-col" style={{ alignItems: "end" }}>
              <div>
                <label className="field-label" htmlFor="reachability-source">Source resource</label>
                <select id="reachability-source" className="field" value={sourceId} onChange={(event) => setSource(event.target.value)}>
                  {topology.resources.map((resource) => <option key={resource.id} value={resource.id}>{resource.name}</option>)}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="reachability-target">Destination resource</label>
                <select id="reachability-target" className="field" value={targetId} onChange={(event) => setTarget(event.target.value)}>
                  {topology.resources.map((resource) => <option key={resource.id} value={resource.id}>{resource.name}</option>)}
                </select>
              </div>
            </div>
            <div style={{ maxWidth: 360, marginTop: 16 }}>
              <label className="field-label" htmlFor="reachability-protocol">Protocol filter</label>
              <select id="reachability-protocol" className="field" value={protocol} onChange={(event) => setProtocol(event.target.value)}>
                <option value="any">Any modeled connection</option>
                <option value="TCP">TCP</option>
                <option value="HTTPS">HTTPS</option>
                <option value="HTTP">HTTP</option>
                <option value="UDP">UDP</option>
                <option value="POLICY">Policy link</option>
              </select>
            </div>
          </section>

          <div className="two-col" style={{ marginTop: 15 }}>
            <section className="card">
              <div className="section-row">
                <div className="card-title">Reachability result</div>
                <span className={result.reachable ? "status" : "status warn"}>{result.reachable ? "Reachable" : "Unreachable"}</span>
              </div>
              <div className="stat-value" style={{ fontSize: 28 }}>{result.hops}<span className="muted" style={{ fontSize: 12, fontWeight: 400 }}> hops</span></div>
              <div className="card-sub">{result.reason}</div>
              {result.path.length > 0 && (
                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 23 }}>
                  {result.path.map((id, index) => (
                    <div key={id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className="tag">{topology.resources.find((resource) => resource.id === id)?.name ?? id}</span>
                      {index < result.path.length - 1 && <ArrowRight size={13} color="#80e0c1" />}
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="card">
              <div className="section-row"><div className="card-title">Model limitations</div><ShieldCheck color="#80e0c1" size={17} /></div>
              <div className="mini-list" style={{ marginTop: 15 }}>
                {[
                  "Uses directed graph edges and optional protocol labels",
                  "Does not yet evaluate route tables, CIDR overlap, NAT state, or firewall rule precedence",
                  "Does not send packets or contact cloud resources",
                ].map((item) => <div className="mini-row" key={item}><span className="mini-main" style={{ fontWeight: 400 }}>{item}</span></div>)}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
