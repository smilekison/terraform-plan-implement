export type Severity = "info" | "warning" | "critical";
export interface PlanResourceChange { address:string; type:string; actions:string[]; after?:unknown; }
export interface PlanPolicy { id:string; name:string; description:string; enabled:boolean; severity:Severity; }
export interface PolicyFinding { id:string; ruleId:string; severity:Severity; title:string; message:string; resourceAddress:string; remediation:string; }
export interface PolicyResult { allowed:boolean; findings:PolicyFinding[]; counts:{info:number;warning:number;critical:number}; }
export const defaultPlanPolicies:PlanPolicy[]=[
 {id:"deny-destroy",name:"Destructive change protection",description:"Flag delete and replacement actions.",enabled:true,severity:"critical"},
 {id:"public-storage",name:"Public storage exposure",description:"Detect public ACL and public access flags.",enabled:true,severity:"critical"},
 {id:"storage-encryption",name:"Storage encryption",description:"Warn when S3 encryption is not visible in the planned after-state.",enabled:true,severity:"warning"},
 {id:"wildcard-iam",name:"Wildcard IAM",description:"Flag wildcard actions or resources in IAM policy after-state.",enabled:true,severity:"critical"},
 {id:"resource-tags",name:"Resource tagging",description:"Warn when AWS resource after-state has no non-empty tags.",enabled:true,severity:"info"}
];
function entries(value:unknown,prefix=""):Array<[string,unknown]>{
 if(!value||typeof value!=="object")return [[prefix,value]];
 if(Array.isArray(value))return value.flatMap((v,i)=>entries(v,prefix+"["+i+"]"));
 return Object.entries(value as Record<string,unknown>).flatMap(([k,v])=>entries(v,prefix?prefix+"."+k:k));
}
export function evaluateTerraformPlan(changes:PlanResourceChange[],policies:PlanPolicy[]=defaultPlanPolicies):PolicyResult{
 const enabled=new Map(policies.filter(p=>p.enabled).map(p=>[p.id,p]));const findings:PolicyFinding[]=[];
 const add=(ruleId:string,title:string,message:string,address:string,remediation:string)=>{const p=enabled.get(ruleId);if(p)findings.push({id:ruleId+":"+address,ruleId,severity:p.severity,title,message,resourceAddress:address,remediation});};
 for(const c of changes){
  const e=entries(c.after);
  if(c.actions.includes("delete"))add("deny-destroy",c.actions.includes("create")?"Resource replacement":"Resource deletion",`Planned actions: ${c.actions.join(" then ")}.`,c.address,"Confirm data retention and dependencies; use migration planning and prevent_destroy where appropriate.");
  if(e.some(([k,v])=>/acl|public_access|publicly_accessible/i.test(k)&&(v===true||v==="public-read"||v==="public-read-write")))add("public-storage","Potential public exposure","A public ACL or public-access setting appears in the after-state.",c.address,"Disable public access unless explicitly approved; review bucket ownership and public-access-block controls.");
  if(/aws_s3_bucket/.test(c.type)&&!e.some(([k,v])=>/encryption|server_side_encryption/i.test(k)&&v!==null&&v!==false))add("storage-encryption","Encryption not detected","No encryption setting was detected in the S3 after-state. This is a heuristic.",c.address,"Configure explicit server-side encryption and verify the provider plan.");
  if(/aws_iam_/.test(c.type)&&e.some(([k,v])=>/(^|\.)(action|resource)$/i.test(k)&&(v==="*"||(Array.isArray(v)&&v.includes("*")))))add("wildcard-iam","Wildcard IAM permission","An IAM action or resource contains a wildcard.",c.address,"Narrow actions and resource ARNs to least privilege.");
  if(/aws_/.test(c.type)&&!e.some(([k,v])=>/\.tags$/i.test(k)&&v&&typeof v==="object"&&Object.keys(v as object).length>0))add("resource-tags","Missing resource tags","No non-empty tags block was detected in the after-state.",c.address,"Add owner, environment, application and cost-allocation tags.");
 }
 const counts={info:findings.filter(f=>f.severity==="info").length,warning:findings.filter(f=>f.severity==="warning").length,critical:findings.filter(f=>f.severity==="critical").length};
 return {allowed:counts.critical===0,findings,counts};
}
