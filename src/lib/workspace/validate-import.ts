import {TopologySchema} from "@core/schemas/topology.schema";
import type {Scenario,Topology} from "@core/domain";
import type {Project} from "@/features/projects/types";
import type {WorkspaceSnapshot,WorkspacePreferences} from "./types";
export type WorkspaceImportResult={success:true;data:WorkspaceSnapshot}|{success:false;errors:string[]};
const isPreferences=(value:unknown):value is WorkspacePreferences=>!!value&&typeof value==="object"&&typeof (value as WorkspacePreferences).workspaceName==="string"&&(value as WorkspacePreferences).theme==="dark"&&["system","reduce","full"].includes((value as WorkspacePreferences).reducedMotion)&&(value as WorkspacePreferences).defaultSimulationMode==="logical";
const isScenario=(item:unknown):item is Scenario=>!!item&&typeof item==="object"&&typeof (item as Scenario).id==="string"&&typeof (item as Scenario).name==="string"&&typeof (item as Scenario).description==="string"&&["resilience","network","performance","security"].includes((item as Scenario).category)&&typeof (item as Scenario).durationSeconds==="number"&&typeof (item as Scenario).enabled==="boolean";
export function validateWorkspaceImport(value:unknown):WorkspaceImportResult{
 if(!value||typeof value!=="object"||Array.isArray(value))return {success:false,errors:["Workspace file must contain a JSON object."]};
 const raw=value as Record<string,unknown>;const errors:string[]=[];
 if(raw.schemaVersion!==1)errors.push("Unsupported workspace schema version.");
 if(!Array.isArray(raw.projects)||!raw.projects.every(item=>!!item&&typeof item==="object"&&typeof item.id==="string"&&typeof item.name==="string"&&["Development","Staging","Production"].includes(item.environment)))errors.push("Projects section is missing or invalid.");
 if(!Array.isArray(raw.environments)||!raw.environments.every(item=>!!item&&typeof item==="object"&&typeof item.id==="string"&&typeof item.name==="string"&&typeof item.region==="string"&&["production","staging","development","custom"].includes(item.kind)))errors.push("Environments section is missing or invalid.");
 if(!Array.isArray(raw.contexts)||!raw.contexts.every(item=>!!item&&typeof item==="object"&&typeof item.projectId==="string"&&typeof item.environmentId==="string"&&typeof item.topologyId==="string"))errors.push("Project contexts section is missing or invalid.");
 const projectIds=Array.isArray(raw.projects)?raw.projects.filter(item=>!!item&&typeof item==="object"&&typeof (item as {id?:unknown}).id==="string").map(item=>(item as {id:string}).id):[];
 const environmentIds=Array.isArray(raw.environments)?raw.environments.filter(item=>!!item&&typeof item==="object"&&typeof (item as {id?:unknown}).id==="string").map(item=>(item as {id:string}).id):[];
 const rawTopologyEntries=Array.isArray(raw.topologies)?raw.topologies.map((item,index)=>[projectIds[index]??projectIds[0]??"",item] as const):Object.entries(raw.topologies&&typeof raw.topologies==="object"?raw.topologies as Record<string,unknown>:{});
 const topologies:Record<string,Topology>={};
 if(!rawTopologyEntries.length)errors.push("Topology models are missing.");
 for(const [projectId,item] of rawTopologyEntries){const checked=TopologySchema.safeParse(item);if(!projectIds.includes(projectId)||!checked.success)errors.push("One or more project topology models are invalid.");else topologies[projectId]=checked.data;}
 if(!Array.isArray(raw.simulations)||!raw.simulations.every(item=>!!item&&typeof item==="object"&&typeof item.id==="string"&&typeof item.topologyId==="string"&&typeof item.startedAt==="string"&&!!item.summary&&typeof item.summary==="object"&&Array.isArray(item.events)&&Array.isArray(item.metrics)))errors.push("Simulation history section is invalid.");
 let scenarios:Record<string,Scenario[]>={};
 if(Array.isArray(raw.scenarios)&&raw.scenarios.every(isScenario)){scenarios=Object.fromEntries(projectIds.map(id=>[id,raw.scenarios as Scenario[]]));}
 else if(raw.scenarios&&typeof raw.scenarios==="object"&&!Array.isArray(raw.scenarios)){const candidate=raw.scenarios as Record<string,unknown>;if(Object.entries(candidate).every(([projectId,items])=>projectIds.includes(projectId)&&Array.isArray(items)&&items.every(isScenario)))scenarios=candidate as Record<string,Scenario[]>;else errors.push("Project scenario libraries are invalid.");}
 else errors.push("Scenario definitions are missing or invalid.");
 if(raw.activeProjectId!==undefined&&typeof raw.activeProjectId!=="string")errors.push("Active project selection is invalid.");
 if(typeof raw.activeProjectId==="string"&&raw.activeProjectId&&!projectIds.includes(raw.activeProjectId))errors.push("Active project selection does not exist in this workspace.");
 if(raw.activeEnvironmentId!==undefined&&typeof raw.activeEnvironmentId!=="string")errors.push("Active environment selection is invalid.");
 if(typeof raw.activeEnvironmentId==="string"&&raw.activeEnvironmentId&&!environmentIds.includes(raw.activeEnvironmentId))errors.push("Active environment selection does not exist in this workspace.");
 if(!isPreferences(raw.preferences))errors.push("Workspace preferences are missing or invalid.");
 if(errors.length)return {success:false,errors};
 return {success:true,data:{exportedAt:typeof raw.exportedAt==="string"?raw.exportedAt:new Date(0).toISOString(),schemaVersion:1,projects:raw.projects as Project[],environments:raw.environments as WorkspaceSnapshot["environments"],contexts:raw.contexts as WorkspaceSnapshot["contexts"],topologies,simulations:raw.simulations as WorkspaceSnapshot["simulations"],scenarios,preferences:raw.preferences as WorkspacePreferences,activeProjectId:typeof raw.activeProjectId==="string"?raw.activeProjectId:projectIds[0],activeEnvironmentId:typeof raw.activeEnvironmentId==="string"?raw.activeEnvironmentId:environmentIds[0]}};
}
