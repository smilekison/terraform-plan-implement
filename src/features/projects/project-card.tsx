import Link from "next/link";
import { ArrowUpRight, Boxes } from "lucide-react";
import type { Project } from "./types";

export function ProjectCard({ project }: { project: Project }) {
  return <article className="card">
    <div className="section-row"><Boxes color="#80e0c1" size={18} aria-hidden="true" /><span className={`status ${project.status === "Review" ? "warn" : ""}`}>{project.status}</span></div>
    <h2 className="card-title" style={{ marginTop: 17 }}>{project.name}</h2>
    <p className="card-sub">{project.environment} · {project.region}</p>
    <p className="card-sub" style={{ marginTop: 18 }}>{project.updatedAt}</p>
    <Link href="/topology" className="muted" style={{ fontSize: 10, display: "inline-flex", alignItems: "center", gap: 5, marginTop: 16 }}>Open topology <ArrowUpRight size={12} /></Link>
  </article>;
}
