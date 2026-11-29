import {defaultPlanPolicies,type PlanPolicy} from "@core/governance/plan-policy";
export const PLAN_POLICY_STORAGE_KEY="infrasim-plan-policies-v1";
type StoragePort=Pick<Storage,"getItem"|"setItem">;
function storagePort(storage?:StoragePort):StoragePort|undefined{if(storage)return storage;try{return window.localStorage;}catch{return undefined;}}
export function loadPlanPolicies(storage?:StoragePort):PlanPolicy[]{
 const target=storagePort(storage);if(!target)return defaultPlanPolicies.map(policy=>({...policy}));
 try{
  const parsed:unknown=JSON.parse(target.getItem(PLAN_POLICY_STORAGE_KEY)||"{}");
  const enabled=parsed&&typeof parsed==="object"?(parsed as Record<string,unknown>):{};
  return defaultPlanPolicies.map(policy=>({...policy,enabled:typeof enabled[policy.id]==="boolean"?enabled[policy.id] as boolean:policy.enabled}));
 }catch{return defaultPlanPolicies.map(policy=>({...policy}));}
}
export function savePlanPolicies(policies:PlanPolicy[],storage?:StoragePort):void{
 const target=storagePort(storage);if(!target)return;
 const allowed=new Map(defaultPlanPolicies.map(policy=>[policy.id,policy]));
 const values:Record<string,boolean>={};
 for(const policy of policies){if(allowed.has(policy.id))values[policy.id]=Boolean(policy.enabled);}
 try{target.setItem(PLAN_POLICY_STORAGE_KEY,JSON.stringify(values));}catch{/* Browser storage may be disabled or full. */}
}
