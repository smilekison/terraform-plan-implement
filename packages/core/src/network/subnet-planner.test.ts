import {describe,expect,it} from "vitest";
import {getIPv4CidrSummary,splitIPv4Cidr} from "./subnet-planner";

describe("IPv4 subnet planner",()=>{
 it("splits a /24 into four aligned /26 networks",()=>{
  const plan=splitIPv4Cidr("10.0.4.0/24",26);
  expect(plan.subnetCount).toBe(4);
  expect(plan.subnets.map(subnet=>subnet.cidr)).toEqual(["10.0.4.0/26","10.0.4.64/26","10.0.4.128/26","10.0.4.192/26"]);
  expect(plan.subnets[0].usableAddressCount).toBe(62);
 });
 it("normalises host-address parent CIDRs to their network address",()=>{
  expect(splitIPv4Cidr("10.0.4.99/24",25).parentCidr).toBe("10.0.4.0/24");
 });
 it("rejects a target prefix wider than the parent network",()=>{
  expect(()=>splitIPv4Cidr("10.0.0.0/24",23)).toThrow(RangeError);
 });
 it("rejects invalid prefixes and CIDRs",()=>{
  expect(()=>splitIPv4Cidr("10.0.0.0/24",33)).toThrow(RangeError);
  expect(()=>splitIPv4Cidr("10.0.999.0/24",26)).toThrow(RangeError);
 });
 it("prevents accidental huge allocations",()=>{
  expect(()=>splitIPv4Cidr("0.0.0.0/0",32)).toThrow("configured limit");
 });
 it("handles /31 point-to-point and /32 host routes correctly",()=>{
  expect(getIPv4CidrSummary("192.0.2.0/31").usableAddressCount).toBe(2);
  expect(getIPv4CidrSummary("192.0.2.1/32").usableAddressCount).toBe(1);
 });
 it("reports network, usable and broadcast boundaries",()=>{
  expect(getIPv4CidrSummary("192.0.2.0/29")).toEqual({
   networkAddress:"192.0.2.0",firstUsableAddress:"192.0.2.1",lastUsableAddress:"192.0.2.6",broadcastAddress:"192.0.2.7",addressCount:8,usableAddressCount:6
  });
 });
 it("allows a single child subnet equal to the parent prefix",()=>{
  const plan=splitIPv4Cidr("172.16.0.0/16",16);
  expect(plan.subnetCount).toBe(1);
  expect(plan.subnets[0].cidr).toBe("172.16.0.0/16");
 });
});
