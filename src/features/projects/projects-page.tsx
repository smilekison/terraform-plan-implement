"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { initialProjects } from "./project-data";
import { ProjectForm } from "./project-form";
import { ProjectCard } from "./project-card";
import type { Project } from "./types";

export function ProjectsPage() {
  const [projects, setProjects] = usePersistentState<Project[]>("infrasim-projects-v2", initialProjects);
  const [creating, setCreating] = useState(false);

  function createProject(project: Project) {
    setProjects((current) => [project, ...current]);
    setCreating(false);
  }

  return <div className="page">
    <PageHeader eyebrow="Workspace / portfolio" title="Projects" description="Organise infrastructure models, environments, scenarios, and simulation history by project." action={<button className="btn btn-primary" onClick={() => setCreating((value) => !value)}><Plus size={14} /> Create project</button>} />
    {creating ? <ProjectForm onCreate={createProject} onCancel={() => setCreating(false)} /> : null}
    {projects.length ? <div className="three-col">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div> : <EmptyState title="No projects yet" description="Create a project to organise your infrastructure models and scenarios." action={<button className="btn btn-primary" onClick={() => setCreating(true)}>Create your first project</button>} />}
    <div className="card" style={{ marginTop: 16 }}><div className="card-title">Project governance</div><div className="card-sub">Projects are persisted in this browser workspace. Server-side persistence, sharing and multi-user collaboration require the backend milestone.</div></div>
  </div>;
}
