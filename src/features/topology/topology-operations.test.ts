import {describe,expect,it} from "vitest";
import type {Topology} from "@core/domain";
import {appendTopologyResources,deleteTopologyResource,duplicateTopologyLink,duplicateTopologyResource,updateTopologyDetails} from "./topology-operations";
const base:Topology={id:"t1",name:"Demo",description:"Demo topology",updatedAt:"2026-01-01T00:00:00.000Z",resources:[{id:"vpc-1",name:"VPC",kind:"vpc",region:"eu-west-1",status:"healthy",x:0,y:0,metadata:{owner:"platform"}}],links:[]};
describe("topology CRUD operations",()=>{
 it("appends only new template resources and their links without duplicating existing objects",()=>{
  const added=[{id:"subnet-1",name:"Subnet",kind:"subnet" as const,region:"eu-west-1",status:"healthy" as const,x:0,y:300}];
  const link=[{id:"link-1",source:"vpc-1",target:"subnet-1",protocol:"TCP"}];
  const result=appendTopologyResources(base,added,link);
  expect(result.resources.map(item=>item.id)).toEqual(["vpc-1","subnet-1"]);
  expect(result.links).toEqual(link);
 });
 it("rejects duplicate IDs and dangling template links",()=>{
  expect(()=>appendTopologyResources(base,[base.resources[0]],[])).toThrow(/already exists/);
  expect(()=>appendTopologyResources(base,[],[{id:"bad",source:"vpc-1",target:"missing",protocol:"TCP"}])).toThrow(/outside the topology/);
 });
 it("duplicates a resource as a new editable object without duplicating its connections",()=>{
  const result=duplicateTopologyResource(base,"vpc-1","vpc-copy");
  expect(result.resources).toHaveLength(2);
  expect(result.resources[1]).toMatchObject({id:"vpc-copy",name:"VPC copy",x:60,y:60,metadata:{owner:"platform"}});
  expect(result.links).toHaveLength(0);
 });
 it("deletes a resource and cascades its incident links",()=>{
  const topology={...base,resources:[...base.resources,{id:"subnet-1",name:"Subnet",kind:"subnet" as const,region:"eu-west-1",status:"healthy" as const,x:1,y:1}],links:[{id:"l1",source:"vpc-1",target:"subnet-1",protocol:"TCP"}]};
  expect(deleteTopologyResource(topology,"subnet-1")).toMatchObject({resources:[base.resources[0]],links:[]});
 });
 it("duplicates a connection without changing its endpoints",()=>{
  const topology={...base,links:[{id:"l1",source:"vpc-1",target:"vpc-1",protocol:"TCP",port:443}]};
  expect(duplicateTopologyLink(topology,"l1","l2").links[1]).toMatchObject({id:"l2",source:"vpc-1",target:"vpc-1",port:443});
 });
 it("updates topology name and description",()=>{
  expect(updateTopologyDetails(base,{name:"Production",description:"Production network"})).toMatchObject({name:"Production",description:"Production network"});
 });
});
