"use client";
import Link from "next/link";
import { Bell, Menu, ChevronDown } from "lucide-react";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { WORKSPACE_KEYS, isProjectList, isEnvironmentList, type WorkspaceEnvironment } from "@/lib/workspace";
import { initialProjects } from "@/features/projects/project-data";
import { initialEnvironments } from "@/features/environments/environment-data";
import type { Project } from "@/features/projects/types";
export function WorkspaceHeader({mobileOpen,onToggleNavigation}:{mobileOpen:boolean;onToggleNavigation:()=>void}){
 const [projects]=usePersistentState<Project[]>(WORKSPACE_KEYS.projects,initialProjects,isProjectList);
 const [environments]=usePersistentState<WorkspaceEnvironment[]>(WORKSPACE_KEYS.environments,initialEnvironments,isEnvironmentList);
 const [activeProject,setActiveProject]=usePersistentState<string>("infrasim-active-context-v1","");
 const [activeEnvironment,setActiveEnvironment]=usePersistentState<string>(WORKSPACE_KEYS.activeContext,"environment-production");
 const project=projects.find(item=>item.id===activeProject);
 const environment=environments.find(item=>item.id===activeEnvironment);
 return <header className="topbar">
  <button aria-label={mobileOpen?"Close navigation":"Open navigation"} aria-expanded={mobileOpen} aria-controls="primary-sidebar" className="icon-btn mobile-menu" onClick={onToggleNavigation}><Menu size={17}/></button>
  <div className="crumb"><Link href="/" style={{color:"#dce6f2"}}>Workspace</Link><span style={{padding:"0 8px",color:"#526176"}}>/</span>{project?.name??"Infrastructure Studio"}</div>
  <div className="top-actions"><label className="sr-only" htmlFor="header-project">Active project</label><select id="header-project" className="workspace-pill" aria-label="Active project" value={activeProject} onChange={e=>setActiveProject(e.target.value)} style={{maxWidth:190}}><option value="">All projects</option>{projects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select><label className="sr-only" htmlFor="header-environment">Active environment</label><select id="header-environment" className="workspace-pill" aria-label="Active environment" value={activeEnvironment} onChange={e=>setActiveEnvironment(e.target.value)} style={{maxWidth:145}}>{environments.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select><button aria-label="Notifications (no new notifications)" className="icon-btn" title="No new notifications"><Bell size={15}/></button><div className="avatar" aria-label="Workspace owner">SK</div></div>
 </header>;
}
