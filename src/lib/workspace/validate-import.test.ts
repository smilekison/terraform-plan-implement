import {describe,it,expect} from "vitest";
import {validateWorkspaceImport} from "./validate-import";
import {demoTopology} from "@core/fixtures/demo-topology";
const valid={schemaVersion:1,projects:[{id:"p",name:"Project",environment:"Development"}],environments:[{id:"e",name:"Dev",region:"eu-west-1",kind:"development"}],contexts:[],topologies:{"p":demoTopology},simulations:[],scenarios:{"p":[]},preferences:{workspaceName:"Test workspace",theme:"dark",reducedMotion:"system",defaultSimulationMode:"logical"},activeProjectId:"p",activeEnvironmentId:"e"};
describe("validateWorkspaceImport",()=>{
 it("accepts a valid project-keyed workspace",()=>expect(validateWorkspaceImport(valid).success).toBe(true));
 it("migrates legacy topology and scenario arrays to project-keyed maps",()=>{const result=validateWorkspaceImport({...valid,topologies:[demoTopology],scenarios:[]});expect(result.success).toBe(true);if(result.success){expect(result.data.topologies.p).toBeDefined();expect(result.data.scenarios.p).toEqual([]);}});
 it("rejects malformed versions, topology payloads and orphan project maps",()=>{expect(validateWorkspaceImport({...valid,schemaVersion:99}).success).toBe(false);expect(validateWorkspaceImport({...valid,topologies:{p:{bad:true}}}).success).toBe(false);expect(validateWorkspaceImport({...valid,topologies:{other:demoTopology}}).success).toBe(false);});
 it("rejects non-object files",()=>expect(validateWorkspaceImport("bad").success).toBe(false));
 it("rejects active selections that are not part of the snapshot",()=>expect(validateWorkspaceImport({...valid,activeProjectId:"missing"}).success).toBe(false));
 it("requires valid preferences",()=>expect(validateWorkspaceImport({...valid,preferences:{theme:"light"}}).success).toBe(false));
});
