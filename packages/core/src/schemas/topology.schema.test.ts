import {describe,it,expect} from "vitest";
import {TopologySchema} from "./topology.schema";
import {demoTopology} from "../fixtures/demo-topology";

describe("Topology API contract",()=>{
 it("accepts the canonical demo topology",()=>{expect(TopologySchema.safeParse(demoTopology).success).toBe(true)});
 it("rejects unknown resource kinds",()=>{const invalid={...demoTopology,resources:[{...demoTopology.resources[0],kind:"magic"}]};expect(TopologySchema.safeParse(invalid).success).toBe(false)});
 it("bounds graph payload sizes",()=>{const invalid={...demoTopology,resources:Array.from({length:5001},(_,i)=>({...demoTopology.resources[0],id:"r"+i}))};expect(TopologySchema.safeParse(invalid).success).toBe(false)});
});
