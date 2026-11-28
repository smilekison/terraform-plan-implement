import { TopologySchema } from "@core/schemas/topology.schema";
import type { WorkspaceSnapshot } from "./types";
import type { Project } from "@/features/projects/types";
export type WorkspaceImportResult={success:true;data:WorkspaceSnapshot}|{success:false;errors:string[]};
export function validateWorkspaceImport(value:unknown):WorkspaceImportResult {
 if(!value||typeof value!=="object")return {success:false,errors:["Workspace file must contain a JSON object."]};
 const raw=value as Record<string,unknown>;const errors:string[]=[];
 if(raw.schemaVersion!==1)errors.push("Unsupported workspace schema version.");
 if(!Array.isArray(raw.projects)||!raw.projects.every(item=>!!item&&typeof item.id==="string"&&typeof item.name==="string"))errors.push("Projects section is missing or invalid.");
 if(!Array.isArray(raw.environments)||!raw.environments.every(item=>!!item&&typeof item.id==="string"&&typeof item.name==="string"&&typeof item.region==="string"))errors.push("Environments section is missing or invalid.");
 if(!Array.isArray(raw.contexts)||!raw.contexts.every(item=>!!item&&typeof item.projectId==="string"&&typeof item.environmentId==="string"&&typeof item.topologyId==="string"))errors.push("Project contexts section is missing or invalid.");
 if(!Array.isArray(raw.topologies)||!raw.topologies.every(item=>TopologySchema.safeParse(item).success))errors.push("One or more topology models are invalid.");
 if(!Array.isArray(raw.simulations)||!raw.simulations.every(item=>!!item&&typeof item.id==="string"&&typeof item.topologyId==="string"&&!!item.summary))errors.push("Simulation history section is invalid.");
 if(errors.length)return {success:false,errors};
 return {success:true,data:{exportedAt:typeof raw.exportedAt==="string"?raw.exportedAt:new Date(0).toISOString(),schemaVersion:1,projects:raw.projects as Project[],environments:raw.environments as WorkspaceSnapshot["environments"],contexts:raw.contexts as WorkspaceSnapshot["contexts"],topologies:raw.topologies as WorkspaceSnapshot["topologies"],simulations:raw.simulations as WorkspaceSnapshot["simulations"]}};
}
