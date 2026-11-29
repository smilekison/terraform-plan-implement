import {describe,expect,it} from "vitest";
import {loadGeneratedTerraformBundle,saveGeneratedTerraformBundle} from "./bundle-store";
const memory=()=>{const values=new Map<string,string>();return{setItem:(key:string,value:string)=>values.set(key,value),getItem:(key:string)=>values.get(key)??null};};
const sample={projectId:"p1",topologyName:"Demo",generatedAt:"2026-01-01T00:00:00.000Z",topologyUpdatedAt:"2026-01-01T00:00:00.000Z",bundle:{provider:"aws" as const,files:[{name:"main.tf",content:"terraform {}"}],warnings:[],resourceCount:1,topologyId:"t1"}};
describe("generated Terraform bundle storage",()=>{
 it("stores and reloads bundles per project",()=>{const storage=memory();saveGeneratedTerraformBundle(storage,sample);expect(loadGeneratedTerraformBundle(storage,"p1")).toEqual(sample);expect(loadGeneratedTerraformBundle(storage,"p2")).toBeNull();});
 it("rejects malformed or mismatched bundles",()=>{const storage=memory();storage.setItem("infrasim-generated-terraform:p1",JSON.stringify({...sample,projectId:"p2"}));expect(loadGeneratedTerraformBundle(storage,"p1")).toBeNull();});
});
