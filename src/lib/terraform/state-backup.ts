export interface StateManifest{schemaVersion:1;createdAt:string;filename:string;bytes:number;sha256:string;source:"user-supplied-backup";integrityVerified:boolean;}
function validateInput(filename:string,bytes:Uint8Array):void{
 if(!/^[-A-Za-z0-9_. ]+\.tfstate(\.backup)?$/.test(filename))throw new Error("Only Terraform state backup filenames are accepted.");
 if(bytes.byteLength===0||bytes.byteLength>50*1024*1024)throw new Error("State backup must be between 1 byte and 50 MB.");
}
async function sha256(bytes:Uint8Array):Promise<string>{
 const digest=await globalThis.crypto.subtle.digest("SHA-256",bytes.slice().buffer as ArrayBuffer);
 return Array.from(new Uint8Array(digest),value=>value.toString(16).padStart(2,"0")).join("");
}
export async function createStateManifest(filename:string,bytes:Uint8Array):Promise<StateManifest>{
 validateInput(filename,bytes);
 return{schemaVersion:1,createdAt:new Date().toISOString(),filename,bytes:bytes.byteLength,sha256:await sha256(bytes),source:"user-supplied-backup",integrityVerified:false};
}
export async function verifyStateBackup(filename:string,bytes:Uint8Array,expectedSha256:string):Promise<StateManifest>{
 const manifest=await createStateManifest(filename,bytes);
 let value:unknown;try{value=JSON.parse(new TextDecoder().decode(bytes));}catch{throw new Error("State backup is not valid JSON.");}
 if(!value||typeof value!=="object"||Array.isArray(value)||!("version" in value)||!("serial" in value)||!("resources" in value))throw new Error("File does not match the Terraform state JSON structure.");
 if(!/^[a-f0-9]{64}$/i.test(expectedSha256)||manifest.sha256.toLowerCase()!==expectedSha256.toLowerCase())throw new Error("State backup checksum verification failed.");
 return {...manifest,integrityVerified:true};
}
