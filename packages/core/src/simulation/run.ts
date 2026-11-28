import type { SimulationEvent, SimulationMetric, SimulationResult, Topology } from "../domain";
import { validateTopology } from "../topology/validate";
export function runSimulation(topology:Topology):SimulationResult {
 const startedAt=new Date().toISOString();const issues=validateTopology(topology);const events:SimulationEvent[]=[];
 events.push({id:"evt-start",timestamp:0,type:"info",title:"Simulation initialized",detail:`Loaded ${topology.resources.length} resources and ${topology.links.length} connections.`});
 for(const resource of topology.resources){const incoming=topology.links.filter(l=>l.target===resource.id).length;const outgoing=topology.links.filter(l=>l.source===resource.id).length;
 events.push({id:`evt-${resource.id}`,timestamp:events.length*125,type:resource.status==="failed"?"error":"success",title:`${resource.name} inspected`,detail:`${incoming} inbound and ${outgoing} outbound connections discovered.`,resourceId:resource.id});}
 for(const issue of issues)events.push({id:`issue-${events.length}`,timestamp:events.length*125,type:issue.severity==="error"?"error":"warning",title:issue.code.replaceAll("_"," "),detail:issue.message,resourceId:issue.resourceId});
 const failedResources=topology.resources.filter(resource=>resource.status==="failed");const failed=issues.filter(i=>i.severity==="error").length+failedResources.length;const warnings=issues.filter(i=>i.severity==="warning").length;
 events.push({id:"evt-done",timestamp:events.length*125,type:failed?"error":"success",title:failed?"Validation completed with errors":"Validation completed",detail:`${topology.resources.length} resources evaluated; ${failedResources.length} unavailable resources, ${failed} total errors and ${warnings} warnings.`});
 const metrics:SimulationMetric[]=Array.from({length:12},(_,i)=>({time:`${String(i*5).padStart(2,"0")}:00`,requests:Math.round(90+Math.sin(i/2)*24+i*4),latency:Math.round(42+Math.cos(i/2)*8),cpu:Math.round(24+Math.sin(i/3)*13),memory:Math.round(48+Math.cos(i/4)*5)}));
 return {id:`sim-${Date.now()}`,topologyId:topology.id,status:failed?"failed":"completed",startedAt,durationMs:Math.max(120,events.length*7),events,metrics,summary:{checks:topology.resources.length+topology.links.length+issues.length,passed:topology.resources.length+topology.links.length+issues.length-failed-warnings,warnings,failed}};
}
