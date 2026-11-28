"use client";
import {useMemo,useState} from "react";
import {Plus,Search} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {EmptyState} from "@/components/ui/empty-state";
import {usePersistentState} from "@/lib/storage/use-persistent-state";
import {initialProjects} from "./project-data";
import {ProjectForm} from "./project-form";
import {ProjectCard} from "./project-card";
import {filterProjects} from "./project-rules";
import type {Project,ProjectEnvironment} from "./types";
import type {WorkspaceContext} from "@/lib/workspace";
import {WORKSPACE_KEYS,isProjectList} from "@/lib/workspace";
export function ProjectsPage(){
 const [projects,setProjects,hydrated,persisted]=usePersistentState<Project[]>(WORKSPACE_KEYS.projects,initialProjects,isProjectList);
 const [,setContexts]=usePersistentState<WorkspaceContext[]>(WORKSPACE_KEYS.contexts,[]);
 const [active,setActive]=usePersistentState<string>(WORKSPACE_KEYS.activeProject,"");
 const [,setActiveEnvironment]=usePersistentState<string>(WORKSPACE_KEYS.activeEnvironment,"environment-production");
 const [creating,setCreating]=useState(false);const [query,setQuery]=useState("");const [environment,setEnvironment]=useState<ProjectEnvironment|"All">("All");
 const filtered=useMemo(()=>filterProjects(projects,{query,environment}),[projects,query,environment]);
 function createProject(project:Project){setProjects(current=>[project,...current]);setCreating(false);}
 function openProject(project:Project){const environmentId=project.environment==="Production"?"environment-production":project.environment==="Staging"?"environment-staging":"environment-development";const context:WorkspaceContext={projectId:project.id,environmentId,topologyId:"topology-default"};setContexts(current=>[context,...current.filter(x=>x.projectId!==project.id)]);setActive(project.id);setActiveEnvironment(environmentId);}
 return <div className="page"><PageHeader eyebrow="Workspace / portfolio" title="Projects" description="Organise infrastructure models, environments, scenarios, and simulation history by project." action={<button className="btn btn-primary" onClick={()=>setCreating(v=>!v)}><Plus size={14}/> Create project</button>}/>
 {!persisted&&hydrated?<p role="status" className="card-sub" style={{marginBottom:12}}>Browser storage is unavailable. Changes remain in memory for this session.</p>:null}
 {creating?<ProjectForm onCreate={createProject} onCancel={()=>setCreating(false)}/>:null}
 {active&&<div className="card" style={{marginBottom:14}}><div className="card-title">Active project selected</div><div className="card-sub">{projects.find(p=>p.id===active)?.name??"Selected project"} · Project context is saved locally.</div></div>}
 <div className="card" style={{marginBottom:14}}><div className="two-col"><label><span className="field-label">Search projects</span><span style={{display:"flex",alignItems:"center",gap:8}}><Search size={15} color="#8290a5"/><input aria-label="Search projects" className="field" placeholder="Name, region or environment" value={query} onChange={e=>setQuery(e.target.value)}/></span></label><label><span className="field-label">Environment</span><select aria-label="Filter by environment" className="field" value={environment} onChange={e=>setEnvironment(e.target.value as ProjectEnvironment|"All")}><option value="All">All environments</option><option>Development</option><option>Staging</option><option>Production</option></select></label></div><p className="card-sub" style={{marginTop:10}} aria-live="polite">{filtered.length} of {projects.length} projects</p></div>
 {filtered.length?<div className="three-col">{filtered.map(project=><ProjectCard key={project.id} project={project} onOpen={()=>openProject(project)}/>)}</div>:<EmptyState title={projects.length?"No matching projects":"No projects yet"} description={projects.length?"Change your search or environment filter.":"Create a project to organise your infrastructure models and scenarios."} action={!projects.length?<button className="btn btn-primary" onClick={()=>setCreating(true)}>Create your first project</button>:<button className="btn" onClick={()=>{setQuery("");setEnvironment("All");}}>Clear filters</button>}/>}
 <div className="card" style={{marginTop:16}}><div className="card-title">Project governance</div><div className="card-sub">Project records and active selection are persisted in this browser. The initial release uses one local topology model shared across project contexts; per-project topology snapshots and team sharing remain future work.</div></div></div>;
}
