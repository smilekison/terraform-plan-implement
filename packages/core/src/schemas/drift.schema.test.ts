import {describe,expect,it} from "vitest";
import {demoTopology} from "../fixtures/demo-topology";
import {TopologyDriftRequestSchema} from "./drift.schema";

describe("topology drift request schema",()=>{
 it("accepts two valid topology snapshots",()=>{
  const candidate={...demoTopology,id:"candidate"};
  expect(TopologyDriftRequestSchema.safeParse({baseline:demoTopology,candidate}).success).toBe(true);
 });
 it("rejects snapshots with the same ID",()=>{
  expect(TopologyDriftRequestSchema.safeParse({baseline:demoTopology,candidate:demoTopology}).success).toBe(false);
 });
 it("rejects malformed candidate topology data",()=>{
  expect(TopologyDriftRequestSchema.safeParse({baseline:demoTopology,candidate:{...demoTopology,resources:[]}}).success).toBe(false);
 });
});
