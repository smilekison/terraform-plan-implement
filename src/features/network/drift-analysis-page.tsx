"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Download, GitCompareArrows, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { demoTopology } from "@core/fixtures/demo-topology";
import { compareTopologies, type TopologyDriftReport } from "@core/topology/drift";
import { TopologySchema } from "@core/schemas/topology.schema";
import { downloadJson } from "@/lib/files/download-json";

const format=(value:unknown)=>JSON.stringify(value,null,2);
export function DriftAnalysisPage(){
 const [baseline,setBaseline]=useState(format(demoTopology));
 const [candidate,setCandidate]=useState(format({...demoTopology,id:"candidate",name:"Candidate deployment",resources:demoTopology.resources.map(resource=>resource.id==="app"?{...resource,status:"warning" as const}:resource).concat([{id:"worker",name:"Background Worker",kind:"compute" as const,region:"eu-west-1",status:"healthy" as const,x:510,y:420}]),links:demoTopology.links.concat([{id:"l6",source:"app",target:"worker",protocol:"HTTPS",port:443}])}));
 const [report,setReport]=useState<TopologyDriftReport|null>(null);
 const [error,setError]=useState("");
 function analyse(){
  let left:unknown,right:unknown;
  try{left=JSON.parse(baseline);right=JSON.parse(candidate);}catch{setReport(null);setError("Both snapshots must contain valid JSON.");return;}
  const a=TopologySchema.safeParse(left),b=TopologySchema.safeParse(right);
  if(!a.success||!b.success){const issues=[...(!a.success?a.error.issues.map(issue=>"Baseline · "+issue.path.join(".")+": "+issue.message):[]),...(!b.success?b.error.issues.map(issue=>"Candidate · "+issue.path.join(".")+": "+issue.message):[])];setReport(null);setError(issues.slice(0,8).join("\n"));return;}
  setReport(compareTopologies(a.data,b.data));setError("");
 }
 function reset(){setBaseline(format(demoTopology));setCandidate(format({...demoTopology,id:"candidate",name:"Candidate deployment",resources:demoTopology.resources.map(resource=>resource.id==="app"?{...resource,status:"warning" as const}:resource).concat([{id:"worker",name:"Background Worker",kind:"compute" as const,region:"eu-west-1",status:"healthy" as const,x:510,y:420}]),links:demoTopology.links.concat([{id:"l6",source:"app",target:"worker",protocol:"HTTPS",port:443}])}));setReport(null);setError("");}
 const totals=report?report.resources.added+report.resources.removed+report.resources.changed+report.links.added+report.links.removed:0;
 return <div className="page">
  <PageHeader eyebrow="Engineering / change intelligence" title="Infrastructure Drift" description="Compare two topology snapshots and understand exactly what changed before promoting a deployment." action={<span className="tag">Snapshot comparison</span>}/>
  <div className="stat-grid">
   <div className="card"><div className="stat-label">Resources added</div><div className="stat-value">{report?.resources.added??"—"}</div></div>
   <div className="card"><div className="stat-label">Resources removed</div><div className="stat-value">{report?.resources.removed??"—"}</div></div>
   <div className="card"><div className="stat-label">Resources changed</div><div className="stat-value">{report?.resources.changed??"—"}</div></div>
   <div className="card"><div className="stat-label">Total drift items</div><div className="stat-value">{report?totals:"—"}</div></div>
  </div>
  <div className="two-col" style={{marginTop:15}}>
   <section className="card"><div className="section-row"><div><div className="card-title">Baseline snapshot</div><div className="card-sub">Current or approved topology JSON</div></div><span className="tag">A · Baseline</span></div><textarea aria-label="Baseline topology JSON" className="field" spellCheck={false} value={baseline} onChange={event=>setBaseline(event.target.value)} style={{minHeight:420,fontFamily:"ui-monospace,monospace",fontSize:10,lineHeight:1.5,resize:"vertical"}}/></section>
   <section className="card"><div className="section-row"><div><div className="card-title">Candidate snapshot</div><div className="card-sub">Proposed deployment or imported plan</div></div><span className="tag">B · Candidate</span></div><textarea aria-label="Candidate topology JSON" className="field" spellCheck={false} value={candidate} onChange={event=>setCandidate(event.target.value)} style={{minHeight:420,fontFamily:"ui-monospace,monospace",fontSize:10,lineHeight:1.5,resize:"vertical"}}/></section>
  </div>
  <div style={{display:"flex",gap:9,marginTop:14,flexWrap:"wrap"}}><button className="btn btn-primary" onClick={analyse}><GitCompareArrows size={14}/> Compare snapshots</button><button className="btn btn-secondary" onClick={reset}><RotateCcw size={13}/> Reset example</button>{report&&<button className="btn" onClick={()=>downloadJson(report,"infrasim-drift-report.json")}><Download size={13}/> Export report</button>}</div>
  {error&&<div role="alert" className="card" style={{marginTop:14,borderColor:"#9d5948",color:"#f0ad9c",whiteSpace:"pre-wrap",fontSize:11}}>{error}</div>}
  {report&&<div style={{marginTop:16}}>
   <section className="card"><div className="section-row"><div><div className="card-title">Drift summary</div><div className="card-sub">Unchanged resources: {report.resources.unchanged} · Unchanged links: {report.links.unchanged}</div></div><span className="tag">{totals} changes detected</span></div>
    <div className="mini-list">{[...report.changes.resources.map(change=>({...change,scope:"Resource"})),...report.changes.links.map(change=>({...change,scope:"Connection"}))].map(change=><div className="mini-row" key={change.scope+change.id}>
     <div style={{display:"flex",gap:10,alignItems:"center"}}>{change.kind==="added"?<ArrowUpRight size={17} color="#80e0c1"/>:change.kind==="removed"?<ArrowDownRight size={17} color="#efbd79"/>:<GitCompareArrows size={16} color="#9db9ff"/>}<div><div className="mini-main">{change.name}</div><div className="mini-meta">{change.scope} · {change.kind} · {change.id}{change.fields?.length? " · "+change.fields.map(field=>field.field).join(", "):""}</div></div></div>
     <span className={change.kind==="removed"?"status warn":"status"}>{change.kind}</span>
    </div>)}</div>
   </section>
   {report.changes.resources.filter(change=>change.kind==="changed").map(change=><section className="card" key={change.id} style={{marginTop:12}}><div className="card-title">{change.name} · field-level changes</div><div className="mini-list">{change.fields?.map(field=><div className="mini-row" key={field.field}><div><div className="mini-main">{field.field}</div><div className="mini-meta">Before: {String(field.before??"—")} · After: {String(field.after??"—")}</div></div></div>)}</div></section>)}
  </div>}
  <section className="card" style={{marginTop:15}}><div className="card-title">How comparison works</div><div className="card-sub" style={{marginTop:7}}>Stable resource and connection IDs are compared across snapshots. Field-level changes are reported, object key order is ignored, and both inputs are validated against the same runtime topology schema before comparison. This is a topology-model comparison, not a live cloud inventory scan.</div></section>
 </div>;
}
