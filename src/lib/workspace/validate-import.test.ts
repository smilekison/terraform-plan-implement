import {describe,it,expect} from "vitest";
import {validateWorkspaceImport} from "./validate-import";
import {demoTopology} from "@core/fixtures/demo-topology";
const valid={schemaVersion:1,projects:[{id:"p",name:"Project",environment:"Development"}],environments:[{id:"e",name:"Dev",region:"eu-west-1",kind:"development"}],contexts:[],topologies:[demoTopology],simulations:[],scenarios:[],preferences:{workspaceName:"Test workspace",theme:"dark",reducedMotion:"system",defaultSimulationMode:"logical"}};
describe("validateWorkspaceImport",()=>{
 it("accepts a valid versioned workspace",()=>expect(validateWorkspaceImport(valid).success).toBe(true));
 it("rejects malformed versions and nested topology payloads",()=>{const result=validateWorkspaceImport({...valid,schemaVersion:99,topologies:[{bad:true}]});expect(result.success).toBe(false);if(!result.success)expect(result.errors.length).toBeGreaterThanOrEqual(2);});
 it("rejects non-object files and arrays",()=>{expect(validateWorkspaceImport("bad")).toMatchObject({success:false});expect(validateWorkspaceImport([])).toMatchObject({success:false});});
 it("rejects invalid project and environment members",()=>expect(validateWorkspaceImport({...valid,projects:[{id:1,name:null}],environments:[{id:"e",name:"dev"}]}).success).toBe(false));
 it("requires scenarios and valid preferences",()=>expect(validateWorkspaceImport({...valid,scenarios:[{}],preferences:{theme:"light"}}).success).toBe(false));
});
