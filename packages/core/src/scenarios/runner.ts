import type {Scenario,SimulationEvent,SimulationResult,Topology} from "../domain";
import {runSimulation} from "../simulation/run";

/** Executes a deterministic logical fault profile against a cloned topology. */
export function runScenario(topology:Topology,scenario:Scenario):SimulationResult {
 const clone:Topology={...topology,resources:topology.resources.map(resource=>({...resource,metadata:resource.metadata?{...resource.metadata}:undefined})),links:topology.links.map(link=>({...link}))};
 const events:SimulationEvent[]=[];
 if(scenario.id==="az-failure"){
  const zone=clone.resources.find(resource=>resource.zone)?.zone;
  if(zone){clone.resources=clone.resources.map(resource=>resource.zone===zone?{...resource,status:"failed" as const}:resource);events.push({id:"scenario-az-failure",timestamp:0,type:"error",title:"Availability zone failure injected",detail:"Resources in "+zone+" are marked unavailable for this simulation."});}
  else events.push({id:"scenario-az-no-zone",timestamp:0,type:"warning",title:"No availability zone metadata",detail:"The topology has no zone labels, so no resources could be failed."});
 } else if(scenario.id==="database-latency"){
  events.push({id:"scenario-db-latency",timestamp:0,type:"warning",title:"Database latency increased",detail:"Logical latency metrics are amplified to model a database slowdown."});
 } else if(scenario.id==="ingress-audit"){
  const publicResources=clone.resources.filter(resource=>resource.kind==="internet"||resource.kind==="load-balancer");
  events.push({id:"scenario-ingress",timestamp:0,type:publicResources.length?"warning":"success",title:"Public ingress inspection",detail:publicResources.length+" internet-facing model resources identified."});
 } else if(scenario.id==="nat-outage"){
  const nat=clone.resources.filter(resource=>resource.kind==="gateway"&&resource.name.toLowerCase().includes("nat"));
  events.push({id:"scenario-nat",timestamp:0,type:nat.length?"warning":"error",title:"NAT gateway outage scenario",detail:nat.length?"NAT gateway resources identified for outage testing.":"No NAT gateway is modelled; private subnet egress cannot be validated."});
 } else if (scenario.action === "increase-latency") {
  events.push({id:"scenario-custom-latency",timestamp:0,type:"warning",title:"Custom latency fault injected",detail:"Synthetic latency metrics will be increased for this scenario."});
 } else if (scenario.action === "fail-resource" || scenario.action === "degrade-resource") {
  const target = clone.resources.find(resource => resource.id === scenario.targetResourceId);
  if (!target) {
   events.push({id:"scenario-custom-target-missing",timestamp:0,type:"error",title:"Scenario target not found",detail:"Choose a resource that exists in the active topology before running this scenario."});
  } else {
   const nextStatus = scenario.action === "fail-resource" ? "failed" as const : "warning" as const;
   clone.resources = clone.resources.map(resource => resource.id === target.id ? {...resource,status:nextStatus} : resource);
   events.push({id:"scenario-custom-resource-fault",timestamp:0,type:nextStatus === "failed" ? "error" : "warning",title:scenario.action === "fail-resource" ? "Resource failure injected" : "Resource degradation injected",detail:target.name + " is marked " + nextStatus + " for this simulation.",resourceId:target.id});
  }
 } else {
  events.push({id:"scenario-generic",timestamp:0,type:"info",title:"Scenario profile applied",detail:scenario.description});
 }
 const result=runSimulation(clone);
 if(scenario.id==="database-latency" || scenario.action==="increase-latency"){const multiplier=scenario.id==="database-latency"?2:1.5;result.metrics=result.metrics.map(metric=>({...metric,latency:Math.round(metric.latency*multiplier)}));}
 result.events=[...events,...result.events.map(event=>({...event,timestamp:event.timestamp+events.length*100}))];
 result.durationMs+=events.length*100;
 return result;
}
