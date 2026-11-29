"use client";
import { memo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { Database, Globe, Network, Router, Server, Shield, Workflow, Layers3, HardDrive } from "lucide-react";
import type { ResourceKind } from "@core/domain";
export type ResourceNodeData={label:string;kind:ResourceKind;status:string;region:string;cidr?:string;metadata?:Record<string,string>};
const icons={internet:Globe,vpc:Network,subnet:Layers3,gateway:Router,"load-balancer":Workflow,compute:Server,database:Database,cache:HardDrive,firewall:Shield};
const labels:Record<ResourceKind,string>={internet:"Internet",vpc:"Virtual private cloud",subnet:"Subnet",gateway:"Gateway","load-balancer":"Load balancer",compute:"Compute",database:"Database",cache:"Cache",firewall:"Firewall"};
export const ResourceNode=memo(function ResourceNode({data,selected}:NodeProps<Node<ResourceNodeData>>){
 const Icon=icons[data.kind];
 return <div className={`topology-resource-node ${selected?"is-selected":""} status-${data.status}`}>
 {([["target",Position.Left],["source",Position.Left],["target",Position.Right],["source",Position.Right],["target",Position.Top],["source",Position.Top],["target",Position.Bottom],["source",Position.Bottom]] as const).map(([type,position],i)=><Handle key={i} id={`${type}-${position}`} type={type} position={position} className={`topology-handle topology-handle-${type}-${position}`}/>)}
 <div className="topology-node-heading"><span className="topology-node-icon"><Icon size={15}/></span><span className="topology-node-kind">{labels[data.kind]}</span><span className={`topology-node-health health-${data.status}`}/></div>
 <strong className="topology-node-name">{data.label}</strong><div className="topology-node-meta">{data.region}{data.cidr?` · ${data.cidr}`:""}</div>
 </div>;
});
