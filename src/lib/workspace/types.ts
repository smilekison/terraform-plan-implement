import type {Scenario,SimulationResult,Topology} from "@core/domain";
import type {Project} from "@/features/projects/types";
export type WorkspaceEnvironment={id:string;name:string;region:string;kind:"production"|"staging"|"development"|"custom";createdAt:string};
export type WorkspaceContext={projectId:string;environmentId:string;topologyId:string};
export type WorkspacePreferences={workspaceName:string;theme:"dark";reducedMotion:"system"|"reduce"|"full";defaultSimulationMode:"logical"};
export type WorkspaceSnapshot={exportedAt:string;schemaVersion:1;projects:Project[];environments:WorkspaceEnvironment[];contexts:WorkspaceContext[];topologies:Record<string,Topology>;simulations:SimulationResult[];scenarios:Record<string,Scenario[]>;preferences:WorkspacePreferences;activeProjectId?:string;activeEnvironmentId?:string};
