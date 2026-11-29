import {describe,expect,it} from "vitest";
import type {InfrastructureResource} from "@core/domain";
import {addTopologyResourcesToCostModel} from "./topology-cost-items";
const resources=[{id:"compute-1",name:"App server",kind:"compute",region:"eu-west-1",status:"unknown",x:0,y:0},{id:"database-1",name:"Database",kind:"database",region:"eu-west-1",status:"unknown",x:0,y:0}] as InfrastructureResource[];
describe("addTopologyResourcesToCostModel",()=>{
 it("adds editable zero-rate assumptions without inventing provider prices",()=>{const result=addTopologyResourcesToCostModel([],resources);expect(result.added).toBe(2);expect(result.items[0]).toMatchObject({name:"App server",category:"Compute",quantity:1,unitRate:0,interval:"hourly"});expect(result.items[1]).toMatchObject({name:"Database",category:"Database",unitRate:0,interval:"monthly"});});
 it("does not duplicate resources already mapped into the cost model",()=>{const first=addTopologyResourcesToCostModel([],resources);const second=addTopologyResourcesToCostModel(first.items,resources);expect(second.added).toBe(0);expect(second.items).toHaveLength(2);});
});
