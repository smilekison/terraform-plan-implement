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
 } else {
  events.push({id:"scenario-generic",timestamp:0,type:"info",title:"Scenario profile applied",detail:scenario.description});
 }
 const result=runSimulation(clone);
 if(scenario.id==="database-latency")result.metrics=result.metrics.map(metric=>({...metric,latency:metric.latency*2}));
 result.events=[...events,...result.events.map(event=>({...event,timestamp:event.timestamp+events.length*100}))];
 result.durationMs+=events.length*100;
 return result;
}
