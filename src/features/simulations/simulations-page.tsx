"use client";
import Link from "next/link";
import { ArrowUpRight, Plus, Activity } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import type { SimulationResult } from "@core/domain";
export function SimulationsPage(){
 const [history]=usePersistentState<SimulationResult[]>("infrasim-simulation-history-v1",[]);
 return <div className="page"><PageHeader eyebrow="Workspace / execution" title="Simulations" description="Run deterministic infrastructure checks and inspect the event stream, metrics, and findings." action={<Link className="btn btn-primary" href="/simulations/new"><Plus size={14}/> New simulation</Link>}/>
 <div className="stat-grid"><div className="card"><div className="card-sub">Local runs</div><div className="stat-value">{history.length}</div></div><div className="card"><div className="card-sub">Successful runs</div><div className="stat-value">{history.filter(r=>r.status==="completed").length}</div></div><div className="card"><div className="card-sub">Failed runs</div><div className="stat-value">{history.filter(r=>r.status==="failed").length}</div></div><div className="card"><div className="card-sub">Latest duration</div><div className="stat-value">{history[0]?history[0].durationMs+"ms":"—"}</div></div></div>
 <section className="card"><div className="section-row"><div><div className="card-title">Run history</div><div className="card-sub">Saved simulation runs from this browser workspace</div></div><span className="tag"><Activity size={11} style={{verticalAlign:"middle"}}/> Local workspace</span></div>{history.length?<table className="table"><thead><tr><th>Simulation</th><th>Time</th><th>Result</th><th>Coverage</th><th></th></tr></thead><tbody>{history.map(run=><tr key={run.id}><td style={{color:"#e4edf8",fontWeight:600}}>{run.id}</td><td>{new Date(run.startedAt).toLocaleString()}</td><td><span className={run.status==="failed"?"status warn":"status"}>{run.status}</span></td><td>{run.summary.checks} checks</td><td><Link href="/simulations/new"><ArrowUpRight size={14}/></Link></td></tr>)}</tbody></table>:<div className="empty" style={{marginTop:12}}>No simulation runs yet. Run your first local simulation to populate this history.</div>}</section></div>;
}
