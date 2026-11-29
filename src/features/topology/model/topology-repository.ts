import {demoTopology} from "@core/fixtures/demo-topology";
import {TopologySchema} from "@core/schemas/topology.schema";
import type {Topology} from "@core/domain";
import {PROJECT_TOPOLOGIES_KEY,TOPOLOGY_STORAGE_KEY} from "./constants";
export {PROJECT_TOPOLOGIES_KEY,TOPOLOGY_STORAGE_KEY} from "./constants";
type TopologyMap=Record<string,Topology>;
const validMap=(value:unknown):value is TopologyMap=>!!value&&typeof value==="object"&&!Array.isArray(value)&&Object.values(value).every(item=>TopologySchema.safeParse(item).success);
export function createStarterTopology(projectId:string):Topology{return {...demoTopology,id:`topology-${projectId}`,name:"Starter infrastructure",description:"A new local infrastructure model. Add resources and connections to begin designing.",resources:[],links:[],updatedAt:new Date().toISOString()};}
export function readProjectTopologyMap(storage:Storage):TopologyMap{try{const raw=storage.getItem(PROJECT_TOPOLOGIES_KEY);if(raw){const parsed:unknown=JSON.parse(raw);if(validMap(parsed))return parsed;}}catch{/* Corrupt and unavailable storage is treated as empty. */}return {};}
export function migrateLegacyTopology(storage:Storage,projectId:string):TopologyMap{
 const existing=readProjectTopologyMap(storage);if(Object.keys(existing).length)return existing;
 let legacy:Topology=demoTopology;
 try{const raw=storage.getItem(TOPOLOGY_STORAGE_KEY);if(raw){const validated=TopologySchema.safeParse(JSON.parse(raw));if(validated.success)legacy=validated.data;}}catch{/* Use the built-in demo model when old storage cannot be read. */}
 const map:TopologyMap={[projectId]:{...legacy}};try{storage.setItem(PROJECT_TOPOLOGIES_KEY,JSON.stringify(map));}catch{/* Memory-only fallback remains usable. */}return map;
}
export function readProjectTopology(storage:Storage,projectId:string):Topology{return readProjectTopologyMap(storage)[projectId]??createStarterTopology(projectId);}
export function writeProjectTopology(storage:Storage,projectId:string,topology:Topology):boolean{const current=readProjectTopologyMap(storage);current[projectId]=topology;try{storage.setItem(PROJECT_TOPOLOGIES_KEY,JSON.stringify(current));return true;}catch{return false;}}
export function ensureProjectTopology(storage:Storage,projectId:string):{topology:Topology;persisted:boolean}{
 const map=migrateLegacyTopology(storage,projectId);const existing=map[projectId];if(existing)return {topology:existing,persisted:true};
 const starter=createStarterTopology(projectId);return {topology:starter,persisted:writeProjectTopology(storage,projectId,starter)};
}
