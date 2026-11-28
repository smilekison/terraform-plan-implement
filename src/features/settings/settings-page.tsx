"use client";
import { useState } from "react";
import { Save, UserRound, SlidersHorizontal, Database, Download, RotateCcw, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { initialProjects } from "@/features/projects/project-data";
import { initialEnvironments } from "@/features/environments/environment-data";
import { demoTopology } from "@core/fixtures/demo-topology";
import { scenarios } from "@/lib/demo-data";
import { WORKSPACE_KEYS, isPreferences, type WorkspacePreferences, type WorkspaceSnapshot, type WorkspaceEnvironment } from "@/lib/workspace";
import { downloadWorkspaceSnapshot } from "@/lib/workspace/export-workspace";
import type { Project } from "@/features/projects/types";
import type { SimulationResult, Scenario, Topology } from "@core/domain";
const defaultPreferences:WorkspacePreferences={workspaceName:"Personal workspace",theme:"dark",reducedMotion:"system",defaultSimulationMode:"logical"};
export function SettingsPage(){
 const [preferences,setPreferences,hydrated]=usePersistentState<WorkspacePreferences>(WORKSPACE_KEYS.preferences,defaultPreferences,isPreferences);
 const [saved,setSaved]=useState(false);
 function exportData(){const [projects]=readWorkspace<Project[]>(WORKSPACE_KEYS.projects,initialProjects);const [environments]=readWorkspace<WorkspaceEnvironment[]>(WORKSPACE_KEYS.environments,initialEnvironments);const [contexts]=readWorkspace<WorkspaceSnapshot["contexts"]>("infrasim-project-contexts-v1",[]);const [topologies]=readWorkspace<Topology[]>(WORKSPACE_KEYS.topologies,[demoTopology]);const [simulations]=readWorkspace<SimulationResult[]>(WORKSPACE_KEYS.simulations,[]);const snapshot:WorkspaceSnapshot={exportedAt:new Date().toISOString(),schemaVersion:1,projects,environments,contexts,topologies,simulations};downloadWorkspaceSnapshot(snapshot);}
 function readWorkspace<T>(key:string,fallback:T):[T] {try{const raw=window.localStorage.getItem(key);return [raw?JSON.parse(raw) as T:fallback];}catch{return [fallback];}}
 function reset(){if(!window.confirm("Reset this browser workspace? This removes projects, scenarios, environments, models, and simulation history stored by InfraSim in this browser."))return;Object.values(WORKSPACE_KEYS).forEach(key=>window.localStorage.removeItem(key));window.location.reload();}
 return <div className="page"><PageHeader eyebrow="Workspace / preferences" title="Settings" description="Manage saved preferences, workspace data, and local recovery options." action={<button className="btn btn-primary" onClick={()=>{setSaved(true);}}><Save size={14}/> Save preferences</button>}/>
 {saved&&<div className="card" role="status" style={{marginBottom:15,color:"#80e0c1",fontSize:11}}><CheckCircle2 size={14} style={{verticalAlign:"middle"}}/> Preferences are saved automatically in this browser.</div>}
 <div className="two-col"><section className="card"><div className="section-row"><UserRound size={18} color="#80e0c1"/><div className="card-title">Workspace profile</div></div><label className="field-label" htmlFor="workspace-name">Workspace name</label><input id="workspace-name" className="field" value={preferences.workspaceName} maxLength={80} onChange={e=>{setPreferences(current=>({...current,workspaceName:e.target.value}));setSaved(false);}}/><div className="card-sub" style={{marginTop:8}}>Stored locally in this browser. Account profiles are not enabled.</div></section>
 <section className="card"><div className="section-row"><SlidersHorizontal size={18} color="#80e0c1"/><div className="card-title">Application preferences</div></div><label className="field-label" htmlFor="motion-setting">Motion preference</label><select id="motion-setting" className="field" value={preferences.reducedMotion} onChange={e=>{setPreferences(current=>({...current,reducedMotion:e.target.value as WorkspacePreferences["reducedMotion"]}));setSaved(false);}}><option value="system">Follow system</option><option value="reduce">Reduce motion</option><option value="full">Full motion</option></select><div className="card-sub" style={{marginTop:8}}>Theme and simulation engine are fixed to dark and logical in this release.</div></section>
 <section className="card"><Database color="#80e0c1"/><div className="card-title" style={{marginTop:13}}>Workspace data</div><div className="card-sub">Download a JSON snapshot with projects, environments, project contexts, topologies, and simulation history.</div><button className="btn btn-primary" style={{marginTop:15}} onClick={exportData}><Download size={13}/> Export workspace JSON</button></section>
 <section className="card"><RotateCcw color="#e7bc79"/><div className="card-title" style={{marginTop:13}}>Reset local workspace</div><div className="card-sub">Permanently delete local InfraSim workspace data in this browser. Export a backup first.</div><button className="btn" style={{marginTop:15}} onClick={reset}>Reset local data</button></section></div>
 {!hydrated&&<p className="card-sub" style={{marginTop:12}}>Restoring saved preferences…</p>}<p className="card-sub" style={{marginTop:13}}>No workspace data is transmitted to a server by these local-only features.</p></div>;
}
