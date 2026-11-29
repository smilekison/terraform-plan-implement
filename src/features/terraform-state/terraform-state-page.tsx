"use client";
import {useState} from "react";
import {FileCheck2,ShieldCheck,Upload} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {createStateManifest,verifyStateBackup,type StateManifest} from "@/lib/terraform/state-backup";
import {appendAuditEvent} from "@/lib/audit/audit-log";
export function TerraformStatePage(){
 const [manifest,setManifest]=useState<StateManifest|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[expectedSha,setExpectedSha]=useState("");
 async function inspect(file?:File){
  if(!file)return;
  setBusy(true);setError("");setManifest(null);
  try{
   if(file.size>50*1024*1024)throw new Error("State backup exceeds 50 MB.");
   const bytes=new Uint8Array(await file.arrayBuffer());
   const result=expectedSha.trim()?await verifyStateBackup(file.name,bytes,expectedSha.trim()):await createStateManifest(file.name,bytes);
   setManifest(result);
   appendAuditEvent({type:result.integrityVerified?"state.backup_verified":"state.backup_inspected",actor:"local-user",workspaceId:"browser-upload",summary:(result.integrityVerified?"Verified checksum and structure for ":"Inspected structure and calculated digest for ")+file.name,metadata:{bytes:result.bytes,sha256:result.sha256,integrityVerified:result.integrityVerified}});
  }catch(reason){setError(reason instanceof Error?reason.message:"Could not inspect Terraform state backup.");}
  finally{setBusy(false);}
 }
 return <div className="page">
  <PageHeader eyebrow="Engineering / state" title="Terraform state manager" description="Inspect state backup structure and compare its digest with an independently obtained SHA-256 checksum. Files stay in your browser."/>
  <section className="card">
   <div className="section-row"><div><div className="card-title">Inspect a state backup</div><div className="card-sub">Accepts .tfstate and .tfstate.backup JSON files · 50 MB maximum</div></div><ShieldCheck color="#80e0c1"/></div>
   <label className="card-sub" htmlFor="state-expected-sha">Trusted SHA-256 checksum (optional)</label>
   <input id="state-expected-sha" value={expectedSha} onChange={event=>setExpectedSha(event.target.value)} placeholder="Paste checksum from your backup source" spellCheck={false} style={{width:"100%",margin:"8px 0 12px"}}/>
   <label className="btn btn-primary" style={{display:"inline-flex",cursor:"pointer"}}><Upload size={14}/>{busy?"Inspecting…":"Choose state backup"}<input type="file" accept=".tfstate,.backup,application/json" hidden disabled={busy} onChange={event=>inspect(event.target.files?.[0])}/></label>
   {error&&<p role="alert" className="card-sub" style={{color:"#f0a99a"}}>{error}</p>}
   {manifest&&<div style={{marginTop:16}}>
    <div className="mini-row"><strong style={{fontSize:12}}>{manifest.filename}</strong><span className="status"><FileCheck2 size={12} style={{verticalAlign:"middle"}}/> {manifest.integrityVerified?"Checksum verified":"Structure inspected"}</span></div>
    <div className="three-col" style={{marginTop:12}}><div className="card"><div className="stat-value">{(manifest.bytes/1024).toFixed(1)} KB</div><div className="card-sub">File size</div></div><div className="card"><div className="stat-value">v{manifest.schemaVersion}</div><div className="card-sub">Manifest schema</div></div><div className="card"><div className="stat-value">SHA-256</div><div className="card-sub">Calculated digest</div></div></div>
    <p className="card-sub" style={{wordBreak:"break-all"}}>{manifest.sha256}</p>
    <button className="btn" onClick={()=>navigator.clipboard?.writeText(JSON.stringify(manifest,null,2))}>Copy manifest</button>
    <p className="card-sub">{manifest.integrityVerified?"The digest matched the independently supplied checksum and the file passed structural checks.":"The digest was calculated from this file; by itself it does not independently prove integrity. Paste a trusted checksum above and select the file again to compare."} This does not prove the state is authentic, complete or consistent with a remote backend.</p>
   </div>}
  </section>
  <section className="card" style={{marginTop:15}}><div className="card-title">State safety</div><p className="card-sub" style={{lineHeight:1.7}}>This page never writes into a Terraform backend, changes state serials, removes resources or executes terraform state commands. Keep independent encrypted backups and use Terraform-supported backend locking and recovery procedures.</p></section>
 </div>;
}
