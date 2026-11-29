import {createHash} from "node:crypto";
export interface StateManifest{schemaVersion:1;createdAt:string;filename:string;bytes:number;sha256:string;source:"user-supplied-backup";}
export function createStateManifest(filename:string,bytes:Uint8Array):StateManifest{
 if(!/^[-A-Za-z0-9_. ]+\.tfstate(\.backup)?$/.test(filename))throw new Error("Only Terraform state backup filenames are accepted.");
 if(bytes.byteLength===0||bytes.byteLength>50*1024*1024)throw new Error("State backup must be between 1 byte and 50 MB.");
 return{schemaVersion:1,createdAt:new Date().toISOString(),filename,bytes:bytes.byteLength,sha256:createHash("sha256").update(bytes).digest("hex"),source:"user-supplied-backup"};
}
export function verifyStateBackup(filename:string,bytes:Uint8Array,expectedSha256:string):StateManifest{
 const manifest=createStateManifest(filename,bytes);
 if(!/^[a-f0-9]{64}$/i.test(expectedSha256)||manifest.sha256.toLowerCase()!==expectedSha256.toLowerCase())throw new Error("State backup checksum verification failed.");
 let value:unknown;try{value=JSON.parse(new TextDecoder().decode(bytes));}catch{throw new Error("State backup is not valid JSON.");}
 if(!value||typeof value!=="object"||Array.isArray(value)||!("version" in value)||!("serial" in value)||!("resources" in value))throw new Error("File does not match the Terraform state JSON structure.");
 return manifest;
}
