import {describe,it,expect} from "vitest";
import {validateTopology} from "./validate";
import {demoTopology} from "../fixtures/demo-topology";

describe("topology integrity validation",()=>{
 it("detects duplicate connection identifiers",()=>{
  const link=demoTopology.links[0];
  const topology={...demoTopology,links:[...demoTopology.links,{...link,source:"internet",target:"app"}]};
  expect(validateTopology(topology).some(issue=>issue.code==="DUPLICATE_LINK_ID")).toBe(true);
 });
 it("rejects overlapping subnet address ranges",()=>{
  const topology={...demoTopology,resources:[
   ...demoTopology.resources,
   {id:"subnet-a",name:"Subnet A",kind:"subnet" as const,region:"eu-west-1",status:"healthy" as const,cidr:"10.20.0.0/24",x:0,y:0},
   {id:"subnet-b",name:"Subnet B",kind:"subnet" as const,region:"eu-west-1",status:"healthy" as const,cidr:"10.20.0.128/25",x:0,y:0}
  ]};
  expect(validateTopology(topology).some(issue=>issue.code==="OVERLAPPING_SUBNET_CIDR"&&issue.resourceId==="subnet-b")).toBe(true);
 });
 it("does not flag adjacent non-overlapping subnets",()=>{
  const topology={...demoTopology,resources:[
   ...demoTopology.resources,
   {id:"subnet-a",name:"Subnet A",kind:"subnet" as const,region:"eu-west-1",status:"healthy" as const,cidr:"10.30.0.0/24",x:0,y:0},
   {id:"subnet-b",name:"Subnet B",kind:"subnet" as const,region:"eu-west-1",status:"healthy" as const,cidr:"10.30.1.0/24",x:0,y:0}
  ]};
  expect(validateTopology(topology).some(issue=>issue.code==="OVERLAPPING_SUBNET_CIDR")).toBe(false);
 });
});
