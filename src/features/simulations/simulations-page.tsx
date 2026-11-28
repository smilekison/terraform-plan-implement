"use client";
import Link from "next/link";
import {ArrowUpRight,Plus,Search,Activity} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {usePersistentState} from "@/lib/storage/use-persistent-state";
import type {SimulationResult} from "@core/domain";
const examples=[["Production network validation","Production VPC · 28 Nov 2026, 09:42","Passed","24 checks"],["Availability zone failure","Production VPC · 27 Nov 2026, 16:18","Review","18 checks"],["Public ingress audit","Staging · 26 Nov 2026, 11:05","Passed","31 checks"]];
export function SimulationsPage(){
 const [history]=usePersistentState<SimulationResult[]>("infrasim-simulation-history-v1",[]);
 const runs=history.length?history.map(run=>({name:run.id,meta:new Date(run.startedAt).toLocaleString(),status:run.status==="failed"?"Review":"Passed",coverage:run.summary.checks+" checks"})):examples.map(([name,meta,status,coverage])=>({name,meta,status,coverage}));
 const total=history.length;
 return <div className="page"><PageHeader eyebrow="Workspace / execution" title="Simulations" description="Run deterministic infrastructure checks and inspect the event stream, metrics, and findings." action={<Link className="btn btn-primary" href="/simulations/new"><Plus size={14}/> New simulation</Link>}/>
 <div className="stat-grid"><div className="card"><div className="card-sub">Local runs</div><div className="stat-value">{total}</div></div><div className="card"><div className="card-sub">Successful runs</div><div className="stat-value">{history.filter(r=>r.status==="completed").length}</div></div><div className="card"><div className="card-sub">Failed runs</div><div className="stat-value">{history.filter(r=>r.status==="failed").length}</div></div><div className="card"><div className="card-sub">Latest duration</div><div className="stat-value">{history[0]?history[0].durationMs+"ms":"—"}</div></div></div>
 <section className="card"><div className="section-row"><div><div className="card-title">Run history</div><div className="card-sub">{history.length?"Your locally saved simulation runs":"Example activity — run a simulation to create your own history"}</div></div><span className="tag"><Activity size={11} style={{verticalAlign:"middle"}}/> Local workspace</span></div><table className="table"><thead><tr><th>Simulation</th><th>Time</th><th>Result</th><th>Coverage</th><th></th></tr></thead><tbody>{runs.map((run,i)=><tr key={run.name+i}><td style={{color:"#e4edf8",fontWeight:600}}>{run.name}</td><td>{run.meta}</td><td><span className={`status ${run.status==="Review"?"warn":""}`}>{run.status}</span></td><td>{run.coverage}</td><td><Link href="/simulations/new"><ArrowUpRight size={14}/></Link></td></tr>)}</tbody></table></section></div>;
}
