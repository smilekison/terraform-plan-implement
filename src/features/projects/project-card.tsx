import Link from "next/link";
import { ArrowUpRight, Boxes } from "lucide-react";
import type { Project } from "./types";
export function ProjectCard({project,onOpen}:{project:Project;onOpen:()=>void}) {
 return <article className="card"><div className="section-row"><Boxes color="#80e0c1" size={18}/><span className={project.status==="Review"?"status warn":"status"}>{project.status}</span></div><h2 className="card-title" style={{marginTop:17}}>{project.name}</h2><p className="card-sub">{project.environment} · {project.region}</p><p className="card-sub" style={{marginTop:18}}>{project.updatedAt}</p><button className="btn" style={{marginTop:16}} onClick={onOpen}>Open project <ArrowUpRight size={12}/></button><Link href="/topology" className="sr-only">Topology</Link></article>;
}
