import type { Topology } from "../domain";
import { parseIPv4Cidr } from "../network/cidr";

export interface TopologyIssue { severity:"error"|"warning"; code:string; message:string; resourceId?:string; }

const allowedTargets:Record<string,readonly string[]>={internet:["gateway","firewall","load-balancer"],gateway:["vpc","subnet","firewall","load-balancer"],vpc:["subnet","gateway","firewall"],subnet:["gateway","firewall","load-balancer","compute"],firewall:["subnet","load-balancer","compute"],"load-balancer":["compute"],compute:["database","cache"],database:[],cache:[]};
export function isTopologyConnectionCompatible(sourceKind:string,targetKind:string):boolean{return (allowedTargets[sourceKind]??[]).includes(targetKind);}

export function validateTopology(topology:Topology):TopologyIssue[] {
 const issues:TopologyIssue[]=[];const ids=new Set<string>();const linkIds=new Set<string>();
 for(const resource of topology.resources){
  if(ids.has(resource.id))issues.push({severity:"error",code:"DUPLICATE_RESOURCE_ID",message:`Duplicate resource id: ${resource.id}`,resourceId:resource.id});
  ids.add(resource.id);
  if(resource.kind==="subnet"&&!resource.cidr)issues.push({severity:"warning",code:"SUBNET_CIDR_MISSING",message:`${resource.name} has no CIDR range`,resourceId:resource.id});
  if(resource.cidr&&!parseIPv4Cidr(resource.cidr))issues.push({severity:"error",code:"INVALID_CIDR",message:`${resource.name} has an invalid IPv4 CIDR range: ${resource.cidr}`,resourceId:resource.id});
 }
 const subnetRanges=topology.resources
  .filter(resource=>resource.kind==="subnet"&&resource.cidr)
  .map(resource=>({resource,range:parseIPv4Cidr(resource.cidr!)}))
  .filter((entry):entry is {resource:typeof topology.resources[number];range:NonNullable<ReturnType<typeof parseIPv4Cidr>>}=>entry.range!==null)
  .sort((left,right)=>left.range.network-right.range.network);
 let widestPrevious:{resource:typeof topology.resources[number];broadcast:number}|undefined;
 for(const entry of subnetRanges){
  if(widestPrevious&&entry.range.network<=widestPrevious.broadcast){
   issues.push({severity:"error",code:"OVERLAPPING_SUBNET_CIDR",message:`Subnet ${entry.resource.name} overlaps the CIDR range assigned to ${widestPrevious.resource.name}`,resourceId:entry.resource.id});
  }
  if(!widestPrevious||entry.range.broadcast>widestPrevious.broadcast)widestPrevious={resource:entry.resource,broadcast:entry.range.broadcast};
 }
 for(const link of topology.links){
  if(linkIds.has(link.id))issues.push({severity:"error",code:"DUPLICATE_LINK_ID",message:`Duplicate connection id: ${link.id}`});
  linkIds.add(link.id);
  if(!ids.has(link.source)||!ids.has(link.target))issues.push({severity:"error",code:"BROKEN_LINK",message:`Connection ${link.id} references a missing resource`});
  if(link.source===link.target)issues.push({severity:"error",code:"SELF_LINK",message:"A resource cannot connect to itself"});
  const source=topology.resources.find(resource=>resource.id===link.source);const target=topology.resources.find(resource=>resource.id===link.target);
  if(source&&target&&!isTopologyConnectionCompatible(source.kind,target.kind))issues.push({severity:"error",code:"INVALID_CONNECTION",message:`${source.name} (${source.kind}) should not connect directly to ${target.name} (${target.kind}). Check the network path and security boundaries.`,resourceId:link.id});
 }
 if(!topology.resources.some(r=>r.kind==="internet"))issues.push({severity:"warning",code:"NO_INGRESS",message:"No internet ingress resource is defined"});
 if(!topology.resources.some(r=>r.kind==="firewall"))issues.push({severity:"warning",code:"NO_FIREWALL",message:"No firewall or security boundary is modelled"});
 return issues;
}
