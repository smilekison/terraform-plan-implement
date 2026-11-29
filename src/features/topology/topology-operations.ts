import type {InfrastructureLink,InfrastructureResource,Topology} from "@core/domain";

export type TopologyPatch=Partial<Pick<Topology,"name"|"description">>;

export function appendTopologyResources(current:Topology,resources:InfrastructureResource[],links:InfrastructureLink[]):Topology{
 const resourceIds=new Set(current.resources.map(resource=>resource.id));
 const linkIds=new Set(current.links.map(link=>link.id));
 for(const resource of resources){if(resourceIds.has(resource.id))throw new Error(`Resource ID already exists: ${resource.id}`);resourceIds.add(resource.id);}
 for(const link of links){if(linkIds.has(link.id))throw new Error(`Connection ID already exists: ${link.id}`);if(!resourceIds.has(link.source)||!resourceIds.has(link.target))throw new Error(`Connection ${link.id} references a resource outside the topology`);linkIds.add(link.id);}
 return {...current,resources:[...current.resources,...resources],links:[...current.links,...links],updatedAt:new Date().toISOString()};
}

export function duplicateTopologyResource(topology:Topology,resourceId:string,newId:string):Topology{
 const original=topology.resources.find(resource=>resource.id===resourceId);
 if(!original)throw new Error(`Resource not found: ${resourceId}`);
 if(topology.resources.some(resource=>resource.id===newId))throw new Error(`Resource ID already exists: ${newId}`);
 const copy:InfrastructureResource={...original,id:newId,name:`${original.name} copy`,x:original.x+60,y:original.y+60,metadata:original.metadata?{...original.metadata}:undefined};
 return {...topology,resources:[...topology.resources,copy],updatedAt:new Date().toISOString()};
}

export function deleteTopologyResource(topology:Topology,resourceId:string):Topology{
 if(!topology.resources.some(resource=>resource.id===resourceId))return topology;
 return {...topology,resources:topology.resources.filter(resource=>resource.id!==resourceId),links:topology.links.filter(link=>link.source!==resourceId&&link.target!==resourceId),updatedAt:new Date().toISOString()};
}

export function duplicateTopologyLink(topology:Topology,linkId:string,newId:string):Topology{
 const original=topology.links.find(link=>link.id===linkId);
 if(!original)throw new Error(`Connection not found: ${linkId}`);
 if(topology.links.some(link=>link.id===newId))throw new Error(`Connection ID already exists: ${newId}`);
 return {...topology,links:[...topology.links,{...original,id:newId}],updatedAt:new Date().toISOString()};
}

export function updateTopologyDetails(topology:Topology,patch:TopologyPatch):Topology{
 return {...topology,...patch,name:patch.name?.trim()||topology.name,description:patch.description?.trim()??topology.description,updatedAt:new Date().toISOString()};
}
