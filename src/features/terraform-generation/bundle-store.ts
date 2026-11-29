import type {GeneratedTerraformBundle} from "@core/terraform/generate-topology";
export interface StoredTerraformBundle{projectId:string;topologyName:string;generatedAt:string;topologyFingerprint:string;bundle:GeneratedTerraformBundle}
const key=(projectId:string)=>"infrasim-generated-terraform:"+projectId;
export function saveGeneratedTerraformBundle(storage:Pick<Storage,"setItem">,value:StoredTerraformBundle):void{storage.setItem(key(value.projectId),JSON.stringify(value));}
export function loadGeneratedTerraformBundle(storage:Pick<Storage,"getItem">,projectId:string):StoredTerraformBundle|null{
 const raw=storage.getItem(key(projectId));if(!raw)return null;
 try{const value=JSON.parse(raw) as StoredTerraformBundle;if(value.projectId!==projectId||typeof value.topologyFingerprint!=="string"||!value.bundle||value.bundle.provider!=="aws"||!Array.isArray(value.bundle.files)||!value.bundle.files.every(file=>typeof file.name==="string"&&typeof file.content==="string"))return null;return value;}catch{return null;}
}
