"use client";
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {addEdge,useEdgesState,useNodesState,type Connection,type Edge,type Node} from "@xyflow/react";
import {CheckCircle2,Download,FileCode2,Upload} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {downloadJson} from "@/lib/files/download-json";
import {createStarterTopology,useActiveProjectId,useTopologyModel} from "../model";
import {useWorkspaceSelection} from "@/lib/workspace/workspace-selection-store";
import {validateTopology} from "@core/topology/validate";
import {TopologySchema} from "@core/schemas/topology.schema";
import type {InfrastructureResource,ResourceKind,ResourceStatus,Topology} from "@core/domain";
import type {ResourceNodeData} from "../resource-node";
import {buildPreset,type TopologyPreset} from "../topology-presets";
import {getInitialTopologyFocusIds} from "../topology-focus";
import {appendTopologyResources,deleteTopologyResource,duplicateTopologyLink,duplicateTopologyResource,updateTopologyDetails} from "../topology-operations";
import {ArchitectureChecks,ConnectionInspector,ResourcePalette,TopologyCanvas,TopologyInspector,TopologyPresetGallery,TopologySettings} from "./index";

const labels:Record<ResourceKind,string>={internet:"Internet",vpc:"VPC",subnet:"Subnet",gateway:"Gateway","load-balancer":"Load balancer",compute:"Compute",database:"Database",cache:"Cache",firewall:"Firewall"};
const toNodes=(model:Topology):Node<ResourceNodeData>[]=>model.resources.map(resource=>({id:resource.id,type:"resource",position:{x:resource.x,y:resource.y},data:{label:resource.name,kind:resource.kind,status:resource.status,region:resource.region,cidr:resource.cidr,metadata:resource.metadata}}));
type FlowEdge=Edge<{port?:number}>;
const toEdges=(model:Topology):FlowEdge[]=>model.links.map(link=>({id:link.id,source:link.source,target:link.target,label:link.protocol,data:{port:link.port},animated:true}));

export function TopologyEditorWorkspace(){
 const projectId=useActiveProjectId();
 const projects=useWorkspaceSelection(state=>state.projects);
 const activeProject=projects.find(project=>project.id===projectId);
 const [topology,setTopology,hydrated]=useTopologyModel(projectId);
 const topologyRef=useRef(topology);topologyRef.current=topology;
 const [nodes,setNodes,onNodesChange]=useNodesState<Node<ResourceNodeData>>([]);
 const [edges,setEdges,onEdgesChange]=useEdgesState<FlowEdge>([]);
 const [selectedEdgeId,setSelectedEdgeId]=useState<string|null>(null);
 const [fitVersion,setFitVersion]=useState(0);
 const [focusNodeIds,setFocusNodeIds]=useState<string[]>([]);
 const [selected,setSelected]=useState<string|null>(null);
 const [notice,setNotice]=useState("");
 const [activePreset,setActivePreset]=useState<string|null>(null);
 const [loadedProjectId,setLoadedProjectId]=useState("");
 const importInput=useRef<HTMLInputElement>(null);

 useEffect(()=>{
  if(!hydrated)return;
  const loaded=topologyRef.current;
  const loadedNodes=toNodes(loaded);
  setNodes(loadedNodes);setEdges(toEdges(loaded));
  const initialFocusIds=getInitialTopologyFocusIds(loaded.resources);
  setFocusNodeIds(initialFocusIds);
  setFitVersion(version=>version+1);
  setSelected(initialFocusIds[0]??null);setSelectedEdgeId(null);setLoadedProjectId(projectId);
 },[projectId,hydrated,topology.id,setNodes,setEdges]);

 const model=useMemo<Topology>(()=>({...topology,
  resources:nodes.map(node=>{
   const previous=topology.resources.find(resource=>resource.id===node.id);
   return {...(previous??{}),id:node.id,name:node.data.label,kind:node.data.kind,region:node.data.region,status:node.data.status as ResourceStatus,cidr:node.data.cidr,metadata:node.data.metadata,x:node.position.x,y:node.position.y} as InfrastructureResource;
  }),
  links:edges.map(edge=>({id:edge.id,source:edge.source,target:edge.target,protocol:typeof edge.label==="string"?edge.label:"TCP",port:edge.data?.port}))
 }),[topology,nodes,edges]);
 const issues=useMemo(()=>validateTopology(model),[model]);
 const errors=issues.filter(issue=>issue.severity==="error");
 const warnings=issues.filter(issue=>issue.severity==="warning");
 const invalidLinkIds=useMemo(()=>new Set(issues.filter(issue=>issue.code==="INVALID_CONNECTION"&&issue.resourceId).map(issue=>issue.resourceId!)),[issues]);
 const selectedNode=nodes.find(node=>node.id===selected);
 const selectedEdge=edges.find(edge=>edge.id===selectedEdgeId);

 useEffect(()=>{
  if(!hydrated||loadedProjectId!==projectId)return;
  setTopology(current=>({...current,
   resources:nodes.map(node=>{
    const previous=current.resources.find(resource=>resource.id===node.id);
    return {...(previous??{}),id:node.id,name:node.data.label,kind:node.data.kind,region:node.data.region,status:node.data.status as ResourceStatus,cidr:node.data.cidr,metadata:node.data.metadata,x:node.position.x,y:node.position.y} as InfrastructureResource;
   }),
   links:edges.map(edge=>({id:edge.id,source:edge.source,target:edge.target,protocol:typeof edge.label==="string"?edge.label:"TCP",port:edge.data?.port})),
   updatedAt:new Date().toISOString()
  }));
 },[nodes,edges,hydrated,loadedProjectId,projectId,setTopology]);

 const addResource=useCallback((kind:ResourceKind)=>{
  const id=`${kind}-${crypto.randomUUID()}`;
  setNodes(current=>{
   const nextY=current.length?Math.max(...current.map(node=>node.position.y))+180:100;
   const nextX=100+(current.length%4)*220;
   return [...current,{id,type:"resource",position:{x:nextX,y:nextY},data:{label:`${labels[kind]} ${current.length+1}`,kind,status:"healthy",region:"eu-west-1"}}];
  });
  setSelected(id);setSelectedEdgeId(null);setFocusNodeIds([id]);setFitVersion(version=>version+1);
  setNotice(`${labels[kind]} added. Its properties are open in the Inspector.`);
 },[setNodes]);

 const addPreset=useCallback((preset:TopologyPreset)=>{
  const offsetY=nodes.length?Math.max(...nodes.map(node=>node.position.y))+360:0;
  const built=buildPreset(preset,projectId,0,offsetY);
  const combined=appendTopologyResources(model,built.resources,built.links);
  setTopology(combined);
  setNodes(current=>[...current,...toNodes({...topology,resources:built.resources,links:[]})]);
  setEdges(current=>[...current,...toEdges({...topology,resources:[],links:built.links})]);
  const addedNodeIds=built.resources.map(resource=>resource.id);
  setFocusNodeIds(addedNodeIds);setFitVersion(version=>version+1);
  setSelected(addedNodeIds[0]??null);setSelectedEdgeId(null);
  setActivePreset(preset.id);setNotice(`${preset.name} inserted below your existing diagram. The new resources are focused and the first resource is open in the Inspector.`);
 },[nodes,projectId,model,topology,setTopology,setNodes,setEdges]);

 const connect=useCallback((connection:Connection)=>{
  setEdges(current=>addEdge({...connection,id:`link-${crypto.randomUUID()}`,label:"TCP",data:{port:undefined},animated:true},current));
 },[setEdges]);

 const updateSelected=(patch:Partial<ResourceNodeData>)=>{
  setNodes(current=>current.map(node=>node.id===selected?{...node,data:{...node.data,...patch}}:node));
 };
 const deleteSelected=()=>{
  if(!selected)return;
  const next=deleteTopologyResource(model,selected);
  setTopology(next);
  setNodes(current=>current.filter(node=>node.id!==selected));
  setEdges(current=>current.filter(edge=>edge.source!==selected&&edge.target!==selected));
  setSelected(null);setFocusNodeIds([]);
  setNotice("Resource deleted. All connections attached to it were removed.");
 };
 const duplicateSelected=()=>{
  if(!selectedNode)return;
  try{
   const next=duplicateTopologyResource(model,selectedNode.id,`${selectedNode.id.split("-").slice(0,2).join("-")}-copy-${crypto.randomUUID().slice(0,8)}`);
   const copy=next.resources[next.resources.length-1];
   setNodes(current=>[...current,{...selectedNode,id:copy.id,position:{x:copy.x,y:copy.y},selected:true,data:{...selectedNode.data,label:copy.name,metadata:copy.metadata}}]);
   setSelected(copy.id);setSelectedEdgeId(null);setFocusNodeIds([copy.id]);setFitVersion(version=>version+1);
   setNotice("Resource duplicated. The copy is independent; its connections have not been copied.");
  }catch(error){setNotice(error instanceof Error?error.message:"Could not duplicate resource.");}
 };
 const duplicateSelectedConnection=()=>{
  if(!selectedEdge)return;
  try{
   const next=duplicateTopologyLink(model,selectedEdge.id,`link-${crypto.randomUUID()}`);
   const copy=next.links[next.links.length-1];
   setEdges(current=>[...current,{...selectedEdge,id:copy.id,selected:true}]);
   setSelectedEdgeId(copy.id);setNotice("Connection duplicated with the same endpoints, protocol and port.");
  }catch(error){setNotice(error instanceof Error?error.message:"Could not duplicate connection.");}
 };

 const importTopology=async(file?:File)=>{
  if(!file)return;
  try{
   if(file.size>5*1024*1024)throw new Error("Topology file exceeds the 5 MB import limit.");
   const parsed:unknown=JSON.parse(await file.text());
   const checked=TopologySchema.safeParse(parsed);
   if(!checked.success){setNotice("Import rejected: "+checked.error.issues.slice(0,3).map(issue=>issue.message).join("; "));return;}
   const linkIds=new Set(checked.data.links.map(link=>link.id));
   const resourceIds=new Set(checked.data.resources.map(resource=>resource.id));
   const duplicateResources=resourceIds.size!==checked.data.resources.length;
   const duplicateLinks=linkIds.size!==checked.data.links.length;
   if(duplicateResources||duplicateLinks){setNotice("Import rejected: duplicate resource or connection identifiers were found.");return;}
   setTopology(checked.data);setNodes(toNodes(checked.data));setEdges(toEdges(checked.data));
   const importedNodeIds=checked.data.resources.map(resource=>resource.id);
   setFocusNodeIds(importedNodeIds);setFitVersion(version=>version+1);
   setSelected(importedNodeIds[0]??null);setSelectedEdgeId(null);
   setNotice(`Imported ${checked.data.resources.length} resources and ${checked.data.links.length} connections.`);
  }catch(error){setNotice(error instanceof Error?error.message:"Import rejected: choose a valid InfraSim topology JSON file.");}
  finally{if(importInput.current)importInput.current.value="";}
 };

 return <div className="page topology-editor-page">
  <PageHeader eyebrow="Engineering / visual designer" title="Topology Editor" description={`Build and validate a visual cloud architecture for ${activeProject?.name??"your active project"}.`} action={<div className="topology-header-actions">
   <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={event=>importTopology(event.target.files?.[0])}/>
   <button className="btn" onClick={()=>importInput.current?.click()} disabled={!hydrated}><Upload size={14}/>Import</button>
   <button className="btn" onClick={()=>downloadJson(model,"infrasim-topology.json")} disabled={!hydrated}><Download size={14}/>Export</button>
   <button className="btn" onClick={()=>{if(!window.confirm("Create a new blank architecture? Export the current topology first if you need a backup."))return;const fresh=createStarterTopology(projectId);setTopology({...fresh,name:"New architecture",description:""});setNodes([]);setEdges([]);setSelected(null);setSelectedEdgeId(null);setFocusNodeIds([]);setActivePreset(null);setNotice("New blank architecture created. The previous project topology was replaced.");}} disabled={!hydrated}>New architecture</button>
   <button className="btn" onClick={()=>{if(!nodes.length&&!edges.length)return;if(!window.confirm("Remove every resource and connection from this architecture?"))return;setNodes([]);setEdges([]);setSelected(null);setSelectedEdgeId(null);setFocusNodeIds([]);setNotice("Canvas cleared. The empty architecture is saved automatically.");}} disabled={!hydrated||(!nodes.length&&!edges.length)}>Clear canvas</button>
   <Link className="btn" href="/terraform/generate"><FileCode2 size={14}/>Generate Terraform</Link>
   <button className="btn btn-primary" onClick={()=>setNotice(errors.length?`Validation found ${errors.length} errors and ${warnings.length} warnings. Review the checks.`:"Validation complete: no blocking architecture errors detected.")} disabled={!hydrated}><CheckCircle2 size={14}/>Validate</button>
  </div>}/>
  <TopologySettings name={topology.name} description={topology.description} onSave={(name,description)=>{setTopology(current=>updateTopologyDetails(current,{name,description}));setNotice("Architecture details saved.");}}/>
  <div className="topology-status-strip"><div><span className="topology-live-dot"/><strong>{activeProject?.name??"Active project"}</strong><span>Local design workspace</span></div><div className="topology-status-counts"><span><b>{nodes.length}</b> resources</span><span><b>{edges.length}</b> connections</span><span className={errors.length?"topology-error-text":""}><b>{errors.length}</b> errors</span><span className={warnings.length?"topology-warning-text":""}><b>{warnings.length}</b> warnings</span></div></div>
  {notice&&<div className="topology-notice" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="Dismiss notice">×</button></div>}
  {!hydrated&&<div className="card" role="status">Loading project topology…</div>}
  <div className="topology-workspace">
   <TopologyCanvas nodes={nodes} edges={edges} invalidLinkIds={invalidLinkIds} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={connect} onSelectNode={id=>{setSelected(id);setSelectedEdgeId(null);}} onSelectEdge={setSelectedEdgeId} topologyName={topology.name} fitVersion={fitVersion} focusNodeIds={focusNodeIds}/>
   <aside className="topology-inspector">
    <ResourcePalette onAdd={addResource} disabled={!hydrated}/>
    {selectedEdge ? (
     <ConnectionInspector
      edge={selectedEdge}
      resources={nodes.map(node=>({id:node.id,name:node.data.label}))}
      onEndpointsChange={(source,target)=>{if(source===target){setNotice("A connection cannot point to the same resource at both ends.");return;}setEdges(current=>current.map(edge=>edge.id===selectedEdge.id?{...edge,source,target}:edge));}}
      onProtocolChange={value=>setEdges(current=>current.map(edge=>edge.id===selectedEdge.id?{...edge,label:value}:edge))}
      onPortChange={value=>{
       const port=value.trim()===""?undefined:Number(value);
       if(port===undefined||(Number.isInteger(port)&&port>=0&&port<=65535)){
        setEdges(current=>current.map(edge=>edge.id===selectedEdge.id?{...edge,data:{...edge.data,port}}:edge));
       }else setNotice("Port must be a whole number between 0 and 65535.");
      }}
      onDuplicate={duplicateSelectedConnection}
      onDelete={()=>{setEdges(current=>current.filter(edge=>edge.id!==selectedEdge.id));setSelectedEdgeId(null);setNotice("Connection deleted.");}}
     />
    ) : (
     <TopologyInspector
      node={selectedNode}
      onRename={value=>{if(value.trim())updateSelected({label:value});else setNotice("Resource name cannot be empty.");}}
      onKindChange={value=>updateSelected({kind:value})}
      onRegionChange={value=>{if(value.trim())updateSelected({region:value});else setNotice("Region cannot be empty.");}}
      onStatusChange={value=>updateSelected({status:value})}
      onCidrChange={value=>updateSelected({cidr:value||undefined})}
      onMetadataChange={value=>{try{const metadata=JSON.parse(value) as unknown;if(!metadata||Array.isArray(metadata)||typeof metadata!=="object"||Object.values(metadata).some(item=>typeof item!=="string"))throw new Error("Metadata must be a JSON object containing string values.");updateSelected({metadata:metadata as Record<string,string>});setNotice("Resource metadata saved.");}catch(error){setNotice(error instanceof Error?error.message:"Invalid metadata JSON.");}}}
      onDuplicate={duplicateSelected}
      onDelete={deleteSelected}
     />
    )}
    <ArchitectureChecks issues={issues}/>
   </aside>
  </div>
  <TopologyPresetGallery activePreset={activePreset} onAdd={addPreset} disabled={!hydrated}/>
 </div>;
}
