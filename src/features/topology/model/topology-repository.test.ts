import {describe,it,expect,beforeEach} from "vitest";
import {demoTopology} from "@core/fixtures/demo-topology";
import {createStarterTopology,migrateLegacyTopology,PROJECT_TOPOLOGIES_KEY,readProjectTopology,writeProjectTopology} from "./topology-repository";
import {TOPOLOGY_STORAGE_KEY} from "./use-topology-model";
class MemoryStorage{
 private values=new Map<string,string>();
 getItem(key:string){return this.values.get(key)??null;}
 setItem(key:string,value:string){this.values.set(key,value);}
 removeItem(key:string){this.values.delete(key);}
}
describe("project topology repository",()=>{
 let storage:Storage;
 beforeEach(()=>{storage=new MemoryStorage() as unknown as Storage;});
 it("migrates the legacy single topology to the first selected project",()=>{storage.setItem(TOPOLOGY_STORAGE_KEY,JSON.stringify(demoTopology));const migrated=migrateLegacyTopology(storage,"project-a");expect(migrated["project-a"]).toEqual(demoTopology);expect(storage.getItem(PROJECT_TOPOLOGIES_KEY)).not.toBeNull();});
 it("creates separate starter topologies for projects without shared references",()=>{const a=createStarterTopology("a");const b=createStarterTopology("b");expect(a.id).not.toBe(b.id);expect(a.resources).toEqual([]);expect(b.resources).toEqual([]);a.resources.push({...demoTopology.resources[0]});expect(b.resources).toHaveLength(0);});
 it("reads and writes topologies by project id",()=>{const custom={...demoTopology,name:"Project A model"};expect(writeProjectTopology(storage,"a",custom)).toBe(true);expect(readProjectTopology(storage,"a").name).toBe("Project A model");expect(readProjectTopology(storage,"b").resources).toHaveLength(0);});
 it("rejects corrupt project topology maps and falls back safely",()=>{storage.setItem(PROJECT_TOPOLOGIES_KEY,JSON.stringify({a:{bad:true}}));expect(readProjectTopology(storage,"a").resources).toHaveLength(0);});
});
