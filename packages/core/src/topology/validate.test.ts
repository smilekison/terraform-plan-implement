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
 it("flags architecturally invalid direct connections",()=>{
  const topology={...demoTopology,resources:[
   {id:"internet-a",name:"Internet",kind:"internet" as const,region:"eu-west-1",status:"healthy" as const,x:0,y:0},
   {id:"db-a",name:"Database",kind:"database" as const,region:"eu-west-1",status:"healthy" as const,x:100,y:0}
  ],links:[{id:"bad-link",source:"internet-a",target:"db-a",protocol:"TCP"}]};
  expect(validateTopology(topology).some(issue=>issue.code==="INVALID_CONNECTION"&&issue.resourceId==="bad-link"&&issue.severity==="error")).toBe(true);
 });
 it("accepts a standard internet-to-application-to-database path",()=>{
  const resources=[
   {id:"internet",name:"Internet",kind:"internet" as const,region:"eu-west-1",status:"healthy" as const,x:0,y:0},
   {id:"gateway",name:"Gateway",kind:"gateway" as const,region:"eu-west-1",status:"healthy" as const,x:100,y:0},
   {id:"firewall",name:"Firewall",kind:"firewall" as const,region:"eu-west-1",status:"healthy" as const,x:180,y:0},
   {id:"app",name:"App",kind:"compute" as const,region:"eu-west-1",status:"healthy" as const,x:260,y:0},
   {id:"db",name:"Database",kind:"database" as const,region:"eu-west-1",status:"healthy" as const,x:360,y:0}
  ];
  const topology={...demoTopology,resources,links:[
   {id:"l1",source:"internet",target:"gateway",protocol:"HTTPS"},
   {id:"l2",source:"gateway",target:"firewall",protocol:"TCP"},
   {id:"l3",source:"firewall",target:"app",protocol:"TCP"},
   {id:"l4",source:"app",target:"db",protocol:"TCP"}
  ]};
  expect(validateTopology(topology).some(issue=>issue.code==="INVALID_CONNECTION")).toBe(false);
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
