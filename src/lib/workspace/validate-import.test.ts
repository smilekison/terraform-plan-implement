import {describe,it,expect} from "vitest";
import {validateWorkspaceImport} from "./validate-import";
import {demoTopology} from "@core/fixtures/demo-topology";
describe("validateWorkspaceImport",()=>{
 it("accepts a valid versioned workspace",()=>{const result=validateWorkspaceImport({schemaVersion:1,projects:[{id:"p",name:"Project"}],environments:[{id:"e",name:"Dev",region:"eu-west-1"}],contexts:[],topologies:[demoTopology],simulations:[]});expect(result.success).toBe(true);});
 it("rejects malformed versions and nested topology payloads",()=>{const result=validateWorkspaceImport({schemaVersion:99,projects:[],environments:[],contexts:[],topologies:[{bad:true}],simulations:[]});expect(result.success).toBe(false);if(!result.success)expect(result.errors.length).toBeGreaterThanOrEqual(2);});
 it("rejects non-object files",()=>expect(validateWorkspaceImport("bad")).toMatchObject({success:false}));
});
