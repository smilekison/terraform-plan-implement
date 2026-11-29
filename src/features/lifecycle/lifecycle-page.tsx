"use client";
import Link from "next/link";
import {useMemo} from "react";
import {Activity,ArrowRight,Boxes,CloudCog,Code2,GitCompareArrows,Layers3,Play,ShieldCheck,Trash2,Workflow} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {useActiveProjectId,useTopologyModel} from "@/features/topology/model";
import {useWorkspaceSelection} from "@/lib/workspace/workspace-selection-store";
import {validateTopology} from "@core/topology/validate";

const stages=[
 {id:"design",number:"01",name:"Design architecture",description:"Create the infrastructure graph, place resources and define traffic paths.",href:"/topology/editor",action:"Open topology editor",icon:Workflow},
 {id:"configure",number:"02",name:"Configure resources",description:"Set names, regions, CIDRs, metadata, protocols and destination ports.",href:"/topology/editor",action:"Configure resources",icon:Boxes},
 {id:"validate",number:"03",name:"Validate architecture",description:"Check resource references, CIDR ranges, ingress, security boundaries and connection compatibility.",href:"/topology/editor",action:"Review architecture checks",icon:ShieldCheck},
 {id:"generate",number:"04",name:"Generate Terraform",description:"Translate the reviewed architecture into editable infrastructure-as-code and review provider-specific assumptions.",href:"/terraform/generate",action:"Generate Terraform",icon:Code2},
 {id:"plan",number:"05",name:"Plan and review",description:"Run Terraform init, validate and plan; inspect the exact saved plan and policy findings.",href:"/terraform",action:"Open Terraform execution",icon:Play},
 {id:"provision",number:"06",name:"Provision infrastructure",description:"Approve and apply only the reviewed plan through the local Terraform agent.",href:"/terraform",action:"Open apply workflow",icon:CloudCog},
 {id:"operate",number:"07",name:"Operate and observe",description:"Inspect Terraform state, compare topology baselines, review drift and estimate operating costs.",href:"/terraform/state",action:"Open operations workspace",icon:Activity},
 {id:"update",number:"08",name:"Update infrastructure",description:"Change the design or configuration, regenerate code and create a fresh plan before applying updates.",href:"/topology/editor",action:"Update architecture",icon:GitCompareArrows},
 {id:"destroy",number:"09",name:"Destroy safely",description:"Create a separate destroy plan, inspect every deletion and explicitly approve destructive execution.",href:"/terraform",action:"Review destroy workflow",icon:Trash2}
] as const;

export function LifecyclePage(){
 const projectId=useActiveProjectId();
 const [topology,,hydrated]=useTopologyModel(projectId);
 const projects=useWorkspaceSelection(state=>state.projects);
 const project=projects.find(item=>item.id===projectId);
 const issues=useMemo(()=>validateTopology(topology),[topology]);
 const errors=issues.filter(issue=>issue.severity==="error");
 const warnings=issues.filter(issue=>issue.severity==="warning");
 const ready=hydrated&&topology.resources.length>0;
 const stagesReady=new Set([...(ready?["design","configure"]:[]),...(ready&&!errors.length?["validate"]:[])]);
 return <div className="page lifecycle-page">
  <PageHeader eyebrow="Infrastructure delivery / lifecycle" title="Infrastructure lifecycle" description="One project workspace from architecture design through reviewed provisioning, day-two operations, updates and safe destruction." action={<span className="tag">Project · {project?.name??"Loading"}</span>}/>
  <section className="lifecycle-overview">
   <div><div className="eyebrow">Current architecture</div><h2>{topology.name}</h2><p>{topology.description||"No architecture description has been added yet."}</p></div>
   <div className="lifecycle-metrics"><div><strong>{topology.resources.length}</strong><span>Resources</span></div><div><strong>{topology.links.length}</strong><span>Connections</span></div><div><strong className={errors.length?"lifecycle-danger":""}>{errors.length}</strong><span>Errors</span></div><div><strong>{warnings.length}</strong><span>Warnings</span></div></div>
  </section>
  <div className="lifecycle-gate" role="status"><ShieldCheck size={17}/><div><strong>{!hydrated?"Loading project model":!ready?"Start by designing your architecture":errors.length?"Architecture has blocking validation errors":"Architecture validation gate is clear"}</strong><span>{!hydrated?"The selected project topology is being loaded.":!ready?"Add a starter pattern or create resources in the topology editor.":errors.length?"Resolve the errors before generating infrastructure code or creating a Terraform plan.":"Warnings should still be reviewed. A clean topology check does not guarantee that generated Terraform or a cloud plan is safe."}</span></div><Link className="btn" href="/topology/editor">Open design <ArrowRight size={13}/></Link></div>
  <div className="lifecycle-stage-grid">{stages.map(stage=>{const Icon=stage.icon;const done=stagesReady.has(stage.id);const blocked=["generate","plan","provision","destroy"].includes(stage.id)&&(!ready||errors.length>0);return <article className={`lifecycle-stage ${done?"is-ready":""}`} key={stage.id}><div className="lifecycle-stage-top"><span className="lifecycle-stage-number">{stage.number}</span><span className={done?"lifecycle-stage-state ready":"lifecycle-stage-state"}>{done?"Model ready":blocked?"Resolve design":ready?"Available":"Not started"}</span></div><div className="lifecycle-stage-icon"><Icon size={18}/></div><h3>{stage.name}</h3><p>{stage.description}</p><Link className="btn lifecycle-stage-action" href={stage.href}>{stage.action}<ArrowRight size={12}/></Link></article>;})}</div>
  <div className="lifecycle-secondary-grid">
   <Link href="/network/drift" className="lifecycle-secondary-card"><GitCompareArrows size={17}/><span><strong>Drift analysis</strong><small>Compare your current design against an approved local topology baseline.</small></span><ArrowRight size={13}/></Link>
   <Link href="/network/costs" className="lifecycle-secondary-card"><Activity size={17}/><span><strong>Cost model</strong><small>Estimate costs using editable assumptions and user-supplied rates.</small></span><ArrowRight size={13}/></Link>
   <Link href="/activity" className="lifecycle-secondary-card"><Layers3 size={17}/><span><strong>Activity and audit</strong><small>Review recorded local workspace and execution events.</small></span><ArrowRight size={13}/></Link>
  </div>
  <section className="card lifecycle-boundary"><div className="card-title">Execution and trust boundaries</div><p className="card-sub">Topology, cost and drift baselines are local project models. Terraform execution currently runs through a local agent on the operator&apos;s computer; it is not a hosted multi-user control plane. The operator must configure provider credentials and target scope, inspect the exact plan, and explicitly approve apply or destroy. State and drift screens must not be interpreted as live cloud inventory unless connected to an independently configured state or provider source.</p></section>
 </div>;
}
