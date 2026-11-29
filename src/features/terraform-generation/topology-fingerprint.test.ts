import {describe,expect,it} from "vitest";
import type {Topology} from "@core/domain";
import {topologyFingerprint} from "./topology-fingerprint";
const base:Topology={id:"t",name:"Demo",description:"Demo",updatedAt:"2026-01-01T00:00:00.000Z",resources:[{id:"b",name:"B",kind:"compute",region:"eu-west-1",status:"healthy",x:1,y:1},{id:"a",name:"A",kind:"vpc",region:"eu-west-1",status:"healthy",x:0,y:0}],links:[{id:"l2",source:"a",target:"b",protocol:"TCP"},{id:"l1",source:"a",target:"b",protocol:"HTTPS"}]};
describe("topologyFingerprint",()=>{
 it("ignores timestamps and collection ordering",()=>{const reordered={...base,updatedAt:"2026-02-01T00:00:00.000Z",resources:[...base.resources].reverse(),links:[...base.links].reverse()};expect(topologyFingerprint(reordered)).toBe(topologyFingerprint(base));});
 it("changes when an infrastructure property changes",()=>{const changed={...base,resources:base.resources.map(resource=>resource.id==="b"?{...resource,region:"us-east-1"}:resource)};expect(topologyFingerprint(changed)).not.toBe(topologyFingerprint(base));});
});
