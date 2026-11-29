import {describe,expect,it} from "vitest";
import type {Topology} from "../domain";
import {generateAwsTerraform} from "./generate-topology";
const topology:Topology={id:"project-topology",name:"Production",description:"Test architecture",updatedAt:"2026-01-01T00:00:00.000Z",resources:[
{id:"vpc-main",name:"Main VPC",kind:"vpc",region:"eu-west-1",cidr:"10.0.0.0/16",status:"healthy",x:0,y:0},
{id:"subnet-app",name:"App subnet",kind:"subnet",region:"eu-west-1",cidr:"10.0.1.0/24",status:"healthy",x:0,y:1},
{id:"firewall-app",name:"App firewall",kind:"firewall",region:"eu-west-1",status:"healthy",x:1,y:1},
{id:"compute-app",name:"App server",kind:"compute",region:"eu-west-1",status:"healthy",x:2,y:1},
{id:"database-main",name:"Main database",kind:"database",region:"eu-west-1",status:"healthy",x:3,y:1}
],links:[
{id:"l1",source:"vpc-main",target:"subnet-app",protocol:"TCP"},
{id:"l2",source:"subnet-app",target:"firewall-app",protocol:"TCP"},
{id:"l3",source:"firewall-app",target:"compute-app",protocol:"TCP"},
{id:"l4",source:"compute-app",target:"database-main",protocol:"TCP"}
]};
describe("generateAwsTerraform",()=>{
 it("generates AWS resources, variables, outputs and explicit assumptions",()=>{
  const result=generateAwsTerraform(topology);
  const main=result.files.find(file=>file.name==="main.tf")?.content??"";
  const vars=result.files.find(file=>file.name==="variables.tf")?.content??"";
  expect(main).toContain('resource "aws_vpc" "vpc_main"');
  expect(main).toContain('resource "aws_subnet" "subnet_app"');
  expect(main).toContain('resource "aws_security_group" "firewall_app"');
  expect(main).toContain('resource "aws_instance" "compute_app"');
  expect(main).toContain('resource "aws_db_instance" "database_main"');
  expect(vars).toContain('variable "ami_id_compute_app"');
  expect(vars).toContain('variable "db_password_database_main"');
  const tfvars=result.files.find(file=>file.name==="terraform.tfvars")?.content??"";
  expect(tfvars).toContain('# db_password_database_main = "REPLACE_ME"');
  expect(result.files.some(file=>file.name==="README.md")).toBe(true);
  expect(result.warnings.some(warning=>warning.includes("deletion-protected"))).toBe(true);
 });
 it("blocks Terraform generation when topology validation has errors",()=>{
  const invalid={...topology,links:[...topology.links,{id:"bad",source:"vpc-main",target:"database-main",protocol:"TCP"}]};
  expect(()=>generateAwsTerraform(invalid)).toThrow(/Resolve topology validation errors/);
 });
 it("does not generate a fake cloud resource for the conceptual internet node",()=>{
  const result=generateAwsTerraform(topology);
  const main=result.files.find(file=>file.name==="main.tf")?.content??"";
  expect(main).not.toContain('resource "aws_internet"');
  expect(result.files.find(file=>file.name==="README.md")?.content).toContain("internet node is conceptual");
 });
 it("generates a NAT gateway and explicit subnet input for a NAT-labelled gateway",()=>{
  const natTopology:Topology={...topology,resources:[...topology.resources,{id:"gateway-nat",name:"NAT gateway",kind:"gateway",region:"eu-west-1",status:"healthy",x:4,y:1}],links:[...topology.links,{id:"l5",source:"gateway-nat",target:"vpc-main",protocol:"TCP"}]};
  const result=generateAwsTerraform(natTopology);
  const main=result.files.find(file=>file.name==="main.tf")?.content??"";
  const vars=result.files.find(file=>file.name==="variables.tf")?.content??"";
  expect(main).toContain('resource "aws_nat_gateway" "gateway_nat"');
  expect(main).toContain('resource "aws_eip" "gateway_nat_eip"');
  expect(vars).toContain('variable "nat_subnet_id_gateway_nat"');
 });
 it("rejects resource identifiers that collapse to the same Terraform address",()=>{
  const collision:Topology={...topology,resources:[...topology.resources,{id:"vpc_main",name:"Collision",kind:"vpc",region:"eu-west-1",status:"healthy",x:9,y:9}]};
  expect(()=>generateAwsTerraform(collision)).toThrow(/same Terraform address/);
 });
});
