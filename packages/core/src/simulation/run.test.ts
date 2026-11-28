import {describe,it,expect} from "vitest";import {runSimulation} from "./run";import {demoTopology} from "../fixtures/demo-topology";import {validateTopology} from "../topology/validate";
describe("topology validation",()=>{it("accepts the demo topology without structural errors",()=>{expect(validateTopology(demoTopology).filter(x=>x.severity==="error")).toHaveLength(0)});it("detects broken references",()=>{const broken={...demoTopology,links:[...demoTopology.links,{id:"broken",source:"missing",target:"app",protocol:"TCP"}]};expect(validateTopology(broken).some(x=>x.code==="BROKEN_LINK")).toBe(true)});
 it("rejects malformed IPv4 CIDR metadata",()=>{
  const invalid={...demoTopology,resources:demoTopology.resources.map(resource=>resource.id==="db"?{...resource,cidr:"10.0.999.0/24"}:resource)};
  expect(validateTopology(invalid).some(issue=>issue.code==="INVALID_CIDR"&&issue.resourceId==="db")).toBe(true);
 });});
describe("local simulation",()=>{it("returns topology checks and event records",()=>{const first=runSimulation(demoTopology);const second=runSimulation(demoTopology);expect(first.summary).toEqual(second.summary);expect(first.events.length).toBeGreaterThan(demoTopology.resources.length);expect(first.status).toBe("completed")});
 it("marks unavailable resources as failed checks and emits an error event",()=>{
  const topology={...demoTopology,resources:demoTopology.resources.map(resource=>resource.id==="db"?{...resource,status:"failed" as const}:resource)};
  const result=runSimulation(topology);
  expect(result.status).toBe("failed");
  expect(result.summary.failed).toBeGreaterThanOrEqual(1);
  expect(result.events.some(event=>event.resourceId==="db"&&event.type==="error")).toBe(true);
 });
 it("counts warning and unknown resource health as warnings",()=>{
  const topology={...demoTopology,resources:demoTopology.resources.map(resource=>resource.id==="db"?{...resource,status:"warning" as const}:resource)};
  const result=runSimulation(topology);
  expect(result.summary.warnings).toBeGreaterThanOrEqual(1);
  expect(result.events.some(event=>event.resourceId==="db"&&event.type==="warning")).toBe(true);
 });
 it("uses unique event identifiers even when resource ids resemble reserved labels",()=>{
  const topology={...demoTopology,resources:[...demoTopology.resources,{id:"start",name:"Reserved-like id",kind:"compute" as const,region:"eu-west-1",status:"healthy" as const,x:0,y:0}]};
  const result=runSimulation(topology);
  expect(new Set(result.events.map(event=>event.id)).size).toBe(result.events.length);
 });
});
