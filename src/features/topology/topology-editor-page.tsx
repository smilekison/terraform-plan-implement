"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow, Background, Controls, MiniMap, addEdge, useEdgesState, useNodesState,
  type Connection, type Edge, type Node
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Database, Globe, Network, Plus, Router, Server, Shield, Workflow } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { downloadJson } from "@/lib/files/download-json";
import { demoTopology } from "@core/fixtures/demo-topology";
import { useTopologyModel } from "@/features/topology/model/use-topology-model";
import { validateTopology } from "@core/topology/validate";
import { TopologySchema } from "@core/schemas/topology.schema";
import type { InfrastructureResource, ResourceKind, Topology } from "@core/domain";

type ResourceNodeData = { label: string; kind: ResourceKind; status: string; region: string; cidr?: string };
const palette: {kind:ResourceKind;label:string;icon:typeof Network}[] = [
  {kind:"internet",label:"Internet",icon:Globe},{kind:"gateway",label:"Gateway",icon:Router},
  {kind:"load-balancer",label:"Load balancer",icon:Workflow},{kind:"compute",label:"Compute",icon:Server},
  {kind:"database",label:"Database",icon:Database},{kind:"firewall",label:"Firewall",icon:Shield},
  {kind:"subnet",label:"Subnet",icon:Network}
];
const initialNodes:Node<ResourceNodeData>[] = demoTopology.resources.map(r=>({
  id:r.id, position:{x:r.x*1.05,y:r.y*0.85}, data:{label:r.name,kind:r.kind,status:r.status,region:r.region},
  style:{background:"#142234",border:"1px solid #38506a",borderRadius:10,color:"#e9eef7",padding:12,minWidth:145,fontSize:12}
}));
const initialEdges:Edge[] = demoTopology.links.map(l=>({id:l.id,source:l.source,target:l.target,label:l.protocol,animated:true,style:{stroke:"#80e0c1",strokeWidth:1.6},labelStyle:{fill:"#aab8ca",fontSize:10}}));

export function TopologyEditorPage(){
 const [topology,setTopology,topologyHydrated]=useTopologyModel();
 const [nodes,setNodes,onNodesChange]=useNodesState(initialNodes);
 const [edges,setEdges,onEdgesChange]=useEdgesState(initialEdges);
 const [selected,setSelected]=useState<string|null>(null);
 const [notice,setNotice]=useState("");
 const importInput=useRef<HTMLInputElement>(null);
 const [editorReady,setEditorReady]=useState(false);
 const hydratedTopologyRef=useRef<string | null>(null);
 useEffect(()=>{
  if(!topologyHydrated)return;
  const initialTopology = topology;
  const hydrationKey = initialTopology.id + ":" + initialTopology.updatedAt;
  if (hydratedTopologyRef.current === hydrationKey) return;
  hydratedTopologyRef.current = hydrationKey;
  setNodes(initialTopology.resources.map(resource=>({
   id:resource.id,position:{x:resource.x,y:resource.y},
   data:{label:resource.name,kind:resource.kind,status:resource.status,region:resource.region,cidr:resource.cidr},
   style:{background:"#142234",border:"1px solid #38506a",borderRadius:10,color:"#e9eef7",padding:12,minWidth:145,fontSize:12}
  })));
  setEdges(initialTopology.links.map(link=>({id:link.id,source:link.source,target:link.target,label:link.protocol,animated:true,style:{stroke:"#80e0c1",strokeWidth:1.6},labelStyle:{fill:"#aab8ca",fontSize:10}})));
  setEditorReady(true);
 // Hydrate once from validated local storage; subsequent model writes originate from the editor graph.
  },[topologyHydrated,topology,setNodes,setEdges]);
 useEffect(()=>{
  if(!editorReady)return;
  setTopology(current=>({...current,
   resources:nodes.map(node=>{
    const previous=current.resources.find(resource=>resource.id===node.id);
    return {...(previous??{}),id:node.id,name:node.data.label,kind:node.data.kind,region:node.data.region,status:node.data.status as InfrastructureResource["status"],cidr:node.data.cidr,x:node.position.x,y:node.position.y};
   }),
   links:edges.map(edge=>({id:edge.id,source:edge.source,target:edge.target,protocol:typeof edge.label==="string"?edge.label:"TCP"})),
   updatedAt:new Date().toISOString()
  }));
 },[nodes,edges,editorReady,setTopology]);
 const handleImport=async(file?:File)=>{
  if(!file)return;
  try{
   const parsed:unknown=JSON.parse(await file.text());
   const validated=TopologySchema.safeParse(parsed);
   if(!validated.success){setNotice("Import rejected: "+validated.error.issues.slice(0,2).map(issue=>issue.message).join("; "));return;}
   const imported=validated.data;
   setTopology(imported);
   setNodes(imported.resources.map(resource=>({id:resource.id,position:{x:resource.x,y:resource.y},data:{label:resource.name,kind:resource.kind,status:resource.status,region:resource.region,cidr:resource.cidr},style:{background:"#142234",border:"1px solid #38506a",borderRadius:10,color:"#e9eef7",padding:12,minWidth:145,fontSize:12}})));
   setEdges(imported.links.map(link=>({id:link.id,source:link.source,target:link.target,label:link.protocol,animated:true,style:{stroke:"#80e0c1",strokeWidth:1.6},labelStyle:{fill:"#aab8ca",fontSize:10}})));
   setSelected(null);
   setNotice("Imported "+imported.resources.length+" resources and "+imported.links.length+" connections.");
  }catch{setNotice("Import rejected: choose a valid InfraSim topology JSON file.");}
  finally{if(importInput.current)importInput.current.value="";}
 };
 const onConnect=useCallback((connection:Connection)=>setEdges(current=>addEdge({...connection,animated:true,style:{stroke:"#80e0c1",strokeWidth:1.6}},current)),[setEdges]);
 const model=useMemo<Topology>(()=>({...topology,resources:nodes.map(n=>({
   ...(topology.resources.find(resource=>resource.id===n.id)??{}),id:n.id,name:n.data.label,kind:n.data.kind,region:n.data.region,status:n.data.status as InfrastructureResource["status"],cidr:n.data.cidr,x:n.position.x,y:n.position.y
 })),links:edges.map(e=>({id:e.id,source:e.source,target:e.target,protocol:typeof e.label==="string"?e.label:"TCP"}))}),[topology,nodes,edges]);
 const issues=useMemo(()=>validateTopology(model),[model]);
 const addResource=(kind:ResourceKind)=>{
  const id=kind+"-"+(typeof crypto!=="undefined"&&"randomUUID" in crypto?crypto.randomUUID():Date.now().toString(36));
  const item=palette.find(p=>p.kind===kind)!;
  setNodes(current=>[...current,{id,position:{x:180+(current.length%4)*55,y:90+(current.length%3)*90},data:{label:item.label+" "+(current.length+1),kind,status:"healthy",region:"eu-west-1"},style:{background:"#142234",border:"1px solid #38506a",borderRadius:10,color:"#e9eef7",padding:12,minWidth:145,fontSize:12}}]);
  setNotice(item.label+" added to the canvas. Connect it to another resource to extend the model.");
 };
 const selectedNode=nodes.find(n=>n.id===selected);
 return <div className="page">
  <PageHeader eyebrow="Engineering / visual designer" title="Topology Editor" description="Build an infrastructure graph by adding resources and connecting their network paths." action={<div style={{display:"flex",gap:8}}><input ref={importInput} type="file" accept=".json,application/json" hidden onChange={event=>handleImport(event.target.files?.[0])}/><button className="btn" onClick={()=>importInput.current?.click()}>Import JSON</button><button className="btn" onClick={()=>downloadJson(model,"infrasim-topology.json")}>Export JSON</button><button className="btn btn-primary" onClick={()=>setNotice("Model validated: "+issues.filter(i=>i.severity==="error").length+" errors and "+issues.filter(i=>i.severity==="warning").length+" warnings.")}>Validate model</button></div>}/>
  {notice&&<div className="card" style={{marginBottom:12,color:"#9af0d4",fontSize:11}}>{notice}</div>}
  <div className="two-col" style={{gridTemplateColumns:"minmax(0,1fr) 270px"}}>
   <section className="card" style={{padding:8}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 8px 13px"}}><div><div className="card-title">Production VPC model</div><div className="card-sub">Drag nodes · connect handles · select a resource</div></div><span className="tag">Editable graph</span></div>
    <div style={{height:590,borderRadius:9,overflow:"hidden",border:"1px solid #253447"}}>
     <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} onNodeClick={(_,node)=>setSelected(node.id)} fitView minZoom={0.25} maxZoom={1.8}>
      <Background color="#26374a" gap={22}/><MiniMap nodeColor="#80e0c1" maskColor="#080b1288"/><Controls/>
     </ReactFlow>
    </div>
   </section>
   <aside className="card">
    <div className="card-title">Resource palette</div><div className="card-sub">Add infrastructure building blocks</div>
    <div className="mini-list" style={{marginTop:16}}>{palette.map(item=>{const Icon=item.icon;return <button key={item.kind} onClick={()=>addResource(item.kind)} className="btn" style={{width:"100%",justifyContent:"flex-start"}}><Icon size={14}/>{item.label}<Plus size={13} style={{marginLeft:"auto"}}/></button>})}</div>
    <div style={{borderTop:"1px solid #263345",marginTop:19,paddingTop:16}}><div className="card-title">Selection</div>{selectedNode?<><div className="mini-main" style={{marginTop:10}}>{selectedNode.data.label}</div><div className="mini-meta">{selectedNode.data.kind} · {selectedNode.id}</div>
      <label className="field-label" style={{display:"block",marginTop:12}}>Resource name</label><input className="field" value={selectedNode.data.label} onChange={event=>setNodes(current=>current.map(node=>node.id===selectedNode.id?{...node,data:{...node.data,label:event.target.value}}:node))}/>
      <label className="field-label" style={{display:"block",marginTop:10}}>Region</label><input className="field" value={selectedNode.data.region} onChange={event=>setNodes(current=>current.map(node=>node.id===selectedNode.id?{...node,data:{...node.data,region:event.target.value}}:node))}/>
      <label className="field-label" style={{display:"block",marginTop:10}}>Health status</label><select className="field" value={selectedNode.data.status} onChange={event=>setNodes(current=>current.map(node=>node.id===selectedNode.id?{...node,data:{...node.data,status:event.target.value}}:node))}><option value="healthy">Healthy</option><option value="warning">Warning</option><option value="failed">Failed</option><option value="unknown">Unknown</option></select>
      <label className="field-label" style={{display:"block",marginTop:10}}>CIDR block</label><input className="field" placeholder="10.0.1.0/24" value={selectedNode.data.cidr??""} onChange={event=>setNodes(current=>current.map(node=>node.id===selectedNode.id?{...node,data:{...node.data,cidr:event.target.value||undefined}}:node))}/>
      <button className="btn" style={{marginTop:12}} onClick={()=>{setNodes(current=>current.filter(n=>n.id!==selectedNode.id));setEdges(current=>current.filter(e=>e.source!==selectedNode.id&&e.target!==selectedNode.id));setSelected(null)}}>Remove resource</button></>:<div className="card-sub" style={{marginTop:8}}>Select a node to inspect it.</div>}</div>
    <div style={{borderTop:"1px solid #263345",marginTop:19,paddingTop:16}}><div className="section-row"><div className="card-title">Model checks</div><span className={issues.some(i=>i.severity==="error")?"status warn":"status"}>{issues.length} findings</span></div>{issues.length===0?<div className="card-sub">No structural issues detected.</div>:issues.slice(0,5).map((issue,i)=><div className="mini-row" key={issue.code+i}><div className="mini-main">{issue.code.replaceAll("_"," ")}</div><span className={issue.severity==="error"?"status warn":"tag"}>{issue.severity}</span></div>)}</div>
   </aside>
  </div>
 </div>;
}
