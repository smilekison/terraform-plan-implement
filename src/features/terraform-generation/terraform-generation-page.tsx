"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {ArrowRight,CheckCircle2,Copy,Download,FileCode2,RefreshCw,ShieldAlert} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {useActiveProjectId,useTopologyModel} from "@/features/topology/model";
import {useWorkspaceSelection} from "@/lib/workspace/workspace-selection-store";
import {validateTopology} from "@core/topology/validate";
import {generateAwsTerraform,type GeneratedTerraformBundle} from "@core/terraform/generate-topology";
import {saveGeneratedTerraformBundle,type StoredTerraformBundle} from "./bundle-store";
import {topologyFingerprint} from "./topology-fingerprint";

export function TerraformGenerationPage(){
 const projectId=useActiveProjectId();
 const [topology,,hydrated]=useTopologyModel(projectId);
 const projects=useWorkspaceSelection(state=>state.projects);
 const project=projects.find(item=>item.id===projectId);
 const issues=useMemo(()=>validateTopology(topology),[topology]);
 const errors=issues.filter(issue=>issue.severity==="error");
 const [stored,setStored]=useState<StoredTerraformBundle|null>(null);
 const [activeFile,setActiveFile]=useState("main.tf");
 const [notice,setNotice]=useState("");
 useEffect(()=>{try{const raw=window.localStorage.getItem("infrasim-generated-terraform:"+projectId);if(raw){const parsed=JSON.parse(raw) as StoredTerraformBundle;if(parsed.projectId===projectId&&typeof parsed.topologyFingerprint==="string"&&parsed.bundle?.provider==="aws"&&Array.isArray(parsed.bundle.files))setStored(parsed);else setStored(null);}else setStored(null);}catch{setStored(null);}},[projectId]);
 const generate=()=>{try{const bundle:GeneratedTerraformBundle=generateAwsTerraform(topology);const value={projectId,topologyName:topology.name,generatedAt:new Date().toISOString(),topologyFingerprint:topologyFingerprint(topology),bundle};saveGeneratedTerraformBundle(window.localStorage,value);setStored(value);setActiveFile("main.tf");setNotice("Generated Terraform bundle saved to this browser for the active project. Review assumptions before importing it into the local agent.");}catch(error){setNotice(error instanceof Error?error.message:"Could not generate Terraform.");}};
 const isCurrent=!!stored&&stored.topologyFingerprint===topologyFingerprint(topology);
 const selected=stored?.bundle.files.find(file=>file.name===activeFile)??stored?.bundle.files[0];
 const download=(name:string,content:string)=>{const blob=new Blob([content],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download=name;anchor.click();URL.revokeObjectURL(url);};
 const copy=()=>{if(selected)void navigator.clipboard?.writeText(selected.content).then(()=>setNotice(selected.name+" copied to clipboard."));};
 return <div className="page terraform-generation-page">
  <PageHeader eyebrow="Infrastructure delivery / code generation" title="Terraform generator" description={"Generate a reviewable AWS Terraform starting bundle from "+(project?.name??"the active project")+" topology."} action={<span className="tag">AWS provider · v5</span>}/>
  <div className="card terraform-generator-source"><div><div className="card-title">Source architecture</div><div className="card-sub">{topology.name} · {topology.resources.length} resources · {topology.links.length} connections</div></div><Link className="btn" href="/topology/editor">Edit topology</Link></div>
  {errors.length>0&&<div className="card terraform-generator-errors" role="alert"><ShieldAlert size={16}/><div><strong>Generation blocked by architecture errors</strong>{errors.map(issue=><p key={issue.code+issue.resourceId}>{issue.message}</p>)}</div></div>}
  <div className="card terraform-generator-controls"><div><div className="card-title">AWS Terraform bundle</div><div className="card-sub">Creates main.tf, variables.tf, outputs.tf, a local terraform.tfvars template and an assumptions README.</div></div><button className="btn btn-primary" onClick={generate} disabled={!hydrated||errors.length>0||topology.resources.length===0}><RefreshCw size={13}/>Generate bundle</button></div>
  {notice&&<div className="card" role="status" style={{marginTop:12,color:"#9fe6d0",fontSize:10}}>{notice}</div>}
  {stored&&!isCurrent&&<div className="card terraform-generator-stale" role="status"><ShieldAlert size={15}/><span>The topology has changed since this bundle was generated. Regenerate before importing or planning it.</span></div>}
  {stored&&<div className="terraform-generator-layout">
   <section className="card"><div className="section-row"><div><div className="card-title">Generated files</div><div className="card-sub">{stored.bundle.resourceCount} AWS resources · Generated {new Date(stored.generatedAt).toLocaleString()}</div></div><span className="status">Saved locally</span></div><div className="terraform-generated-file-list">{stored.bundle.files.map(file=><button key={file.name} className={activeFile===file.name?"terraform-generated-file active":"terraform-generated-file"} onClick={()=>setActiveFile(file.name)}><FileCode2 size={14}/>{file.name}<span>{file.content.length.toLocaleString()} chars</span></button>)}</div><div className="terraform-generator-actions"><button className="btn" onClick={copy} disabled={!selected}><Copy size={12}/>Copy file</button><button className="btn" onClick={()=>selected&&download(selected.name,selected.content)} disabled={!selected}><Download size={12}/>Download file</button></div></section>
   <section className="card"><div className="section-row"><div><div className="card-title">{selected?.name??"Terraform source"}</div><div className="card-sub">Read-only generated preview · edit in Terraform execution workspace after import</div></div><span className="tag">HCL / Markdown</span></div><pre className="terraform-generated-code">{selected?.content??""}</pre></section>
  </div>}
  {stored&&isCurrent&&stored.bundle.warnings.length>0&&<section className="card terraform-generator-warnings"><div className="card-title">Review before planning</div>{stored.bundle.warnings.map((warning,index)=><div className="terraform-generator-warning" key={index}><ShieldAlert size={13}/><span>{warning}</span></div>)}</section>}
  {stored&&isCurrent&&<section className="card terraform-generator-next"><div><CheckCircle2 size={16}/><div><strong>Bundle ready for local execution</strong><span>Import the generated .tf files into the Terraform agent workspace, supply required variables, run fmt/init/validate, and inspect the saved plan.</span></div></div><Link className="btn btn-primary" href="/terraform">Continue to Terraform execution <ArrowRight size={13}/></Link></section>}
  <section className="card terraform-generator-boundary"><div className="card-title">What this generator does and does not do</div><p className="card-sub">This first provider mapping generates AWS VPCs, subnets, internet gateways, security groups, EC2 instances, application load balancers, RDS instances and ElastiCache clusters. The internet symbol is conceptual. Missing network relationships become explicit input variables. The generator does not create credentials, inspect your AWS account, verify quotas, or guarantee that a plan is production-safe. Review generated rules, subnet groups, certificates, variables, costs and the exact plan before approval.</p></section>
 </div>;
}
