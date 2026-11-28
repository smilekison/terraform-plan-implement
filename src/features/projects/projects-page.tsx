"use client";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { initialProjects } from "./project-data";
import { ProjectForm } from "./project-form";
import { ProjectCard } from "./project-card";
import { filterProjects } from "./project-rules";
import type { Project, ProjectEnvironment } from "./types";
export function ProjectsPage() {
  const [projects, setProjects, hydrated, persisted] = usePersistentState<Project[]>("infrasim-projects-v2", initialProjects);
  const [creating, setCreating] = useState(false); const [query, setQuery] = useState(""); const [environment, setEnvironment] = useState<ProjectEnvironment | "All">("All");
  const filteredProjects = useMemo(() => filterProjects(projects, { query, environment }), [projects, query, environment]);
  function createProject(project: Project) { setProjects((current) => [project, ...current]); setCreating(false); setQuery(""); setEnvironment("All"); }
  return <div className="page">
    <PageHeader eyebrow="Workspace / portfolio" title="Projects" description="Organise infrastructure models, environments, scenarios, and simulation history by project." action={<button className="btn btn-primary" onClick={() => setCreating((value) => !value)}><Plus size={14} /> Create project</button>} />
    {!persisted && hydrated ? <p role="status" className="card-sub" style={{ marginBottom: 12 }}>Browser storage is unavailable. Changes remain in memory for this session.</p> : null}
    {creating ? <ProjectForm onCreate={createProject} onCancel={() => setCreating(false)} /> : null}
    <div className="card" style={{ marginBottom: 14 }}><div className="two-col">
      <label><span className="field-label">Search projects</span><span style={{ display: "flex", alignItems: "center", gap: 8 }}><Search size={15} color="#8290a5" /><input aria-label="Search projects" className="field" placeholder="Name, region or environment" value={query} onChange={(event) => setQuery(event.target.value)} /></span></label>
      <label><span className="field-label">Environment</span><select aria-label="Filter by environment" className="field" value={environment} onChange={(event) => setEnvironment(event.target.value as ProjectEnvironment | "All")}><option value="All">All environments</option><option>Development</option><option>Staging</option><option>Production</option></select></label>
    </div><p className="card-sub" style={{ marginTop: 10 }} aria-live="polite">{filteredProjects.length} of {projects.length} projects</p></div>
    {filteredProjects.length ? <div className="three-col">{filteredProjects.map((project) => <ProjectCard key={project.id} project={project} />)}</div> : <EmptyState title={projects.length ? "No matching projects" : "No projects yet"} description={projects.length ? "Change your search or environment filter." : "Create a project to organise your infrastructure models and scenarios."} action={!projects.length ? <button className="btn btn-primary" onClick={() => setCreating(true)}>Create your first project</button> : <button className="btn" onClick={() => { setQuery(""); setEnvironment("All"); }}>Clear filters</button>} />}
    <div className="card" style={{ marginTop: 16 }}><div className="card-title">Project governance</div><div className="card-sub">Projects are persisted in this browser workspace. Server-side persistence, sharing and multi-user collaboration require the backend milestone.</div></div>
  </div>;
}
