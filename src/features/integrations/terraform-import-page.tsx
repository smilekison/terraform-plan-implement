"use client";
import {useState} from "react";
import Link from "next/link";
import {ArrowLeft,FileJson,UploadCloud,ShieldCheck,Plus,CheckCircle2} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {importTerraformPlanJson,type TerraformPlanImportResult} from "@core/importers/terraform-plan-json";
import {useTopologyModel} from "@/features/topology/model";

export function TerraformImportPage(){
 const [,setTopology]=useTopologyModel();
 const [importNotice,setImportNotice]=useState("");
 const [result,setResult]=useState<TerraformPlanImportResult|null>(null);
 const [error,setError]=useState("");
 const [filename,setFilename]=useState("");
 async function handleFile(file?:File){
  if(!file)return;
  setError("");setImportNotice("");setResult(null);setFilename(file.name);
  if(file.size>5*1024*1024){setError("File exceeds the 5 MB import limit.");return;}
  try{setResult(importTerraformPlanJson(await file.text()));}
  catch(e){setError(e instanceof Error?e.message:"Unable to read this plan file.");}
 }
 function addToWorkspace(){
  if(!result||result.resources.length===0)return;
  setTopology(current=>{
   const used=new Set(current.resources.map(resource=>resource.id));
   const idMap=new Map<string,string>();
   const imported=result.resources.map((resource,index)=>{
    const base=resource.id;
    let id=base;
    let suffix=2;
    while(used.has(id)){id=base+"-"+suffix;suffix+=1;}
    used.add(id);
    idMap.set(resource.id,id);
    return {...resource,id,x:120+(index%4)*210,y:120+Math.floor(index/4)*150};
   });
   const importedLinks=result.links.flatMap(link=>{const source=idMap.get(link.source);const target=idMap.get(link.target);return source&&target?[{...link,id:"imported-"+link.id,source,target}]:[];});
   return {...current,resources:[...current.resources,...imported],links:[...current.links,...importedLinks],updatedAt:new Date().toISOString()};
  });
  setImportNotice(result.resources.length+" resources and "+result.links.length+" dependency connections added to the active workspace topology.");
 }
 return <div className="page"><Link href="/integrations" className="muted" style={{fontSize:11}}><ArrowLeft size={12} style={{verticalAlign:"middle"}}/> Back to integrations</Link>
 <PageHeader eyebrow="Import / infrastructure as code" title="Terraform plan import" description="Convert a Terraform show -json plan into a reviewable infrastructure resource model." action={<span className="tag">Static analysis only</span>}/>
 <div className="two-col"><section className="card"><div className="section-row"><FileJson color="#80e0c1" size={20}/><div className="card-title">Upload plan JSON</div></div><div className="card-sub">Generate a plan with terraform show -json plan.out and upload the resulting JSON file.</div>
 <label className="field" style={{display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:10,minHeight:190,marginTop:18,borderStyle:"dashed",cursor:"pointer"}}><UploadCloud size={25} color="#80e0c1"/><strong style={{fontSize:12}}>Choose Terraform plan JSON</strong><span className="card-sub">Maximum file size: 5 MB</span><input type="file" accept=".json,application/json" style={{display:"none"}} onChange={e=>{void handleFile(e.target.files?.[0]);e.target.value="";}}/></label>
 {filename&&<div className="card-sub" style={{marginTop:12}}>Selected: {filename}</div>}{error&&<div style={{color:"#f0a5a5",fontSize:11,marginTop:12}}>{error}</div>}</section>
 <section className="card"><div className="section-row"><ShieldCheck color="#80e0c1" size={20}/><div className="card-title">Import safety</div></div><div className="mini-list" style={{marginTop:17}}>{["JSON is parsed as data only","No terraform init, plan, apply, provider, or module execution","No network requests or cloud credentials","Unsupported resource types are reported, not executed"].map(x=><div className="mini-row" key={x}><span style={{fontSize:11}}>{x}</span><span className="status">Enforced</span></div>)}</div></section></div>
 {importNotice&&<div className="card" style={{marginTop:14,color:"#9af0d4",fontSize:12}}><CheckCircle2 size={14} style={{verticalAlign:"middle",marginRight:7}}/>{importNotice} <Link href="/topology/editor" style={{textDecoration:"underline",marginLeft:8}}>Open topology editor</Link></div>}
 {result&&<section className="card" style={{marginTop:16}}><div className="section-row"><div><div className="card-title">Import preview</div><div className="card-sub">Review the extracted resources before adding them to a project.</div></div><span className="status">{result.resources.length} resources parsed</span></div>
 {result.resources.length>0?<table className="table"><thead><tr><th>Resource</th><th>Kind</th><th>Region</th><th>CIDR</th><th>Terraform address</th></tr></thead><tbody>{result.resources.map(r=><tr key={r.id}><td>{r.name}</td><td>{r.kind}</td><td>{r.region}</td><td>{r.cidr??"—"}</td><td>{r.metadata?.terraformAddress}</td></tr>)}</tbody></table>:<div className="empty">No supported resources found.</div>}
 {result.warnings.map(w=><div className="card-sub" key={w} style={{color:"#e7bc79",marginTop:8}}>• {w}</div>)}
 <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:16}}><div className="card-sub">Resources are added to the active local workspace model. Dependency edges are reconstructed where Terraform configuration references identify imported resources.</div><button className="btn btn-primary" disabled={result.resources.length===0} onClick={addToWorkspace}><Plus size={13}/> Add to workspace</button></div></section>}
 </div>;
}
