export type ResourceKind = "internet"|"vpc"|"subnet"|"gateway"|"load-balancer"|"compute"|"database"|"cache"|"firewall";
export type ResourceStatus = "healthy"|"warning"|"failed"|"unknown";
export interface InfrastructureResource { id:string; name:string; kind:ResourceKind; region:string; zone?:string; cidr?:string; status:ResourceStatus; x:number; y:number; metadata?:Record<string,string>; }
export interface InfrastructureLink { id:string; source:string; target:string; protocol:string; port?:number; }
export interface Topology { id:string; name:string; description:string; resources:InfrastructureResource[]; links:InfrastructureLink[]; updatedAt:string; }
export type ScenarioAction = "fail-resource"|"degrade-resource"|"increase-latency";
export interface Scenario { id:string; name:string; description:string; category:"resilience"|"network"|"performance"|"security"; durationSeconds:number; enabled:boolean; action?:ScenarioAction; targetResourceId?:string; }
export interface SimulationEvent { id:string; timestamp:number; type:"info"|"success"|"warning"|"error"; title:string; detail:string; resourceId?:string; }
export interface SimulationMetric { time:string; requests:number; latency:number; cpu:number; memory:number; }
export interface SimulationResult { id:string; topologyId:string; projectId?:string; environmentId?:string; scenarioId?:string; status:"completed"|"failed"|"running"; startedAt:string; durationMs:number; events:SimulationEvent[]; metrics:SimulationMetric[]; summary:{checks:number;passed:number;warnings:number;failed:number}; }
