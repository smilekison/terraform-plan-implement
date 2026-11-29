import type {Topology} from "@core/domain";
function canonical(value:unknown):unknown{
 if(Array.isArray(value))return value.map(canonical);
 if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value as Record<string,unknown>).sort(([left],[right])=>left.localeCompare(right)).map(([key,item])=>[key,canonical(item)]));
 return value;
}
export function topologyFingerprint(topology:Topology):string{
 const normalized={id:topology.id,name:topology.name,description:topology.description,resources:[...topology.resources].sort((a,b)=>a.id.localeCompare(b.id)),links:[...topology.links].sort((a,b)=>a.id.localeCompare(b.id))};
 return JSON.stringify(canonical(normalized));
}
