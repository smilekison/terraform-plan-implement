import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {useWorkspaceSelection} from "./workspace-selection-store";
import {WORKSPACE_KEYS} from "./constants";
import {initialProjects} from "../../features/projects/project-data";
import {initialEnvironments} from "../../features/environments/environment-data";
class MemoryStorage{
 values=new Map<string,string>();
 getItem(key:string){return this.values.get(key)??null;}
 setItem(key:string,value:string){this.values.set(key,value);}
 removeItem(key:string){this.values.delete(key);}
}
describe("workspace selection store",()=>{
 let storage:MemoryStorage;
 beforeEach(()=>{storage=new MemoryStorage();vi.stubGlobal("window",{localStorage:storage});useWorkspaceSelection.setState({projects:initialProjects,environments:initialEnvironments,activeProjectId:initialProjects[0].id,activeEnvironmentId:initialEnvironments[0].id,hydrated:false});});
 afterEach(()=>vi.unstubAllGlobals());
 it("hydrates lists and selections from validated browser storage",()=>{const projects=[{...initialProjects[0],id:"stored-project",name:"Stored project"}];const environments=[{...initialEnvironments[0],id:"stored-env",name:"Stored env"}];storage.setItem(WORKSPACE_KEYS.projects,JSON.stringify(projects));storage.setItem(WORKSPACE_KEYS.environments,JSON.stringify(environments));storage.setItem(WORKSPACE_KEYS.activeProject,"stored-project");storage.setItem(WORKSPACE_KEYS.activeEnvironment,"stored-env");useWorkspaceSelection.getState().hydrateFromStorage();expect(useWorkspaceSelection.getState().projects).toEqual(projects);expect(useWorkspaceSelection.getState().activeProjectId).toBe("stored-project");expect(useWorkspaceSelection.getState().activeEnvironmentId).toBe("stored-env");});
 it("updates project and environment selection immediately and persists it",()=>{const projectId=initialProjects[1].id;const environmentId=initialEnvironments[1].id;useWorkspaceSelection.getState().selectProject(projectId);useWorkspaceSelection.getState().selectEnvironment(environmentId);expect(useWorkspaceSelection.getState().activeProjectId).toBe(projectId);expect(useWorkspaceSelection.getState().activeEnvironmentId).toBe(environmentId);expect(storage.getItem(WORKSPACE_KEYS.activeProject)).toBe(projectId);expect(storage.getItem(WORKSPACE_KEYS.activeEnvironment)).toBe(environmentId);});
 it("falls back to a valid project and environment after list replacement",()=>{useWorkspaceSelection.getState().replaceProjects([initialProjects[1]]);useWorkspaceSelection.getState().replaceEnvironments([initialEnvironments[1]]);expect(useWorkspaceSelection.getState().activeProjectId).toBe(initialProjects[1].id);expect(useWorkspaceSelection.getState().activeEnvironmentId).toBe(initialEnvironments[1].id);});
});
