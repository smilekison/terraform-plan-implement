import {describe,expect,it} from "vitest";
import type {InfrastructureResource} from "@core/domain";
import {getInitialTopologyFocusIds} from "./topology-focus";

const resources=(...ids:string[])=>ids.map(id=>({id}) as InfrastructureResource);

describe("getInitialTopologyFocusIds",()=>{
 it("focuses the latest starter-template group when multiple templates were appended",()=>{
  const items=resources(
   "three-tier-abc-r1","three-tier-abc-r2","three-tier-abc-r3",
   "private-network-def-r1","private-network-def-r2"
  );
  expect(getInitialTopologyFocusIds(items)).toEqual(["private-network-def-r1","private-network-def-r2"]);
 });
 it("keeps the latest template focused when hand-added resources follow it",()=>{
  const items=resources("three-tier-abc-r1","three-tier-abc-r2","compute-manual-1");
  expect(getInitialTopologyFocusIds(items)).toEqual(["three-tier-abc-r1","three-tier-abc-r2"]);
 });
 it("fits all resources for a hand-authored topology",()=>{
  const items=resources("internet-1","gateway-1","compute-1");
  expect(getInitialTopologyFocusIds(items)).toEqual(["internet-1","gateway-1","compute-1"]);
 });
 it("returns an empty focus for an empty topology",()=>{
  expect(getInitialTopologyFocusIds([])).toEqual([]);
 });
});
