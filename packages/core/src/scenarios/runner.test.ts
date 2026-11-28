import {describe,it,expect} from "vitest";
import {runScenario} from "./runner";
import {demoTopology} from "../fixtures/demo-topology";
const zoneScenario={id:"az-failure",name:"AZ failure",description:"Fail an availability zone.",category:"resilience" as const,durationSeconds:60,enabled:true};
const latencyScenario={id:"database-latency",name:"Database latency",description:"Increase latency.",category:"performance" as const,durationSeconds:60,enabled:true};

describe("scenario runner",()=>{
 it("marks an availability zone unavailable without mutating the source topology",()=>{
  const before=demoTopology.resources.filter(r=>r.zone==="eu-west-1a").length;
  const result=runScenario(demoTopology,zoneScenario);
  expect(result.summary.failed).toBeGreaterThanOrEqual(before);
  expect(demoTopology.resources.every(r=>r.status==="healthy")).toBe(true);
  expect(result.events.some(e=>e.title==="Availability zone failure injected")).toBe(true);
 });
 it("amplifies latency metrics for the database slowdown profile",()=>{
  const baseline=runScenario(demoTopology,{...latencyScenario,id:"baseline"});
  const latency=runScenario(demoTopology,latencyScenario);
  expect(latency.metrics[0].latency).toBeGreaterThan(baseline.metrics[0].latency);
 });

 it("fails a selected resource for a custom scenario without mutating the original model",()=>{
  const scenario={id:"custom-cache-failure",name:"Cache failure",description:"Fail the cache node.",category:"resilience" as const,durationSeconds:60,enabled:true,action:"fail-resource" as const,targetResourceId:"cache"};
  const result=runScenario(demoTopology,scenario);
  expect(result.status).toBe("failed");
  expect(result.events.some(event=>event.resourceId==="cache"&&event.type==="error")).toBe(true);
  expect(demoTopology.resources.find(resource=>resource.id==="cache")?.status).toBe("healthy");
 });
 it("degrades a selected resource for a custom scenario",()=>{
  const scenario={id:"custom-degrade",name:"Degrade app",description:"Degrade app node.",category:"resilience" as const,durationSeconds:60,enabled:true,action:"degrade-resource" as const,targetResourceId:"app"};
  const result=runScenario(demoTopology,scenario);
  expect(result.summary.warnings).toBeGreaterThanOrEqual(1);
  expect(result.events.some(event=>event.resourceId==="app"&&event.type==="warning")).toBe(true);
 });
 it("applies latency amplification for a custom performance scenario",()=>{
  const baseline=runScenario(demoTopology,{...latencyScenario,id:"custom-baseline"});
  const custom=runScenario(demoTopology,{id:"custom-latency",name:"Slow service",description:"Increase latency.",category:"performance",durationSeconds:60,enabled:true,action:"increase-latency"});
  expect(custom.metrics[0].latency).toBeGreaterThan(baseline.metrics[0].latency);
 });
});
