import {describe,expect,it} from "vitest";
import {defaultPlanPolicies} from "@core/governance/plan-policy";
import {loadPlanPolicies,savePlanPolicies,PLAN_POLICY_STORAGE_KEY} from "./policy-store";
function memoryStorage(){const data=new Map<string,string>();return{getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};}
describe("plan policy preferences",()=>{
 it("loads defaults and persists enabled flags across page modules",()=>{const storage=memoryStorage();const changed=defaultPlanPolicies.map(policy=>({...policy,enabled:policy.id!=="public-storage"}));savePlanPolicies(changed,storage);expect(loadPlanPolicies(storage).find(policy=>policy.id==="public-storage")?.enabled).toBe(false);expect(JSON.parse(storage.getItem(PLAN_POLICY_STORAGE_KEY)||"{}")["public-storage"]).toBe(false);});
 it("ignores unknown policy ids and malformed stored data",()=>{const storage=memoryStorage();storage.setItem(PLAN_POLICY_STORAGE_KEY,JSON.stringify({"unknown-rule":false,"deny-destroy":false}));const loaded=loadPlanPolicies(storage);expect(loaded).toHaveLength(defaultPlanPolicies.length);expect(loaded.find(policy=>policy.id==="deny-destroy")?.enabled).toBe(false);expect(loaded.some(policy=>policy.id==="unknown-rule")).toBe(false);storage.setItem(PLAN_POLICY_STORAGE_KEY,"not-json");expect(loadPlanPolicies(storage).every(policy=>policy.enabled)).toBe(true);});
});
