"use client";
import {useEffect,useState} from "react";
import {Download,History,ShieldCheck,RefreshCw} from "lucide-react";
import {PageHeader} from "@/components/ui/page-header";
import {readAuditEvents,type AuditEvent} from "@/lib/audit/audit-log";
import {createAgentClient,type AgentAuditEvent} from "@/features/terraform-execution/agent-client";
export function ActivityPage(){
 const [events,setEvents]=useState<AuditEvent[]>([]);
 const [agentEvents,setAgentEvents]=useState<AgentAuditEvent[]>([]);
 const [agentToken,setAgentToken]=useState("");
 const [agentError,setAgentError]=useState("");
 const [loadingAgent,setLoadingAgent]=useState(false);
 useEffect(()=>{setEvents(readAuditEvents());},[]);
 async function loadAgentHistory(){
  if(!agentToken.trim()){setAgentError("Enter the bearer token printed by your local Terraform agent.");return;}
  setLoadingAgent(true);setAgentError("");
  try{const api=createAgentClient(agentToken.trim());const result=await api.listAuditEvents();setAgentEvents([...result.events].sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt)));}
  catch(reason){setAgentError(reason instanceof Error?reason.message:"Could not load local agent audit history.");}
  finally{setLoadingAgent(false);}
 }
 function exportHistory(){
  const payload={schemaVersion:2,exportedAt:new Date().toISOString(),browserEvents:events,localAgentEvents:agentEvents};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="infrasim-audit-history.json";a.click();URL.revokeObjectURL(url);
 }
 return <div className="page">
  <PageHeader eyebrow="Platform / operations" title="Activity & audit" description="Inspect browser-local activity and optionally retrieve the persistent audit log from your localhost Terraform agent." action={<button className="btn btn-primary" onClick={exportHistory} disabled={!events.length&&!agentEvents.length}><Download size={14}/> Export audit JSON</button>}/>
  <section className="card">
   <div className="section-row"><div><div className="card-title">Browser audit history</div><div className="card-sub">Newest events first · stored in this browser only</div></div><History color="#80e0c1"/></div>
   {events.length?<table className="table"><thead><tr><th>Time</th><th>Event</th><th>Summary</th><th>Workspace</th></tr></thead><tbody>{events.map(event=><tr key={event.id}><td>{new Date(event.occurredAt).toLocaleString()}</td><td><span className="tag">{event.type}</span></td><td>{event.summary}</td><td>{event.workspaceId}</td></tr>)}</tbody></table>:<div className="empty">No browser-local events yet. Connect a Terraform workspace, save a configuration, or inspect a state backup.</div>}
  </section>
  <section className="card" style={{marginTop:15}}>
   <div className="section-row"><div><div className="card-title">Local agent audit history</div><div className="card-sub">Persisted on the computer running the agent · not immutable</div></div><ShieldCheck color="#80e0c1"/></div>
   <label className="card-sub" htmlFor="agent-audit-token">Local agent bearer token</label>
   <div className="row" style={{gap:8,marginTop:8}}><input id="agent-audit-token" type="password" autoComplete="off" value={agentToken} onChange={event=>setAgentToken(event.target.value)} placeholder="Paste local agent token" style={{flex:1,minWidth:0}}/><button className="btn" onClick={loadAgentHistory} disabled={loadingAgent}><RefreshCw size={13}/>{loadingAgent?"Loading…":"Load agent history"}</button></div>
   {agentError&&<p role="alert" className="card-sub" style={{color:"#f0a99a"}}>{agentError}</p>}
   {agentEvents.length?<><div className="card-sub" style={{marginTop:10}}>{agentEvents.length} events · sorted newest first · lifecycle metadata only</div><table className="table"><thead><tr><th>Time</th><th>Event</th><th>Summary</th><th>Workspace</th></tr></thead><tbody>{agentEvents.map(event=><tr key={event.id}><td>{new Date(event.occurredAt).toLocaleString()}</td><td><span className="tag">{event.type}</span></td><td>{event.summary}</td><td>{event.workspaceId}</td></tr>)}</tbody></table></>:<div className="empty">No agent events loaded. Enter the token and load the local agent history.</div>}
   <p className="card-sub">The token is held in this page&apos;s memory and is not saved. Agent history is stored in a local JSONL file with restricted file permissions; it is not tamper-proof or a server-authoritative audit.</p>
  </section>
  <section className="card" style={{marginTop:15}}><div className="mini-row"><span style={{display:"flex",gap:9,fontSize:11}}><ShieldCheck size={16} color="#80e0c1"/> Data provenance</span><span className="tag">Local-only</span></div><p className="card-sub" style={{lineHeight:1.7}}>Neither ledger provides multi-user identity, immutable retention, cryptographically signed approvals or compliance certification.</p></section>
 </div>;
}
