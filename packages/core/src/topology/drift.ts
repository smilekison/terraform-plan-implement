import type { InfrastructureLink, InfrastructureResource, Topology } from "../domain";

export type DriftChangeKind = "added" | "removed" | "changed";
export interface DriftFieldChange { field:string; before:unknown; after:unknown; }
export interface DriftChange<T> { kind:DriftChangeKind; id:string; name:string; before?:T; after?:T; fields?:DriftFieldChange[]; }
export interface TopologyDriftReport {
 baselineId:string;
 candidateId:string;
 generatedAt:string;
 resources:{added:number;removed:number;changed:number;unchanged:number};
 links:{added:number;removed:number;unchanged:number};
 changes:{resources:DriftChange<InfrastructureResource>[];links:DriftChange<InfrastructureLink>[]};
}
function stableValue(value:unknown):string {
 if(value===null||typeof value!=="object")return JSON.stringify(value);
 if(Array.isArray(value))return "["+value.map(stableValue).join(",")+"]";
 return "{"+Object.keys(value as Record<string,unknown>).sort().map(key=>JSON.stringify(key)+":"+stableValue((value as Record<string,unknown>)[key])).join(",")+"}";
}
function compareById<T extends {id:string;name?:string}>(before:T[],after:T[]):{changes:DriftChange<T>[];added:number;removed:number;changed:number;unchanged:number}{
 const oldMap=new Map(before.map(item=>[item.id,item]));
 const newMap=new Map(after.map(item=>[item.id,item]));
 const changes:DriftChange<T>[]=[];
 let added=0,removed=0,changed=0,unchanged=0;
 for(const item of after){
  const old=oldMap.get(item.id);
  if(!old){added++;changes.push({kind:"added",id:item.id,name:item.name??item.id,after:item});continue;}
  const fields:DriftFieldChange[]=[];
  const keys=new Set([...Object.keys(old),...Object.keys(item)]);
  for(const field of [...keys].sort()){
   const a=(old as Record<string,unknown>)[field],b=(item as Record<string,unknown>)[field];
   if(stableValue(a)!==stableValue(b))fields.push({field,before:a,after:b});
  }
  if(fields.length){changed++;changes.push({kind:"changed",id:item.id,name:item.name??old.name??item.id,before:old,after:item,fields});}
  else unchanged++;
 }
 for(const item of before)if(!newMap.has(item.id)){removed++;changes.push({kind:"removed",id:item.id,name:item.name??item.id,before:item});}
 return {changes,added,removed,changed,unchanged};
}
/** Compare two validated topology snapshots by stable resource and link IDs. */
export function compareTopologies(baseline:Topology,candidate:Topology):TopologyDriftReport{
 const resources=compareById(baseline.resources,candidate.resources);
 const links=compareById(baseline.links,candidate.links);
 return {
  baselineId:baseline.id,candidateId:candidate.id,generatedAt:new Date().toISOString(),
  resources:{added:resources.added,removed:resources.removed,changed:resources.changed,unchanged:resources.unchanged},
  links:{added:links.added,removed:links.removed,unchanged:links.unchanged},
  changes:{resources:resources.changes,links:links.changes}
 };
}
