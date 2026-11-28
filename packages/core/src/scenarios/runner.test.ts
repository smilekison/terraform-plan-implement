import {describe,it,expect} from "vitest";
import {runScenario} from "./runner";
import {demoTopology} from "../fixtures/demo-topology";
import {scenarios} from "../../../../src/lib/demo-data";

describe("scenario runner",()=>{
 it("marks an availability zone unavailable without mutating the source topology",()=>{
  const before=demoTopology.resources.filter(r=>r.zone==="eu-west-1a").length;
  const result=runScenario(demoTopology,scenarios.find(s=>s.id==="az-failure")!);
  expect(result.summary.failed).toBeGreaterThanOrEqual(before);
  expect(demoTopology.resources.every(r=>r.status==="healthy")).toBe(true);
  expect(result.events.some(e=>e.title==="Availability zone failure injected")).toBe(true);
 });
 it("amplifies latency metrics for the database slowdown profile",()=>{
  const baseline=runScenario(demoTopology,{...scenarios[1],id:"baseline"});
  const latency=runScenario(demoTopology,scenarios.find(s=>s.id==="database-latency")!);
  expect(latency.metrics[0].latency).toBeGreaterThan(baseline.metrics[0].latency);
 });
});
