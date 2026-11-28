"use client";

import { useState } from "react";
import { Download, Network, Split } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { downloadJson } from "@/lib/files/download-json";
import { getIPv4CidrSummary, splitIPv4Cidr, type SubnetPlan } from "@core/network/subnet-planner";

export function SubnetPlannerPage(){
 const [parentCidr,setParentCidr]=useState("10.20.0.0/16");
 const [targetPrefix,setTargetPrefix]=useState("24");
 const [plan,setPlan]=useState<SubnetPlan|null>(null);
 const [error,setError]=useState("");
 function generate(){
  try{
   const next=splitIPv4Cidr(parentCidr,Number(targetPrefix),256);
   setPlan(next);setError("");
  }catch(cause){setPlan(null);setError(cause instanceof Error?cause.message:"Unable to generate subnet plan.");}
 }
 const summary=(()=>{try{return getIPv4CidrSummary(parentCidr);}catch{return null;}})();
 return <div className="page">
  <PageHeader eyebrow="Engineering / IP address management" title="Subnet Planner" description="Plan IPv4 subnet boundaries, address capacity and aligned CIDR allocations before connecting infrastructure." action={<span className="tag">IPv4 CIDR tools</span>}/>
  <section className="card">
   <div className="section-row"><div><div className="card-title">Address allocation</div><div className="card-sub">Choose a parent network and the prefix length for each child subnet</div></div><Network size={18} color="#80e0c1"/></div>
   <div className="two-col">
    <div><label className="field-label" htmlFor="subnet-parent">Parent CIDR</label><input id="subnet-parent" className="field" value={parentCidr} onChange={event=>setParentCidr(event.target.value)} placeholder="10.20.0.0/16"/></div>
    <div><label className="field-label" htmlFor="subnet-prefix">Child prefix</label><select id="subnet-prefix" className="field" value={targetPrefix} onChange={event=>setTargetPrefix(event.target.value)}>{Array.from({length:33},(_,prefix)=>prefix).filter(prefix=>prefix>=8).map(prefix=><option key={prefix} value={prefix}>/{prefix} · {2**(32-prefix)} addresses</option>)}</select></div>
   </div>
   <div style={{display:"flex",gap:9,marginTop:16,flexWrap:"wrap"}}><button className="btn btn-primary" onClick={generate}><Split size={14}/> Generate subnet plan</button>{plan&&<button className="btn" onClick={()=>downloadJson(plan,"infrasim-subnet-plan.json")}><Download size={13}/> Export plan</button>}</div>
   {error&&<div role="alert" className="card" style={{marginTop:14,borderColor:"#9d5948",color:"#f0ad9c",fontSize:11}}>{error}</div>}
  </section>
  {summary&&<div className="stat-grid" style={{marginTop:15}}>
   <div className="card"><div className="stat-label">Network address</div><div className="stat-value">{summary.networkAddress}</div></div>
   <div className="card"><div className="stat-label">Usable address count</div><div className="stat-value">{summary.usableAddressCount.toLocaleString()}</div></div>
   <div className="card"><div className="stat-label">First usable</div><div className="stat-value">{summary.firstUsableAddress}</div></div>
   <div className="card"><div className="stat-label">Last usable</div><div className="stat-value">{summary.lastUsableAddress}</div></div>
  </div>}
  {plan&&<section className="card" style={{marginTop:15}}>
   <div className="section-row"><div><div className="card-title">Generated allocations</div><div className="card-sub">{plan.parentCidr} split into {plan.subnetCount} aligned /{plan.targetPrefix} subnets</div></div><span className="tag">Max 256 per operation</span></div>
   <div style={{overflowX:"auto"}}>
    <table className="table"><thead><tr><th>Subnet</th><th>Network</th><th>First usable</th><th>Last usable</th><th>Broadcast</th><th>Usable IPs</th></tr></thead>
     <tbody>{plan.subnets.map((subnet,index)=><tr key={subnet.cidr}><td><span className="tag">{String(index+1).padStart(2,"0")}</span> <strong>{subnet.cidr}</strong></td><td>{subnet.networkAddress}</td><td>{subnet.firstUsableAddress}</td><td>{subnet.lastUsableAddress}</td><td>{subnet.broadcastAddress}</td><td>{subnet.usableAddressCount.toLocaleString()}</td></tr>)}</tbody>
    </table>
   </div>
  </section>}
  <section className="card" style={{marginTop:15}}>
   <div className="card-title">Allocation rules and limits</div>
   <div className="mini-list" style={{marginTop:12}}>
    {["Child subnets are aligned to the parent network and do not overlap.","/31 networks expose both addresses for point-to-point links; /32 represents one host route.","The planner caps each generated result at 256 child subnets to keep browser rendering responsive.","This tool plans IPv4 ranges only. It does not reserve addresses in a cloud account or modify route tables."].map(item=><div className="mini-row" key={item}><span className="mini-main" style={{fontWeight:400}}>{item}</span></div>)}
   </div>
  </section>
 </div>;
}
