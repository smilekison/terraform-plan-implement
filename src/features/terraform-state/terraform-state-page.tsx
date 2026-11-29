"use client";

import { useState } from "react";
import { FileCheck2, ShieldCheck, Upload, Copy, Database, Layers3 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { createStateManifest, verifyStateBackup, type StateManifest } from "@/lib/terraform/state-backup";
import { appendAuditEvent } from "@/lib/audit/audit-log";
import {useTopologyModel} from "@/features/topology/model";
import {mergeStateInventoryIntoTopology} from "./state-to-topology";

export function TerraformStatePage() {
  const [topology,setTopology,topologyHydrated]=useTopologyModel();
  const [manifest, setManifest] = useState<StateManifest | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [expectedSha, setExpectedSha] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [inventoryMessage,setInventoryMessage]=useState("");

  async function inspect(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    setCopyMessage("");
    setManifest(null);
    setInventoryMessage("");
    try {
      if (file.size > 50 * 1024 * 1024) throw new Error("State backup exceeds 50 MB.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = expectedSha.trim()
        ? await verifyStateBackup(file.name, bytes, expectedSha.trim())
        : await createStateManifest(file.name, bytes);
      setManifest(result);
      appendAuditEvent({
        type: result.integrityVerified ? "state.backup_verified" : "state.backup_inspected",
        actor: "local-user",
        workspaceId: "browser-upload",
        summary: (result.integrityVerified ? "Verified checksum and structure for " : "Inspected structure and calculated digest for ") + file.name,
        metadata: {
          bytes: result.bytes,
          sha256: result.sha256,
          integrityVerified: result.integrityVerified,
          resources: result.inspection?.resourceCount ?? 0,
          instances: result.inspection?.instanceCount ?? 0,
        },
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not inspect Terraform state backup.");
    } finally {
      setBusy(false);
    }
  }

  function importInventory(){
    if(!manifest?.inspection||!topologyHydrated)return;
    if(!window.confirm("Import supported managed resources from this state snapshot into the active topology? Existing imported resources will be updated; connections will not be inferred."))return;
    const result=mergeStateInventoryIntoTopology(topology,manifest.inspection,manifest.filename);
    setTopology(result.topology);
    appendAuditEvent({type:"state.inventory_imported",actor:"local-user",workspaceId:"active-project",summary:"Imported Terraform state inventory into topology",metadata:{filename:manifest.filename,added:result.added,updated:result.updated,skipped:result.skipped}});
    setInventoryMessage("State inventory merged into the active topology: "+result.added+" added, "+result.updated+" updated, "+result.skipped+" unsupported/data resources skipped. No network connections were inferred.");
  }

  async function copyManifest() {
    if (!manifest) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(manifest, null, 2));
      setCopyMessage("Manifest copied.");
    } catch {
      setCopyMessage("Clipboard access was denied by this browser.");
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Engineering / state"
        title="Terraform state inspector"
        description="Inspect a local state backup, understand its resource inventory and verify its digest against a checksum obtained independently."
      />
      <section className="card">
        <div className="section-row">
          <div>
            <div className="card-title">Inspect a state backup</div>
            <div className="card-sub">Accepts .tfstate and .tfstate.backup JSON files · 50 MB maximum · processed in this browser</div>
          </div>
          <ShieldCheck color="#80e0c1" />
        </div>
        <label className="card-sub" htmlFor="state-expected-sha">Trusted SHA-256 checksum (optional)</label>
        <input
          id="state-expected-sha"
          value={expectedSha}
          onChange={event => setExpectedSha(event.target.value)}
          placeholder="Paste checksum from your backup source"
          spellCheck={false}
          style={{ width: "100%", margin: "8px 0 12px" }}
          aria-describedby="state-checksum-help"
        />
        <p id="state-checksum-help" className="card-sub">A checksum calculated from the selected file alone is not proof of integrity. Verification requires a trusted checksum obtained separately.</p>
        <label className="btn btn-primary" style={{ display: "inline-flex", cursor: busy ? "wait" : "pointer" }}>
          <Upload size={14} />{busy ? "Inspecting…" : "Choose state backup"}
          <input
            type="file"
            accept=".tfstate,.backup,application/json"
            hidden
            disabled={busy}
            onChange={event => {
              void inspect(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
          />
        </label>
        {error && <p role="alert" className="card-sub" style={{ color: "#f0a99a", marginTop: 12 }}>{error}</p>}
        {manifest && (
          <div style={{ marginTop: 16 }}>
            <div className="mini-row">
              <strong style={{ fontSize: 12 }}>{manifest.filename}</strong>
              <span className="status">
                <FileCheck2 size={12} style={{ verticalAlign: "middle" }} /> {manifest.integrityVerified ? "Checksum verified" : "Structure inspected"}
              </span>
            </div>
            <div className="three-col" style={{ marginTop: 12 }}>
              <div className="card">
                <div className="stat-value">{(manifest.bytes / 1024).toFixed(1)} KB</div>
                <div className="card-sub">File size</div>
              </div>
              <div className="card">
                <div className="stat-value">{manifest.inspection?.resourceCount ?? 0}</div>
                <div className="card-sub">Resources</div>
              </div>
              <div className="card">
                <div className="stat-value">{manifest.inspection?.instanceCount ?? 0}</div>
                <div className="card-sub">Instances</div>
              </div>
            </div>
            <div className="two-col" style={{ marginTop: 12 }}>
              <div className="card">
                <div className="card-sub">Terraform version</div>
                <div className="mini-main">{manifest.inspection?.terraformVersion ?? "Not recorded"}</div>
              </div>
              <div className="card">
                <div className="card-sub">State serial</div>
                <div className="mini-main">{manifest.inspection?.serial ?? "—"}</div>
              </div>
              <div className="card">
                <div className="card-sub">State lineage</div>
                <div className="mini-main" style={{ wordBreak: "break-all" }}>{manifest.inspection?.lineage ?? "Not recorded"}</div>
              </div>
              <div className="card">
                <div className="card-sub">State schema version</div>
                <div className="mini-main">v{manifest.inspection?.stateSchemaVersion ?? "—"}</div>
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <div className="section-row">
                <div className="card-title"><Database size={14} style={{ verticalAlign: "middle" }} /> Resource inventory</div>
                <span className="tag">{manifest.inspection?.resources.length ?? 0} entries</span>
              </div>
              {manifest.inspection?.resources.length ? (
                <div className="mini-list">
                  {manifest.inspection.resources.map(resource => (
                    <div className="mini-row" key={resource.address}>
                      <div style={{ minWidth: 0 }}>
                        <div className="mini-main">{resource.address}</div>
                        <div className="mini-meta">{resource.provider} · {resource.mode}</div>
                        {resource.instanceAddresses.length > 0 && <div className="mini-meta" style={{wordBreak:"break-all"}}>{resource.instanceAddresses.join(" · ")}</div>}
                      </div>
                      <span className="tag"><Layers3 size={11} style={{ verticalAlign: "middle" }} /> {resource.instances} instances</span>
                    </div>
                  ))}
                </div>
              ) : <div className="empty">No resources are recorded in this state snapshot.</div>}
            </div>
            <div className="card-sub" style={{ marginTop: 14 }}>SHA-256 digest</div>
            <code style={{ display: "block", wordBreak: "break-all", fontSize: 10, margin: "7px 0 12px" }}>{manifest.sha256}</code>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="btn" onClick={() => void copyManifest()}><Copy size={13} /> Copy manifest</button><button className="btn btn-primary" onClick={importInventory} disabled={!topologyHydrated}><Layers3 size={13}/>Import inventory into topology</button></div>
            {inventoryMessage&&<p className="card-sub" role="status" style={{marginTop:9,color:"#9fe6d0"}}>{inventoryMessage}</p>}
            {copyMessage && <span className="card-sub" role="status" style={{ marginLeft: 10 }}>{copyMessage}</span>}
            <p className="card-sub" style={{ marginTop: 12, lineHeight: 1.7 }}>
              {manifest.integrityVerified
                ? "The selected file matched the independently supplied checksum and passed structural checks."
                : "The digest was calculated from this file. It does not independently prove integrity. Paste a trusted checksum above and select the file again to compare."}
              {" "}Structural parsing is not a guarantee that state is authentic, complete or consistent with a remote backend.
            </p>
          </div>
        )}
      </section>
      <section className="card" style={{ marginTop: 15 }}>
        <div className="card-title">State safety boundary</div>
        <p className="card-sub" style={{ lineHeight: 1.7 }}>
          This feature reads the file you select and generates an inspection manifest. It never writes into a Terraform backend,
          changes state serials, removes resources or executes Terraform state commands. Keep independent encrypted backups and
          use Terraform-supported backend locking and recovery procedures. State files can contain secrets in plaintext.
        </p>
      </section>
    </div>
  );
}
