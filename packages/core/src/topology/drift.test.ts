import {describe,expect,it} from "vitest";
import type {Topology} from "../domain";
import {compareTopologies} from "./drift";

const baseline:Topology={
 id:"baseline",name:"Baseline",description:"",updatedAt:"2026-01-01T00:00:00.000Z",
 resources:[
  {id:"vpc",name:"Main VPC",kind:"vpc",region:"eu-north-1",cidr:"10.0.0.0/16",status:"healthy",x:0,y:0},
  {id:"api",name:"API",kind:"compute",region:"eu-north-1",status:"healthy",x:1,y:1}
 ],
 links:[{id:"edge-1",source:"vpc",target:"api",protocol:"tcp",port:443}]
};
const candidate:Topology={
 ...baseline,id:"candidate",name:"Candidate",
 resources:[
  {...baseline.resources[0],cidr:"10.1.0.0/16"},
  {...baseline.resources[1]},
  {id:"db",name:"Database",kind:"database",region:"eu-north-1",status:"healthy",x:2,y:2}
 ],
 links:[{id:"edge-1",source:"vpc",target:"api",protocol:"tcp",port:8443},{id:"edge-2",source:"api",target:"db",protocol:"tcp",port:5432}]
};
describe("topology drift comparison",()=>{
 it("detects added, removed, changed and unchanged resources",()=>{
  const report=compareTopologies(baseline,candidate);
  expect(report.resources).toEqual({added:1,removed:0,changed:1,unchanged:1});
  expect(report.changes.resources.map(change=>change.kind)).toEqual(["changed","added"]);
 });
 it("detects link changes and additions by stable ID",()=>{
  const report=compareTopologies(baseline,candidate);
  expect(report.links).toEqual({added:1,removed:0,unchanged:0});
  expect(report.changes.links[0].fields?.[0].field).toBe("port");
 });
 it("detects deleted resources and links",()=>{
  const report=compareTopologies(candidate,baseline);
  expect(report.resources.removed).toBe(1);
  expect(report.links.removed).toBe(1);
 });
 it("does not report object key ordering as drift",()=>{
  const a={...baseline,resources:[{...baseline.resources[0],metadata:{a:"1",b:"2"}}]};
  const b={...baseline,resources:[{...baseline.resources[0],metadata:{b:"2",a:"1"}}]};
  expect(compareTopologies(a,b).resources.changed).toBe(0);
 });
});
