"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert, RotateCcw, ShieldCheck, Terminal } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { evaluateNetworkPolicy, type NetworkPolicySet, type NetworkProtocol, type NetworkPolicyResult } from "@core/network/policies";
import { NetworkPolicySetSchema } from "@core/schemas/policies.schema";

const demoPolicy:NetworkPolicySet={
 routeTable:{id:"rt-private-app",routes:[
  {destinationCidr:"0.0.0.0/0",targetId:"igw-edge",targetType:"internet-gateway"},
  {destinationCidr:"10.0.0.0/16",targetId:"local-vpc",targetType:"local"}
 ]},
 sourceAcl:{id:"acl-public-subnet",ingress:[],egress:[
  {ruleNumber:100,action:"allow",protocol:"tcp",cidr:"10.0.0.0/16",portRange:{from:443,to:443}},
  {ruleNumber:110,action:"allow",protocol:"tcp",cidr:"10.0.0.0/16",portRange:{from:1024,to:65535}}
 ]},
 destinationAcl:{id:"acl-private-subnet",ingress:[
  {ruleNumber:100,action:"allow",protocol:"tcp",cidr:"10.0.0.0/16",portRange:{from:443,to:443}},
  {ruleNumber:110,action:"allow",protocol:"tcp",cidr:"10.0.0.0/16",portRange:{from:1024,to:65535}}
 ],egress:[]},
 sourceSecurityGroup:{id:"sg-client",ingress:[],egress:[
  {action:"allow",protocol:"tcp",cidr:"10.0.0.0/16",portRange:{from:443,to:443}}
 ]},
 destinationSecurityGroup:{id:"sg-api",ingress:[
  {action:"allow",protocol:"tcp",cidr:"10.0.0.0/16",portRange:{from:443,to:443}}
 ],egress:[]}
};
const pretty=(value:unknown)=>JSON.stringify(value,null,2);

export function NetworkPolicyLabPage(){
 const [sourceIp,setSourceIp]=useState("10.0.1.10");
 const [destinationIp,setDestinationIp]=useState("10.0.2.20");
 const [protocol,setProtocol]=useState<NetworkProtocol>("tcp");
 const [port,setPort]=useState("443");
 const [policyJson,setPolicyJson]=useState(pretty(demoPolicy));
 const [result,setResult]=useState<NetworkPolicyResult|null>(null);
 const [error,setError]=useState("");
 function evaluate(){
  setError("");
  let parsedJson:unknown;
  try{parsedJson=JSON.parse(policyJson);}catch{setResult(null);setError("Policy configuration is not valid JSON. Check commas, quotes and braces.");return;}
  const parsed=NetworkPolicySetSchema.safeParse(parsedJson);
  if(!parsed.success){setResult(null);setError(parsed.error.issues.slice(0,4).map(issue=>issue.path.join(".")+": "+issue.message).join("\n"));return;}
  const flow={sourceIp,destinationIp,protocol,...(protocol==="icmp"?{}:{destinationPort:Number(port)})};
  const evaluated=evaluateNetworkPolicy(flow,parsed.data);
  setResult(evaluated);
 }
 function reset(){setPolicyJson(pretty(demoPolicy));setResult(null);setError("");}
 return <div className="page">
  <PageHeader eyebrow="Engineering / network security" title="Network Policy Lab" description="Trace a new IPv4 connection through route selection, ordered network ACLs and stateful security-group permissions." action={<span className="tag">Deterministic policy engine</span>}/>
  <div className="two-col">
   <section className="card">
    <div className="section-row"><div><div className="card-title">Connection request</div><div className="card-sub">Define the source and destination flow to test</div></div><Terminal size={17} color="#80e0c1"/></div>
    <div className="two-col">
     <div><label className="field-label" htmlFor="policy-source-ip">Source IPv4</label><input id="policy-source-ip" className="field" value={sourceIp} onChange={event=>setSourceIp(event.target.value)} /></div>
     <div><label className="field-label" htmlFor="policy-destination-ip">Destination IPv4</label><input id="policy-destination-ip" className="field" value={destinationIp} onChange={event=>setDestinationIp(event.target.value)} /></div>
    </div>
    <div className="two-col" style={{marginTop:13}}>
     <div><label className="field-label" htmlFor="policy-protocol">Protocol</label><select id="policy-protocol" className="field" value={protocol} onChange={event=>setProtocol(event.target.value as NetworkProtocol)}><option value="tcp">TCP</option><option value="udp">UDP</option><option value="icmp">ICMP</option></select></div>
     <div><label className="field-label" htmlFor="policy-port">Destination port</label><input id="policy-port" className="field" type="number" min="1" max="65535" disabled={protocol==="icmp"} value={port} onChange={event=>setPort(event.target.value)} /></div>
    </div>
    <div style={{display:"flex",gap:9,marginTop:17,flexWrap:"wrap"}}>
     <button className="btn btn-primary" onClick={evaluate}><ShieldCheck size={14}/> Evaluate connection</button>
     <button className="btn btn-secondary" onClick={reset}><RotateCcw size={13}/> Reset example</button>
    </div>
    <div className="card-sub" style={{marginTop:12}}>The lab runs locally in your browser. No packets are sent and no cloud account is accessed.</div>
   </section>
   <section className="card">
    <div className="section-row"><div><div className="card-title">Evaluation result</div><div className="card-sub">Explainable decision and control-by-control trace</div></div>{result&&<span className={result.allowed?"status":"status warn"}>{result.allowed?"Allowed":"Denied"}</span>}</div>
    {!result&&!error?<div className="empty">Run an evaluation to see the selected route and each policy decision.</div>:null}
    {error&&<div role="alert" className="card" style={{borderColor:"#9d5948",color:"#f0ad9c",whiteSpace:"pre-wrap",fontSize:11}}>{error}</div>}
    {result&&<div>
     <div style={{display:"flex",alignItems:"center",gap:10,margin:"15px 0"}}>
      {result.allowed?<CheckCircle2 size={27} color="#80e0c1"/>:<CircleAlert size={27} color="#efbd79"/>}
      <div><div style={{fontSize:16,fontWeight:800}}>{result.allowed?"Connection permitted":"Connection blocked"}</div><div className="card-sub">{result.reason}</div></div>
     </div>
     {result.selectedRoute&&<div className="mini-row" style={{padding:"11px 0",borderTop:"1px solid #283648",borderBottom:"1px solid #283648"}}><div><div className="mini-main">Selected route</div><div className="mini-meta">{result.selectedRoute.destinationCidr} → {result.selectedRoute.targetType}</div></div><span className="tag">{result.selectedRoute.targetId}</span></div>}
     <div className="mini-list" style={{marginTop:16}}>
      {result.trace.map((step,index)=><div className="mini-row" key={step.control}>
       <div style={{display:"flex",alignItems:"center",gap:9}}>
        <span className="tag">{index+1}</span><div><div className="mini-main">{step.control.replaceAll("-"," ")}</div><div className="mini-meta">{step.policyId}{step.rule?" · rule "+step.rule:""} · {step.detail}</div></div>
       </div>
       <span className={step.decision==="allow"?"status":"status warn"}>{step.decision}</span>
      </div>)}
     </div>
    </div>}
   </section>
  </div>
  <section className="card" style={{marginTop:15}}>
   <div className="section-row"><div><div className="card-title">Policy configuration</div><div className="card-sub">Edit route table, source/destination ACLs and security groups as JSON</div></div><span className="tag">Validated before execution</span></div>
   <label className="field-label" htmlFor="policy-json">Network policy set</label>
   <textarea id="policy-json" className="field" spellCheck={false} value={policyJson} onChange={event=>setPolicyJson(event.target.value)} style={{minHeight:380,fontFamily:"ui-monospace, SFMono-Regular, Menlo, monospace",fontSize:11,lineHeight:1.55,resize:"vertical"}} />
   <div className="card-sub" style={{marginTop:10}}>Evaluation order: longest-prefix route → source subnet egress ACL → source security-group egress → destination security-group ingress → destination subnet ingress ACL. NACL rules are evaluated by ascending rule number; unmatched traffic is denied.</div>
  </section>
  <section className="card" style={{marginTop:15}}>
   <div className="card-title">Model boundaries</div>
   <div className="mini-list" style={{marginTop:12}}>
    {["IPv4 route selection uses longest-prefix matching and reports blackhole targets.","Network ACLs are ordered and stateless; both source egress and destination ingress are checked.","Security groups are stateful; this evaluator checks permissions for a new connection in both directions.","NAT address translation, ephemeral return-port state, ICMP type/code matching, IPv6 and provider-specific control-plane behaviour are not emulated yet."].map(item=><div className="mini-row" key={item}><span className="mini-main" style={{fontWeight:400}}>{item}</span><ArrowRight size={13} color="#80e0c1"/></div>)}
   </div>
  </section>
 </div>;
}
