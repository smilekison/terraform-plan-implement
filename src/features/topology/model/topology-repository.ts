import {demoTopology} from "@core/fixtures/demo-topology";
import {TopologySchema} from "@core/schemas/topology.schema";
import type {Topology} from "@core/domain";
import {TOPOLOGY_STORAGE_KEY} from "./use-topology-model";
export const PROJECT_TOPOLOGIES_KEY="infrasim-project-topologies-v2";
type TopologyMap=Record<string,Topology>;
const validMap=(value:unknown):value is TopologyMap=>!!value&&typeof value==="object"&&!Array.isArray(value)&&Object.values(value).every(item=>TopologySchema.safeParse(item).success);
export function createStarterTopology(projectId:string):Topology{
 return {...demoTopology,id:`topology-${projectId}`,name:"Starter infrastructure",description:"A new local infrastructure model. Add resources and connections to begin designing.",resources:[],links:[],updatedAt:new Date().toISOString()};
}
export function readProjectTopologyMap(storage:Storage):TopologyMap{
 try{const raw=storage.getItem(PROJECT_TOPOLOGIES_KEY);if(raw){const parsed:unknown=JSON.parse(raw);if(validMap(parsed))return parsed;}}
 catch{/* Invalid or blocked browser storage is treated as empty and is never trusted. */}
 return {};
}
export function migrateLegacyTopology(storage:Storage,projectId:string):TopologyMap{
 const existing=readProjectTopologyMap(storage);if(Object.keys(existing).length)return existing;
 let legacy:Topology=demoTopology;
 try{const raw=storage.getItem(TOPOLOGY_STORAGE_KEY);if(raw){const parsed:unknown=JSON.parse(raw);const validated=TopologySchema.safeParse(parsed);if(validated.success)legacy=validated.data;}}catch{/* Use the built-in starter when old storage is absent or malformed. */}
 const migrated={...legacy};const map={ [projectId]:migrated };
 try{storage.setItem(PROJECT_TOPOLOGIES_KEY,JSON.stringify(map));}catch{/* Hook will retain this model in memory if storage is read-only. */}
 return map;
}
export function readProjectTopology(storage:Storage,projectId:string):Topology{
 const map=readProjectTopologyMap(storage);
 return map[projectId]??createStarterTopology(projectId);
}
export function writeProjectTopology(storage:Storage,projectId:string,topology:Topology):boolean{
 const current=readProjectTopologyMap(storage);current[projectId]=topology;
 try{storage.setItem(PROJECT_TOPOLOGIES_KEY,JSON.stringify(current));return true;}catch{return false;}
}
