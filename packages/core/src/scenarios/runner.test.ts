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
});
