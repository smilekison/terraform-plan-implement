"use client";
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import {addEdge,useEdgesState,useNodesState,type Connection,type Edge,type Node} from "@xyflow/react";
import {CheckCircle2,Download,Upload} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {downloadJson} from "@/lib/files/download-json";
import {useActiveProjectId,useTopologyModel} from "../model";
import {useWorkspaceSelection} from "@/lib/workspace/workspace-selection-store";
import {validateTopology} from "@core/topology/validate";
import {TopologySchema} from "@core/schemas/topology.schema";
import type {InfrastructureResource,ResourceKind,ResourceStatus,Topology} from "@core/domain";
import type {ResourceNodeData} from "../resource-node";
import {buildPreset,type TopologyPreset} from "../topology-presets";
import {ArchitectureChecks,ResourcePalette,TopologyCanvas,TopologyInspector,TopologyPresetGallery} from "./index";

const toNodes=(topology:Topology):Node<ResourceNodeData>[]=>topology.resources.map(resource=>({id:resource.id,type:"resource",position:{x:resource.x,y:resource.y},data:{label:resource.name,kind:resource.kind,status:resource.status,region:resource.region,cidr:resource.cidr}}));
const toEdges=(topology:Topology):Edge[]=>topology.links.map(link=>({id:link.id,source:link.source,target:link.target,label:link.protocol,animated:true}));
const resourceLabels:Record<ResourceKind,string>={internet:"Internet",vpc:"VPC",subnet:"Subnet",gateway:"Gateway","load-balancer":"Load balancer",compute:"Compute",database:"Database",cache:"Cache",firewall:"Firewall"};

export function TopologyEditorWorkspace(){
 const activeProjectId=useActiveProjectId();
 const projects=useWorkspaceSelection(state=>state.projects);
 const activeProject=projects.find(project=>project.id===activeProjectId);
 const [topology,setTopology,hydrated]=useTopologyModel(activeProjectId);
 const topologyRef=useRef(topology);topologyRef.current=topology;
 const [nodes,setNodes,onNodesChange]=useNodesState<Node<ResourceNodeData>>([]);
 const [edges,setEdges,onEdgesChange]=useEdgesState<Edge>([]);
 const [selected,setSelected]=useState<string|null>(null);
 const [notice,setNotice]=useState("");
 const [activePreset,setActivePreset]=useState<string|null>(null);
 const [editorProjectId,setEditorProjectId]=useState("");
 const importInput=useRef<HTMLInputElement>(null);

 useEffect(()=>{
  if(!hydrated)return;
  setNodes(toNodes(topologyRef.current));setEdges(toEdges(topologyRef.current));
  setSelected(null);setEditorProjectId(activeProjectId);
 },[activeProjectId,hydrated,topology.id,setNodes,setEdges]);

 const model=useMemo<Topology>(()=>({...topology,
  resources:nodes.map(node=>{
   const previous=topology.resources.find(resource=>resource.id===node.id);
   return {...(previous??{}),id:node.id,name:node.data.label,kind:node.data.kind,region:node.data.region,status:node.data.status as ResourceStatus,cidr:node.data.cidr,x:node.position.x,y:node.position.y} as InfrastructureResource;
  }),
  links:edges.map(edge=>({id:edge.id,source:edge.source,target:edge.target,protocol:typeof edge.label==="string"?edge.label:"TCP"})),
 }),[topology,nodes,edges]);

 const issues=useMemo(()=>validateTopology(model),[model]);
 const errors=issues.filter(issue=>issue.severity==="error");
 const warnings=issues.filter(issue=>issue.severity==="warning");
 const invalidLinkIds=useMemo(()=>new Set(issues.filter(issue=>issue.code==="INVALID_CONNECTION"&&issue.resourceId).map(issue=>issue.resourceId!)),[issues]);
 const selectedNode=nodes.find(node=>node.id===selected);

 useEffect(()=>{
  if(!hydrated||editorProjectId!==activeProjectId)return;
  setTopology(current=>({...current,
   resources:nodes.map(node=>{
    const previous=current.resources.find(resource=>resource.id===node.id);
    return {...(previous??{}),id:node.id,name:node.data.label,kind:node.data.kind,region:node.data.region,status:node.data.status as ResourceStatus,cidr:node.data.cidr,x:node.position.x,y:node.position.y} as InfrastructureResource;
   }),
   links:edges.map(edge=>({id:edge.id,source:edge.source,target:edge.target,protocol:typeof edge.label==="string"?edge.label:"TCP"})),
   updatedAt:new Date().toISOString(),
  }));
 },[nodes,edges,hydrated,editorProjectId,activeProjectId,setTopology]);

 const addResource=useCallback((kind:ResourceKind)=>{
  const id=`${kind}-${crypto.randomUUID()}`;
  setNodes(current=>[...current,{id,type:"resource",position:{x:160+(current.length%4)*85,y:100+(current.length%3)*105},data:{label:`${resourceLabels[kind]} ${current.length+1}`,kind,status:"healthy",region:"eu-west-1"}}]);
  setNotice(`${resourceLabels[kind]} added to the canvas.`);
 },[setNodes]);

 const applyPreset=useCallback((preset:TopologyPreset)=>{
  const offset=nodes.length?Math.max(...nodes.map(node=>node.position.x))+360:0;
  const built=buildPreset(preset,activeProjectId,offset,0);
  const presetTopology={...topology,...built};
  setNodes(current=>[...current,...toNodes(presetTopology)]);
  setEdges(current=>[...current,...toEdges(presetTopology)]);
  setActivePreset(preset.id);
  setNotice(`${preset.name} added. Existing resources were preserved.`);
 },[nodes,activeProjectId,topology,setNodes,setEdges]);

 const onConnect=useCallback((connection:Connection)=>{
  setEdges(current=>addEdge({...connection,id:`link-${crypto.randomUUID()}`,label:"TCP",animated:true},current));
 },[setEdges]);

 const updateSelected=(patch:Partial<ResourceNodeData>)=>{
  setNodes(current=>current.map(node=>node.id===selected?{...node,data:{...node.data,...patch}}:node));
 };

 const deleteSelected=()=>{
  if(!selected)return;
  setNodes(current=>current.filter(node=>node.id!==selected));
  setEdges(current=>current.filter(edge=>edge.source!==selected&&edge.target!==selected));
  setSelected(null);
 };

 const handleImport=async(file?:File)=>{
  if(!file)return;
  try{
   const parsed:unknown=JSON.parse(await file.text());
   const checked=TopologySchema.safeParse(parsed);
   if(!checked.success){setNotice("Import rejected: "+checked.error.issues.slice(0,2).map(issue=>issue.message).join("; "));return;}
   setTopology(checked.data);setNodes(toNodes(checked.data));setEdges(toEdges(checked.data));
   setNotice(`Imported ${checked.data.resources.length} resources and ${checked.data.links.length} connections.`);
  }catch{setNotice("Import rejected: select a valid InfraSim topology JSON file.");}
  finally{if(importInput.current)importInput.current.value="";}
 };

 return <div className="page topology-editor-page">
  <PageHeader eyebrow="Engineering / visual designer" title="Topology Editor" description={`Build and validate a visual cloud architecture for ${activeProject?.name??"your active project"}.`} action={
   <div className="topology-header-actions">
    <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={event=>handleImport(event.target.files?.[0])}/>
    <button className="btn" onClick={()=>importInput.current?.click()} disabled={!hydrated}><Upload size={14}/>Import</button>
    <button className="btn" onClick={()=>downloadJson(model,"infrasim-topology.json")} disabled={!hydrated}><Download size={14}/>Export</button>
    <button className="btn btn-primary" onClick={()=>setNotice(errors.length?`Validation found ${errors.length} errors and ${warnings.length} warnings. Review the red connections and checks.`:"Validation complete: no blocking architecture errors detected.")} disabled={!hydrated}><CheckCircle2 size={14}/>Validate</button>
   </div>
  }/>
  <div className="topology-status-strip">
   <div><span className="topology-live-dot"/><strong>{activeProject?.name??"Active project"}</strong><span>Local design workspace</span></div>
   <div className="topology-status-counts"><span><b>{nodes.length}</b> resources</span><span><b>{edges.length}</b> connections</span><span className={errors.length?"topology-error-text":""}><b>{errors.length}</b> errors</span><span className={warnings.length?"topology-warning-text":""}><b>{warnings.length}</b> warnings</span></div>
  </div>
  {notice&&<div className="topology-notice" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}
  {!hydrated&&<div className="card" role="status">Loading project topology…</div>}
  <div className="topology-workspace">
   <TopologyCanvas nodes={nodes} edges={edges} invalidLinkIds={invalidLinkIds} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onSelect={setSelected} topologyName={topology.name}/>
   <aside className="topology-inspector">
    <ResourcePalette onAdd={addResource} disabled={!hydrated}/>
    <TopologyInspector node={selectedNode} onRename={value=>updateSelected({label:value})} onRegionChange={value=>updateSelected({region:value})} onStatusChange={value=>updateSelected({status:value})} onCidrChange={value=>updateSelected({cidr:value||undefined})} onDelete={deleteSelected}/>
    <ArchitectureChecks issues={issues}/>
   </aside>
  </div>
  <TopologyPresetGallery activePreset={activePreset} onAdd={applyPreset} disabled={!hydrated}/>
 </div>;
}
