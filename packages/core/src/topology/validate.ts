import type { Topology } from "../domain";
import { parseIPv4Cidr } from "../network/cidr";

export interface TopologyIssue { severity:"error"|"warning"; code:string; message:string; resourceId?:string; }

export function validateTopology(topology:Topology):TopologyIssue[] {
 const issues:TopologyIssue[]=[];const ids=new Set<string>();
 for(const resource of topology.resources){
  if(ids.has(resource.id))issues.push({severity:"error",code:"DUPLICATE_RESOURCE_ID",message:`Duplicate resource id: ${resource.id}`,resourceId:resource.id});
  ids.add(resource.id);
  if(resource.kind==="subnet"&&!resource.cidr)issues.push({severity:"warning",code:"SUBNET_CIDR_MISSING",message:`${resource.name} has no CIDR range`,resourceId:resource.id});
  if(resource.cidr&&!parseIPv4Cidr(resource.cidr))issues.push({severity:"error",code:"INVALID_CIDR",message:`${resource.name} has an invalid IPv4 CIDR range: ${resource.cidr}`,resourceId:resource.id});
 }
 for(const link of topology.links){
  if(!ids.has(link.source)||!ids.has(link.target))issues.push({severity:"error",code:"BROKEN_LINK",message:`Connection ${link.id} references a missing resource`});
  if(link.source===link.target)issues.push({severity:"error",code:"SELF_LINK",message:"A resource cannot connect to itself"});
 }
 if(!topology.resources.some(r=>r.kind==="internet"))issues.push({severity:"warning",code:"NO_INGRESS",message:"No internet ingress resource is defined"});
 if(!topology.resources.some(r=>r.kind==="firewall"))issues.push({severity:"warning",code:"NO_FIREWALL",message:"No firewall or security boundary is modelled"});
 return issues;
}
