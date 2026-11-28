import {describe,expect,it} from "vitest";
import {SubnetPlanRequestSchema} from "./subnet.schema";

describe("subnet plan request schema",()=>{
 it("accepts a bounded CIDR split request",()=>{
  expect(SubnetPlanRequestSchema.safeParse({parentCidr:"10.0.0.0/16",targetPrefix:24}).success).toBe(true);
 });
 it("rejects invalid IPv4 networks",()=>{
  expect(SubnetPlanRequestSchema.safeParse({parentCidr:"10.0.999.0/24",targetPrefix:26}).success).toBe(false);
 });
 it("rejects child prefixes wider than the parent",()=>{
  expect(SubnetPlanRequestSchema.safeParse({parentCidr:"10.0.0.0/24",targetPrefix:23}).success).toBe(false);
 });
 it("rejects plans exceeding the requested allocation bound",()=>{
  expect(SubnetPlanRequestSchema.safeParse({parentCidr:"10.0.0.0/16",targetPrefix:24,maxSubnets:32}).success).toBe(false);
 });
});
