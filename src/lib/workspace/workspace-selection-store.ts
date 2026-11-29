"use client";
import {create} from "zustand";
import {WORKSPACE_KEYS} from "./constants";
import {isProjectList,isEnvironmentList} from "./validators";
import {initialProjects} from "../../features/projects/project-data";
import {initialEnvironments} from "../../features/environments/environment-data";
import type {Project} from "../../features/projects/types";
import type {WorkspaceEnvironment} from "./types";
type WorkspaceSelectionState={projects:Project[];environments:WorkspaceEnvironment[];activeProjectId:string;activeEnvironmentId:string;hydrated:boolean;hydrateFromStorage:()=>void;replaceProjects:(projects:Project[])=>void;replaceEnvironments:(environments:WorkspaceEnvironment[])=>void;selectProject:(projectId:string)=>void;selectEnvironment:(environmentId:string)=>void;resetSelection:()=>void};
const defaultProjectId=initialProjects[0]?.id??"";const defaultEnvironmentId=initialEnvironments[0]?.id??"environment-production";
function write(key:string,value:string){try{window.localStorage.setItem(key,value);}catch{/* Keep the current workspace usable when storage is blocked. */}}
export const useWorkspaceSelection=create<WorkspaceSelectionState>((set,get)=>({
 projects:initialProjects,environments:initialEnvironments,activeProjectId:defaultProjectId,activeEnvironmentId:defaultEnvironmentId,hydrated:false,
 hydrateFromStorage:()=>{
  if(typeof window==="undefined"||get().hydrated)return;
  let projects=initialProjects;let environments=initialEnvironments;let activeProjectId=defaultProjectId;let activeEnvironmentId=defaultEnvironmentId;
  try{
   const rawProjects=window.localStorage.getItem(WORKSPACE_KEYS.projects);if(rawProjects){const parsed:unknown=JSON.parse(rawProjects);if(isProjectList(parsed))projects=parsed;}
   const rawEnvironments=window.localStorage.getItem(WORKSPACE_KEYS.environments);if(rawEnvironments){const parsed:unknown=JSON.parse(rawEnvironments);if(isEnvironmentList(parsed))environments=parsed;}
   activeProjectId=window.localStorage.getItem(WORKSPACE_KEYS.activeProject)??projects[0]?.id??"";
   activeEnvironmentId=window.localStorage.getItem(WORKSPACE_KEYS.activeEnvironment)??environments[0]?.id??defaultEnvironmentId;
  }catch{/* Use validated starter data if persisted data cannot be read. */}
  if(!projects.some(project=>project.id===activeProjectId))activeProjectId=projects[0]?.id??"";
  if(!environments.some(environment=>environment.id===activeEnvironmentId))activeEnvironmentId=environments[0]?.id??defaultEnvironmentId;
  set({projects,environments,activeProjectId,activeEnvironmentId,hydrated:true});
 },
 replaceProjects:(projects)=>{
  set(state=>({projects,activeProjectId:projects.some(project=>project.id===state.activeProjectId)?state.activeProjectId:projects[0]?.id??""}));
  write(WORKSPACE_KEYS.projects,JSON.stringify(projects));const selected=get().activeProjectId;if(selected)write(WORKSPACE_KEYS.activeProject,selected);
 },
 replaceEnvironments:(environments)=>{
  set(state=>({environments,activeEnvironmentId:environments.some(environment=>environment.id===state.activeEnvironmentId)?state.activeEnvironmentId:environments[0]?.id??defaultEnvironmentId}));
  write(WORKSPACE_KEYS.environments,JSON.stringify(environments));const selected=get().activeEnvironmentId;if(selected)write(WORKSPACE_KEYS.activeEnvironment,selected);
 },
 selectProject:(projectId)=>{
  const projects=get().projects;const selected=projects.some(project=>project.id===projectId)?projectId:projects[0]?.id??"";
  set({activeProjectId:selected});try{if(selected)window.localStorage.setItem(WORKSPACE_KEYS.activeProject,selected);else window.localStorage.removeItem(WORKSPACE_KEYS.activeProject);}catch{/* Keep in-memory selection. */}
 },
 selectEnvironment:(environmentId)=>{
  const environments=get().environments;const selected=environments.some(environment=>environment.id===environmentId)?environmentId:environments[0]?.id??defaultEnvironmentId;
  set({activeEnvironmentId:selected});write(WORKSPACE_KEYS.activeEnvironment,selected);
 },
 resetSelection:()=>{
  set({activeProjectId:defaultProjectId,activeEnvironmentId:defaultEnvironmentId});
  try{window.localStorage.removeItem(WORKSPACE_KEYS.activeProject);window.localStorage.removeItem(WORKSPACE_KEYS.activeEnvironment);}catch{/* Keep in-memory defaults. */}
 }
}));
