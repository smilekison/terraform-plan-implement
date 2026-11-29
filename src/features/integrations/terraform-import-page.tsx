"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileJson, UploadCloud, ShieldCheck, Plus, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { importTerraformPlanJson, type TerraformPlanImportResult } from "@core/importers/terraform-plan-json";
import { useActiveProjectId, useTopologyModel } from "@/features/topology/model";
import { useWorkspaceSelection } from "@/lib/workspace/workspace-selection-store";

type Preview = { projectId: string; result: TerraformPlanImportResult; filename: string };

export function TerraformImportPage() {
  const projectId = useActiveProjectId();
  const projects = useWorkspaceSelection((state) => state.projects);
  const project = projects.find((item) => item.id === projectId);
  const [, setTopology, topologyHydrated] = useTopologyModel(projectId);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const result = preview?.projectId === projectId ? preview.result : null;
  const filename = preview?.projectId === projectId ? preview.filename : "";

  async function handleFile(file?: File) {
    if (!file) return;
    setError("");
    setNotice("");
    setPreview(null);
    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5 MB import limit.");
      return;
    }
    if (!topologyHydrated) {
      setError("Wait for the active project&apos;s topology to finish loading before importing.");
      return;
    }
    try {
      setPreview({ projectId, result: importTerraformPlanJson(await file.text()), filename: file.name });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to read this plan file.");
    }
  }

  function addToWorkspace() {
    if (!result || result.resources.length === 0 || !topologyHydrated || preview?.projectId !== projectId) return;
    setTopology((current) => {
      const used = new Set(current.resources.map((resource) => resource.id));
      const idMap = new Map<string, string>();
      const imported = result.resources.map((resource, index) => {
        const base = resource.id;
        let id = base;
        let suffix = 2;
        while (used.has(id)) { id = base + "-" + suffix; suffix += 1; }
        used.add(id);
        idMap.set(resource.id, id);
        return { ...resource, id, x: 120 + (index % 4) * 210, y: 120 + Math.floor(index / 4) * 150 };
      });
      const importedLinks = result.links.flatMap((link) => {
        const source = idMap.get(link.source);
        const target = idMap.get(link.target);
        return source && target ? [{ ...link, id: "imported-" + link.id, source, target }] : [];
      });
      return {
        ...current,
        resources: [...current.resources, ...imported],
        links: [...current.links, ...importedLinks],
        updatedAt: new Date().toISOString(),
      };
    });
    setNotice(result.resources.length + " resources and " + result.links.length + " dependency connections added to " + (project?.name ?? "the active project") + "'s topology.");
    setPreview(null);
  }

  return (
    <div className="page">
      <Link href="/integrations" className="muted" style={{ fontSize: 11 }}>
        <ArrowLeft size={12} style={{ verticalAlign: "middle" }} /> Back to integrations
      </Link>
      <PageHeader
        eyebrow="Import / infrastructure as code"
        title="Terraform plan import"
        description={`Convert a Terraform show -json plan into a reviewable resource model for ${project?.name ?? "the active project"}.`}
        action={<span className="tag">Static analysis only</span>}
      />
      {!topologyHydrated && <div className="card" role="status" style={{ marginBottom: 12 }}>Loading the active project&apos;s topology…</div>}
      <div className="two-col">
        <section className="card">
          <div className="section-row"><FileJson color="#80e0c1" size={20} /><div className="card-title">Upload plan JSON</div></div>
          <div className="card-sub">Generate a plan with terraform show -json plan.out and upload the resulting JSON file.</div>
          <label className="field" style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10, minHeight: 190, marginTop: 18, borderStyle: "dashed", cursor: topologyHydrated ? "pointer" : "not-allowed", opacity: topologyHydrated ? 1 : .6 }}>
            <UploadCloud size={25} color="#80e0c1" />
            <strong style={{ fontSize: 12 }}>Choose Terraform plan JSON</strong>
            <span className="card-sub">Maximum file size: 5 MB</span>
            <input type="file" aria-label="Choose Terraform plan JSON" accept=".json,application/json" disabled={!topologyHydrated} style={{ display: "none" }} onChange={(event) => { void handleFile(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
          {filename && <div className="card-sub" style={{ marginTop: 12 }}>Selected: {filename}</div>}
          {error && <div role="alert" style={{ color: "#f0a5a5", fontSize: 11, marginTop: 12 }}>{error}</div>}
        </section>
        <section className="card">
          <div className="section-row"><ShieldCheck color="#80e0c1" size={20} /><div className="card-title">Import safety</div></div>
          <div className="mini-list" style={{ marginTop: 17 }}>
            {["JSON is parsed as data only", "No terraform init, plan, apply, provider, or module execution", "No network requests or cloud credentials", "Unsupported resource types are reported, not executed", "Import affects only the active project&apos;s local topology"].map((item) => (
              <div className="mini-row" key={item}><span style={{ fontSize: 11 }}>{item}</span><span className="status">Enforced</span></div>
            ))}
          </div>
        </section>
      </div>
      {notice && <div className="card" role="status" style={{ marginTop: 14, color: "#9af0d4", fontSize: 12 }}>
        <CheckCircle2 size={14} style={{ verticalAlign: "middle", marginRight: 7 }} />{notice} <Link href="/topology/editor" style={{ textDecoration: "underline", marginLeft: 8 }}>Open topology editor</Link>
      </div>}
      {result && (
        <section className="card" style={{ marginTop: 16 }}>
          <div className="section-row">
            <div><div className="card-title">Import preview · {project?.name ?? projectId}</div><div className="card-sub">Review the extracted resources before adding them to this project.</div></div>
            <span className="status">{result.resources.length} resources parsed</span>
          </div>
          {result.resources.length > 0 ? (
            <table className="table">
              <thead><tr><th>Resource</th><th>Kind</th><th>Region</th><th>CIDR</th><th>Terraform address</th></tr></thead>
              <tbody>{result.resources.map((resource, index) => <tr key={resource.id + "-" + index}>
                <td>{resource.name}</td><td>{resource.kind}</td><td>{resource.region}</td><td>{resource.cidr ?? "—"}</td><td>{resource.metadata?.terraformAddress}</td>
              </tr>)}</tbody>
            </table>
          ) : <div className="empty">No supported resources found.</div>}
          {result.warnings.map((warning) => <div className="card-sub" key={warning} style={{ color: "#e7bc79", marginTop: 8 }}>• {warning}</div>)}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 16 }}>
            <div className="card-sub">Resources are added to the active project&apos;s local model. Dependency connections are reconstructed when Terraform references identify imported resources.</div>
            <button className="btn btn-primary" disabled={!topologyHydrated || result.resources.length === 0} onClick={addToWorkspace}><Plus size={13} /> Add to project topology</button>
          </div>
        </section>
      )}
    </div>
  );
}
