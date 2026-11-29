export type AuditEventType="workspace.created"|"configuration.saved"|"terraform.init"|"terraform.validate"|"terraform.plan"|"terraform.plan_reviewed"|"terraform.apply"|"terraform.destroy"|"policy.updated"|"state.backup_exported"|"state.backup_inspected"|"state.backup_verified"|"state.inventory_imported"|"state.inventory_imported"|"support.bundle_exported";
export interface AuditEvent{id:string;type:AuditEventType;occurredAt:string;actor:string;workspaceId:string;summary:string;metadata?:Record<string,string|number|boolean>;}
export const AUDIT_STORAGE_KEY="infrasim-audit-events-v1";
const MAX_EVENTS=2000;
type StoragePort=Pick<Storage,"getItem"|"setItem">;
function getStorage(storage?:StoragePort):StoragePort|undefined{if(storage)return storage;try{return window.localStorage;}catch{return undefined;}}
export function appendAuditEvent(event:Omit<AuditEvent,"id"|"occurredAt">,storage?:StoragePort):AuditEvent{
 const target=getStorage(storage);const created:AuditEvent={...event,id:crypto.randomUUID(),occurredAt:new Date().toISOString()};
 if(!target)return created;
 let current:AuditEvent[]=[];try{const raw=target.getItem(AUDIT_STORAGE_KEY);if(raw){const parsed:unknown=JSON.parse(raw);if(Array.isArray(parsed))current=parsed as AuditEvent[];}}catch{current=[];}
 try{target.setItem(AUDIT_STORAGE_KEY,JSON.stringify([created,...current].slice(0,MAX_EVENTS)));}catch{/* local history is best-effort when storage is full */}
 return created;
}
export function readAuditEvents(storage?:StoragePort):AuditEvent[]{
 const target=getStorage(storage);if(!target)return[];
 try{const raw=target.getItem(AUDIT_STORAGE_KEY);if(!raw)return[];const parsed:unknown=JSON.parse(raw);return Array.isArray(parsed)?parsed as AuditEvent[]:[];}catch{return[];}
}
export function exportAuditEvents(events:AuditEvent[]):string{return JSON.stringify({schemaVersion:1,exportedAt:new Date().toISOString(),source:"InfraSim local browser audit history",events},null,2);}
