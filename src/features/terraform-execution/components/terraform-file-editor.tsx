"use client";

import React from "react";

import { Copy, FileCode2, Save, Upload, Wifi } from "lucide-react";
import type { AgentFile } from "../agent-client";

interface TerraformFileEditorProps {
  connected: boolean;
  busy: boolean;
  loadingFile: boolean;
  sourceDirty: boolean;
  files: AgentFile[];
  activeFile: string;
  source: string;
  newFileName: string;
  onSelectFile: (name: string) => void;
  onRefresh: () => void;
  onCopy: () => void;
  onReset: () => void;
  onSourceChange: (value: string) => void;
  onSave: () => void;
  onNewFileNameChange: (value: string) => void;
  onAddFile: () => void;
  generatedBundleAvailable: boolean;
  generatedBundleStale: boolean;
  onImportGeneratedBundle: () => void;
}

export function TerraformFileEditor({
  connected,
  busy,
  loadingFile,
  sourceDirty,
  files,
  activeFile,
  source,
  newFileName,
  onSelectFile,
  onRefresh,
  onCopy,
  onReset,
  onSourceChange,
  onSave,
  onNewFileNameChange,
  onAddFile,
  generatedBundleAvailable,
  generatedBundleStale,
  onImportGeneratedBundle,
}: TerraformFileEditorProps) {
  return (
    <section className="card">
      <div className="section-row">
        <div>
          <div className="card-title">Configuration workspace</div>
          <div className="card-sub">Edit a multi-file Terraform root module; save each file into the selected local workspace.</div>
        </div>
        <span className="tag">HCL · {activeFile}</span>
        <span className={sourceDirty ? "status warn" : "status"}>{sourceDirty ? "Unsaved edits" : "Saved"}</span>
      </div>

      {connected && generatedBundleStale && <div className="card-sub" role="status" style={{margin:"12px 0",color:"#e4c48e"}}>A saved generated bundle is out of date. Regenerate it from the current topology before importing.</div>}
      {connected && generatedBundleAvailable && <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,margin:"12px 0",padding:10,border:"1px solid #315b4c",borderRadius:8,background:"#10231e"}}><div><div style={{fontSize:10,fontWeight:700,color:"#b8ead8"}}>Topology-generated Terraform bundle available</div><div className="card-sub">Import generated .tf files into this local agent workspace. Existing files require confirmation.</div></div><button className="btn btn-primary" onClick={onImportGeneratedBundle} disabled={busy||loadingFile}><Upload size={12}/>Import bundle</button></div>}

      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", margin: "12px 0" }}>
        <label className="card-sub" htmlFor="terraform-file-select">Open file</label>
        <select
          id="terraform-file-select"
          className="field"
          style={{ maxWidth: 260 }}
          value={activeFile}
          disabled={!connected || busy || loadingFile}
          onChange={event => onSelectFile(event.target.value)}
        >
          {files.map(file => <option key={file.name} value={file.name}>{file.name}</option>)}
        </select>
        <span className="card-sub">{files.length} file{files.length === 1 ? "" : "s"}</span>
        <button className="btn" onClick={onRefresh} disabled={!connected || busy || loadingFile}>
          <Wifi size={12} /> Refresh workspace
        </button>
        {loadingFile && <span className="card-sub" role="status">Loading file…</span>}
      </div>

      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 9 }}>
        <span className="card-sub">
          <FileCode2 size={12} style={{ verticalAlign: "middle" }} /> {activeFile} · {new TextEncoder().encode(source).length.toLocaleString()} bytes
        </span>
        <button className="btn" onClick={onCopy}><Copy size={12} /> Copy</button>
        <button className="btn" onClick={onReset} disabled={!connected || busy}>Reset sample</button>
      </div>

      <textarea
        aria-label={"Terraform " + activeFile + " editor"}
        spellCheck={false}
        className="field"
        value={source}
        onChange={event => onSourceChange(event.target.value)}
        style={{
          minHeight: 380,
          resize: "vertical",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: 11,
          lineHeight: 1.7,
          tabSize: 2,
          whiteSpace: "pre",
        }}
      />

      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button className="btn btn-primary" onClick={onSave} disabled={busy || loadingFile}>
          <Save size={13} /> Save {activeFile}
        </button>
        <div style={{ display: "flex", gap: 7, flex: 1, minWidth: 240 }}>
          <input
            className="field"
            aria-label="New Terraform filename"
            placeholder="e.g. variables.tf or terraform.tfvars"
            value={newFileName}
            maxLength={100}
            onChange={event => onNewFileNameChange(event.target.value)}
            disabled={!connected || busy}
          />
          <button className="btn" onClick={onAddFile} disabled={!connected || busy || !newFileName.trim()}>
            Add Terraform file
          </button>
        </div>
      </div>
      <p className="card-sub" style={{ marginTop: 9 }}>
        Plain .tf and .tfvars files are stored locally by the agent with owner-only file permissions. Keep secrets out of source control and do not share this workspace with untrusted browser origins.
      </p>
    </section>
  );
}
