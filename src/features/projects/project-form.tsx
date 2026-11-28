"use client";
import { useState, type FormEvent } from "react";
import { FolderPlus } from "lucide-react";
import type { Project, ProjectEnvironment } from "./types";
import { createProjectId } from "./project-rules";
export function ProjectForm({ onCreate, onCancel }: { onCreate: (project: Project) => void; onCancel: () => void }) {
  const [name, setName] = useState(""); const [environment, setEnvironment] = useState<ProjectEnvironment>("Development"); const [region, setRegion] = useState("eu-west-1"); const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const cleanName = name.trim(); if (!cleanName) { setError("Enter a project name."); return; } onCreate({ id: createProjectId(crypto.randomUUID()), name: cleanName, environment, region, updatedAt: "Created just now", status: "Healthy" }); }
  return <form className="card" style={{ marginBottom: 16 }} onSubmit={submit}>
    <div className="section-row"><div className="card-title">Create project</div><FolderPlus size={18} color="#80e0c1" /></div>
    <div className="two-col"><div><label className="field-label" htmlFor="project-name">Project name</label><input id="project-name" className="field" placeholder="e.g. Payments platform" value={name} onChange={(event) => { setName(event.target.value); setError(""); }} maxLength={80} required /></div>
    <div><label className="field-label" htmlFor="project-environment">Environment</label><select id="project-environment" className="field" value={environment} onChange={(event) => setEnvironment(event.target.value as ProjectEnvironment)}><option>Development</option><option>Staging</option><option>Production</option></select></div></div>
    <div style={{ maxWidth: 400, marginTop: 12 }}><label className="field-label" htmlFor="project-region">Primary region</label><select id="project-region" className="field" value={region} onChange={(event) => setRegion(event.target.value)}><option>eu-west-1</option><option>eu-central-1</option><option>us-east-1</option><option>ap-south-1</option><option>ap-southeast-1</option></select></div>
    {error ? <p role="alert" style={{ color: "#efb5a8", fontSize: 11 }}>{error}</p> : null}
    <div style={{ display: "flex", gap: 8, marginTop: 14 }}><button className="btn btn-primary" type="submit">Create project</button><button className="btn" type="button" onClick={onCancel}>Cancel</button></div>
  </form>;
}
