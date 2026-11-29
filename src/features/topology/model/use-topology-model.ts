"use client";
import {useCallback,useEffect,useState} from "react";
import {usePersistentState} from "@/lib/storage/use-persistent-state";
import {initialProjects} from "@/features/projects/project-data";
import {WORKSPACE_KEYS,isProjectList} from "@/lib/workspace";
import type {Project} from "@/features/projects/types";
import type {Topology} from "@core/domain";
import {TopologySchema} from "@core/schemas/topology.schema";
import {createStarterTopology,migrateLegacyTopology,PROJECT_TOPOLOGIES_KEY,readProjectTopology,writeProjectTopology} from "./topology-repository";
export const TOPOLOGY_STORAGE_KEY="infrasim-topology-model-v1";
const isTopology=(value:unknown):value is Topology=>TopologySchema.safeParse(value).success;
export function useActiveProjectId(){
 const [projects]=usePersistentState<Project[]>(WORKSPACE_KEYS.projects,initialProjects,isProjectList);
 const [activeProject]=usePersistentState<string>(WORKSPACE_KEYS.activeProject,"");
 return projects.some(project=>project.id===activeProject)?activeProject:projects[0]?.id??"project-default";
}
export function useTopologyModel(projectId?:string){
 const defaultProjectId=useActiveProjectId();
 const selectedProjectId=projectId??defaultProjectId;
 const [topology,setTopology]=useState<Topology>(()=>createStarterTopology(selectedProjectId));
 const [hydrated,setHydrated]=useState(false);
 const [persisted,setPersisted]=useState(true);
 useEffect(()=>{
  const map=migrateLegacyTopology(window.localStorage,selectedProjectId);
  const current=map[selectedProjectId]??readProjectTopology(window.localStorage,selectedProjectId);
  setTopology(current);setPersisted(true);setHydrated(true);
 },[selectedProjectId]);
 const updateTopology=useCallback((next:Topology|((current:Topology)=>Topology))=>{
  setTopology(current=>{
   const resolved=typeof next==="function"?next(current):next;
   const validated=TopologySchema.safeParse(resolved);
   if(!validated.success)return current;
   setPersisted(writeProjectTopology(window.localStorage,selectedProjectId,validated.data));
   return validated.data;
  });
 },[selectedProjectId]);
 return [topology,updateTopology,hydrated,persisted] as const;
}
export {PROJECT_TOPOLOGIES_KEY,readProjectTopology,writeProjectTopology,createStarterTopology};
