"use client";
import {useCallback,useEffect,useState} from "react";
import type {Topology} from "@core/domain";
import {TopologySchema} from "@core/schemas/topology.schema";
import {createStarterTopology,ensureProjectTopology,readProjectTopology,writeProjectTopology} from "./topology-repository";
import {useWorkspaceSelection} from "@/lib/workspace/workspace-selection-store";
export {PROJECT_TOPOLOGIES_KEY,TOPOLOGY_STORAGE_KEY} from "./constants";
export function useActiveProjectId(){const projects=useWorkspaceSelection(state=>state.projects);const activeProject=useWorkspaceSelection(state=>state.activeProjectId);return projects.some(project=>project.id===activeProject)?activeProject:projects[0]?.id??"project-default";}
export function useTopologyModel(projectId?:string){
 const defaultProjectId=useActiveProjectId();const selectedProjectId=projectId??defaultProjectId;
 const [topology,setTopology]=useState<Topology>(()=>createStarterTopology(selectedProjectId));const [hydratedProjectId,setHydratedProjectId]=useState<string|null>(null);const [persisted,setPersisted]=useState(true);const hydrated=hydratedProjectId===selectedProjectId;
 useEffect(()=>{const loaded=ensureProjectTopology(window.localStorage,selectedProjectId);setTopology(loaded.topology);setPersisted(loaded.persisted);setHydratedProjectId(selectedProjectId);},[selectedProjectId]);
 const updateTopology=useCallback((next:Topology|((current:Topology)=>Topology))=>{setTopology(current=>{const resolved=typeof next==="function"?next(current):next;const checked=TopologySchema.safeParse(resolved);if(!checked.success)return current;setPersisted(writeProjectTopology(window.localStorage,selectedProjectId,checked.data));return checked.data;});},[selectedProjectId]);
 return [topology,updateTopology,hydrated,persisted] as const;
}
export {readProjectTopology,writeProjectTopology,createStarterTopology,ensureProjectTopology};
