"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { AgentError, AGENT_URL, createAgentClient, type AgentFile, type AgentJob, type AgentCapabilities } from "./agent-client";
import { defaultPlanPolicies, evaluateTerraformPlan, type PolicyResult } from "@core/governance/plan-policy";
import { appendAuditEvent } from "@/lib/audit/audit-log";
import { loadPlanPolicies } from "@/lib/governance/policy-store";
import { buildSupportDiagnostics } from "./support-diagnostics";
import {
  DEFAULT_WORKSPACE_ID,
  STARTER_CONFIGURATION,
  WORKSPACE_ID_PATTERN,
  type TerraformTerraformActionId,
  type TerraformPlanMode,
} from "./model";
import {
  AgentConnectionPanel,
  ExecutionPreflightNotice,
  ExecutionSafetyNotice,
  TerraformExecutionPipeline,
  TerraformFileEditor,
  TerraformJobHistory,
  TerraformPlanReview,
} from "./components";
export function TerraformExecutionPage() {
 const [token, setToken] = useState("");
 const [workspaceId, setWorkspaceId] = useState(DEFAULT_WORKSPACE_ID);
 const [workspaceInput, setWorkspaceInput] = useState(DEFAULT_WORKSPACE_ID);
 const [tokenInput, setTokenInput] = useState("");
 const [connected, setConnected] = useState(false);
 const [agentCapabilities, setAgentCapabilities] = useState<AgentCapabilities | null>(null);
 const [terraformVersion, setTerraformVersion] = useState<string | null>(null);
 const [checkingTerraform, setCheckingTerraform] = useState(false);
 const [connecting, setConnecting] = useState(false);
 const [message, setMessage] = useState("");
 const [error, setError] = useState("");
 const [source, setSource] = useState(STARTER_CONFIGURATION);
 const [activeFile, setActiveFile] = useState("main.tf");
 const [newFileName, setNewFileName] = useState("");
 const [workspaceRevision, setWorkspaceRevision] = useState<number | null>(null);
 const [sourceDirty, setSourceDirty] = useState(false);
 const [loadingFile, setLoadingFile] = useState(false);
 const [files, setFiles] = useState<AgentFile[]>([]);
 const [job, setJob] = useState<AgentJob | null>(null);
 const [activeJobId, setActiveJobId] = useState<string | null>(null);
 const [recentJobs, setRecentJobs] = useState<Array<Omit<AgentJob, "output"> & {outputPreview:string}>>([]);
 const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
 const [plan, setPlan] = useState<Record<string, unknown> | null>(null);
 const [planSha, setPlanSha] = useState("");
 const [planMode, setPlanMode] = useState<TerraformPlanMode>("normal");
 const [policyResult, setPolicyResult] = useState<PolicyResult | null>(null);
 const [policies, setPolicies] = useState(defaultPlanPolicies);
 useEffect(() => { setPolicies(loadPlanPolicies()); }, []);
 const [busy, setBusy] = useState(false);
 const [approval, setApproval] = useState(false);
 const [destroyApproval, setDestroyApproval] = useState(false);
 const [destroyConfirmOpen, setDestroyConfirmOpen] = useState(false);
 const [activeAction, setActiveAction] = useState<ActionId>("init");
 const [completed, setCompleted] = useState<ActionId[]>([]);
 const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
 const client = useMemo(() => token ? createAgentClient(token) : null, [token]);

 const checkTerraform = useCallback(async () => {
  if (!token) {
   setError("Connect to the local agent before checking the Terraform CLI.");
   return;
  }
  setCheckingTerraform(true);
  setError("");
  try {
   const result = await createAgentClient(token).terraformVersion();
   if (!result.installed || !result.version) {
    setTerraformVersion(null);
    setError(result.detail);
   } else {
    setTerraformVersion(result.version);
    setMessage("Terraform " + result.version + " is available to the local agent.");
   }
  } catch (reason) {
   setTerraformVersion(null);
   setError(reason instanceof Error ? reason.message : "Could not check the Terraform CLI.");
  } finally {
   setCheckingTerraform(false);
  }
 }, [token]);

 const connect = useCallback(async (candidate: string) => {
  if (!candidate.trim()) { setError("Enter the bearer token printed when the local agent starts."); return; }
  const selectedWorkspace = workspaceInput.trim();
  if (!WORKSPACE_ID_PATTERN.test(selectedWorkspace)) { setError("Workspace ID must be 1–64 letters, numbers, underscores or hyphens, and begin with a letter or number."); return; }
  setConnecting(true); setError(""); setMessage("");
  try {
   const api = createAgentClient(candidate.trim());
   const health = await api.health();
   await api.createWorkspace(selectedWorkspace);
   const existingMain = await api.readFile(selectedWorkspace, "main.tf");
   if (existingMain) { setSource(existingMain.content); setWorkspaceRevision(existingMain.revision); setSourceDirty(false); }
   else { const initial = await api.saveFile(selectedWorkspace, "main.tf", source, 0); setSource(initial ? initial.file.name === "main.tf" ? source : STARTER : source); setWorkspaceRevision(initial.revision); setSourceDirty(false); }
   setActiveFile("main.tf");
   const list = await api.listFiles(selectedWorkspace);
   setWorkspaceRevision(list.revision);
   const jobHistory = await api.listJobs(selectedWorkspace);
   setAgentCapabilities(health.capabilities ?? null); setTerraformVersion(null); setWorkspaceId(selectedWorkspace); setToken(candidate.trim()); setTokenInput(candidate.trim()); setFiles(list.files); setRecentJobs(jobHistory.jobs); appendAuditEvent({type:"workspace.created",actor:"local-user",workspaceId:selectedWorkspace,summary:"Connected local Terraform workspace"});
   if (!existingMain) appendAuditEvent({type:"configuration.saved",actor:"local-user",workspaceId:selectedWorkspace,summary:"Saved initial main.tf configuration"});
   setCompleted([]); setPlan(null); setPlanSha(""); setPlanMode("normal"); setPolicyResult(null); setJob(null); setApproval(false); setDestroyApproval(false); setDestroyConfirmOpen(false);
   setConnected(true); setMessage("Connected to the local Terraform agent. Workspace is ready.");
  } catch (reason) { setError(reason instanceof Error ? reason.message : "Connection failed"); setConnected(false); }
  finally { setConnecting(false); }
 }, [source, workspaceInput]);

 useEffect(() => () => { if (pollRef.current) clearTimeout(pollRef.current); }, []);

 const invalidatePlan = useCallback(() => {
  setPlan(null); setPlanSha(""); setPlanMode("normal"); setPolicyResult(null);
  setApproval(false); setDestroyApproval(false); setDestroyConfirmOpen(false); setCompleted([]);
 }, []);

 const save = useCallback(async () => {
  if (!client) return;
  setBusy(true); setError(""); setMessage("");
  try {
   const response = await client.saveFile(workspaceId, activeFile, source, workspaceRevision ?? 0);
   setFiles(response.files); setWorkspaceRevision(response.revision); setSourceDirty(false);
   appendAuditEvent({type:"configuration.saved",actor:"local-user",workspaceId,summary:"Saved "+activeFile});
   invalidatePlan();
   setMessage(activeFile+" saved. Run fmt/init, validate and create a fresh plan.");
  } catch (reason) {
   setError(reason instanceof Error ? reason.message : "Could not save Terraform file");
  } finally { setBusy(false); }
 }, [client, activeFile, source, workspaceId, workspaceRevision, invalidatePlan]);

 const selectFile = useCallback(async (name: string) => {
  if (!client || busy || loadingFile) return;
  if (sourceDirty && !window.confirm("Discard unsaved changes to "+activeFile+" and open "+name+"?")) return;
  setLoadingFile(true); setError(""); setMessage("");
  try {
   const loaded = await client.readFile(workspaceId, name);
   if (!loaded) throw new Error("The selected Terraform file no longer exists. Refresh the file list.");
   setActiveFile(name); setSource(loaded.content); setWorkspaceRevision(loaded.revision); setSourceDirty(false);
  } catch (reason) {
   setError(reason instanceof Error ? reason.message : "Could not load Terraform file");
  } finally { setLoadingFile(false); }
 }, [client, busy, loadingFile, sourceDirty, activeFile, workspaceId]);


 const refreshWorkspace = useCallback(async () => {
  if (!client || busy || loadingFile) return;
  setLoadingFile(true); setError(""); setMessage("");
  try {
   const listing = await client.listFiles(workspaceId);
   if (sourceDirty && !window.confirm("Reload from the local workspace and discard unsaved editor changes?")) return;
   const selected = await client.readFile(workspaceId, activeFile);
   if (!selected) {
    setFiles(listing.files);
    const fallback = await client.readFile(workspaceId, "main.tf");
    if (fallback) {
     setActiveFile("main.tf"); setSource(fallback.content); setWorkspaceRevision(fallback.revision);
     setSourceDirty(false); setMessage("The selected file was missing; main.tf was reloaded.");
    } else {
     setError("The selected file no longer exists and main.tf could not be found.");
    }
    return;
   }
   setFiles(listing.files); setActiveFile(selected.name); setSource(selected.content);
   setWorkspaceRevision(selected.revision); setSourceDirty(false);
   setMessage("Workspace files refreshed from the local agent.");
  } catch (reason) {
   setError(reason instanceof Error ? reason.message : "Could not refresh local workspace");
  } finally { setLoadingFile(false); }
 }, [client, busy, loadingFile, workspaceId, activeFile, sourceDirty]);

 const addFile = useCallback(async () => {
  if (!client) return;
  const name = newFileName.trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,95}\\.tf$/.test(name) || name.includes("..")) {
   setError("Use a simple Terraform filename ending in .tf, for example variables.tf or network.tf.");
   return;
  }
  if (files.some(file => file.name === name)) { setError("That Terraform file already exists."); return; }
  if (sourceDirty && !window.confirm("Discard unsaved changes to "+activeFile+" before creating a file?")) return;
  setBusy(true); setError(""); setMessage("");
  try {
   const response = await client.saveFile(workspaceId, name, "# "+name+"\\n", workspaceRevision ?? 0);
   setFiles(response.files); setWorkspaceRevision(response.revision); setActiveFile(name); setSource("# "+name+"\\n"); setSourceDirty(false); setNewFileName("");
   invalidatePlan(); setMessage(name+" created. Add your Terraform configuration and save it.");
  } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create Terraform file"); }
  finally { setBusy(false); }
 }, [client, newFileName, files, sourceDirty, activeFile, workspaceId, workspaceRevision, invalidatePlan]);

 const runAction = useCallback(async (action: ActionId, sha?: string, approved?: boolean, destroyApproved?: boolean) => {
  if (!client) return;
  if (pollRef.current) clearTimeout(pollRef.current);
  setBusy(true); setError(""); setMessage(""); setActiveAction(action);
  try {
   const started = await client.startJob(workspaceId, action, sha, approved, destroyApproved);
   setActiveJobId(started.jobId);
   setMessage(`${action} started. Waiting for the local Terraform process…`);
   const poll = async () => {
    try {
     const current = await client.getJob(started.jobId); setJob(current); setRecentJobs((await client.listJobs(workspaceId)).jobs);
     if (current.status === "running") { pollRef.current = setTimeout(poll, 1000); return; }
     setBusy(false); setActiveJobId(null);
     if (current.status === "cancelled") { setMessage(`${action} was cancelled. Review the partial output before retrying.`); setCompleted(previous => previous.filter(step => step !== action)); return; }
     if (current.status === "failed") { setError(`${action} failed (exit ${current.exitCode ?? "unknown"}). Review the command output below and rerun after correcting the issue.`); setCompleted(previous => previous.filter(step => step !== action)); return; }
     setCompleted(previous => {
      const order: ActionId[] = ["fmt","init","validate","plan","show","apply","destroy-plan","show-destroy","apply-destroy"];
      return Array.from(new Set([...previous.filter(step => order.indexOf(step) < order.indexOf(action)), action]));
     });
     setMessage(`${action} completed successfully.`);
     const auditTypes: Partial<Record<ActionId, "terraform.init"|"terraform.validate"|"terraform.plan"|"terraform.plan_reviewed"|"terraform.apply"|"terraform.destroy">> = {init:"terraform.init",validate:"terraform.validate",plan:"terraform.plan",show:"terraform.plan_reviewed","show-destroy":"terraform.plan_reviewed",apply:"terraform.apply","apply-destroy":"terraform.destroy"};
     const auditType = auditTypes[action];
     if (auditType) appendAuditEvent({type:auditType,actor:"local-user",workspaceId,summary:`Terraform ${action} completed`,metadata:current.planSha256?{planSha256:current.planSha256}:undefined});
     if ((action === "plan" || action === "destroy-plan") && current.planSha256) {
      setPlanSha(current.planSha256);
      setPlanMode(action === "destroy-plan" ? "destroy" : "normal");
      setPlan(null); setPolicyResult(null); setApproval(false); setDestroyApproval(false);
     }
     if (action === "show" || action === "show-destroy") {
      try {
       const parsed = JSON.parse(current.output) as Record<string, unknown>;
       setPlan(parsed);
       const changes = Array.isArray(parsed.resource_changes) ? parsed.resource_changes as Array<{address:string;type:string;change?:{actions?:string[];after?:unknown}}> : [];
       const inspectingDestroy = action === "show-destroy";
       const activePolicies = inspectingDestroy ? policies.map(policy => policy.id === "deny-destroy" ? {...policy, enabled:false} : policy) : policies;
       setPolicyResult(evaluateTerraformPlan(changes.map(item=>({address:item.address,type:item.type,actions:item.change?.actions ?? [],after:item.change?.after})), activePolicies));
       setApproval(false);
      } catch { setError("Terraform show returned output that could not be parsed as JSON."); setPlan(null); }
     }
     if (action === "apply" || action === "apply-destroy") { setPlan(null); setPlanSha(""); setPlanMode("normal"); setPolicyResult(null); setApproval(false); setDestroyApproval(false); }
    } catch (reason) { setBusy(false); setError(reason instanceof Error ? reason.message : "Could not read job status"); }
   };
   await poll();
  } catch (reason) { setBusy(false); setActiveJobId(null); setError(reason instanceof Error ? reason.message : "Could not start Terraform job"); }
 }, [client, policies, workspaceId]);


 const cancelActiveJob = useCallback(async () => {
  if (!client || !activeJobId || !busy) return;
  setError(""); setMessage("Cancellation requested. Waiting for the local process to stop…");
  try {
   await client.cancelJob(activeJobId);
   if (pollRef.current) clearTimeout(pollRef.current);
   const poll = async () => {
    try {
     const current = await client.getJob(activeJobId); setJob(current);
     setRecentJobs((await client.listJobs(workspaceId)).jobs);
     if (current.status === "running") { pollRef.current = setTimeout(poll, 500); return; }
     setBusy(false); setActiveJobId(null);
     if (current.status === "cancelled") setMessage("Terraform job cancelled. Review the partial output before retrying.");
     else setMessage("Job finished before cancellation completed.");
    } catch (reason) { setBusy(false); setActiveJobId(null); setError(reason instanceof Error ? reason.message : "Could not confirm job cancellation"); }
   };
   await poll();
  } catch (reason) {
   if (reason instanceof AgentError && reason.status === 409) {
    try {
     const current = await client.getJob(activeJobId);
     setJob(current); setRecentJobs((await client.listJobs(workspaceId)).jobs);
     if (current.status !== "running") {
      setBusy(false); setActiveJobId(null);
      if (current.status === "succeeded") setMessage("Job completed before cancellation reached the agent.");
      else if (current.status === "failed") setError("Job failed before cancellation completed. Review the command output.");
      else setMessage("Job is no longer running.");
      return;
     }
    } catch {
     // Fall through to the original cancellation error when status cannot be reconciled.
    }
   }
   setError(reason instanceof Error ? reason.message : "Could not cancel Terraform job");
   setBusy(false); setActiveJobId(null);
  }
 }, [client, activeJobId, busy, workspaceId]);

 const resources = Array.isArray(plan?.resource_changes) ? plan.resource_changes as Array<{address?:string;type?:string;change?:{actions?:string[]}}> : [];
 const counts = resources.reduce((acc, item) => {
  const actions = item.change?.actions ?? [];
  if (actions.length === 1 && actions[0] === "create") acc.add += 1;
  else if (actions.length === 1 && actions[0] === "delete") acc.destroy += 1;
  else if (actions.includes("delete") && actions.includes("create")) acc.replace += 1;
  else if (actions.includes("update")) acc.update += 1;
  return acc;
 }, { add: 0, destroy: 0, update: 0, replace: 0 });
 const canValidate = completed.includes("init");
 const canPlan = completed.includes("validate");
 const canShow = !!planSha && completed.includes("plan");
 const canShowDestroy = !!planSha && completed.includes("destroy-plan");
 const canApply = !sourceDirty && !busy && !!plan && !!planSha && planMode === "normal" && completed.includes("show") && !!policyResult?.allowed;
 const canApplyDestroy = !sourceDirty && !busy && !!plan && !!planSha && planMode === "destroy" && completed.includes("show-destroy") && !!policyResult?.allowed;

 const exportDiagnostics = useCallback(() => {
  const bundle = buildSupportDiagnostics({
   exportedAt: new Date().toISOString(),
   agentUrl: AGENT_URL,
   connected,
   workspaceId,
   agentCapabilities,
   workspaceRevision,
   files,
   recentJobs,
   activeOperation: busy ? { action: activeAction, running: true } : null,
  });
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "infrasim-support-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json";
  anchor.click();
  URL.revokeObjectURL(url);
  appendAuditEvent({ type: "support.bundle_exported", actor: "local-user", workspaceId, summary: "Exported a privacy-filtered execution diagnostics bundle" });
  setMessage("Privacy-filtered support bundle downloaded. Terraform source, credentials, plans, state and command output were excluded.");
 }, [connected, workspaceId, agentCapabilities, workspaceRevision, files, recentJobs, busy, activeAction]);

 const disconnect = useCallback(() => {
  if (pollRef.current) clearTimeout(pollRef.current);
  pollRef.current = null;
  setBusy(false);
  setConnected(false);
  setToken("");
  setTokenInput("");
  setActiveJobId(null);
  setFiles([]);
  setRecentJobs([]);
  setJob(null);
  setPlan(null);
  setPlanSha("");
  setPlanMode("normal");
  setPolicyResult(null);
  setCompleted([]);
  setApproval(false);
  setDestroyApproval(false);
  setDestroyConfirmOpen(false);
 }, []);

 const handleSourceChange = useCallback((value: string) => {
  setSource(value);
  setSourceDirty(true);
 }, []);

 const handleResetSample = useCallback(() => {
  setSource(activeFile === "main.tf" ? STARTER_CONFIGURATION : "# " + activeFile + "\\n");
  setSourceDirty(true);
 }, [activeFile]);

 const handleCopySource = useCallback(() => {
  void navigator.clipboard?.writeText(source);
 }, [source]);

 return <div className="page">
  <PageHeader
   eyebrow="Engineering / Terraform"
   title="Terraform execution"
   description="Build a Terraform workspace, run the real CLI locally, inspect every proposed change, then explicitly approve a saved plan."
   action={<span className="tag">Local execution · Preview</span>}
  />
  <ExecutionPreflightNotice />
  <AgentConnectionPanel
   connected={connected}
   connecting={connecting}
   checkingTerraform={checkingTerraform}
   terraformVersion={terraformVersion}
   agentCapabilities={agentCapabilities}
   workspaceId={workspaceId}
   workspaceInput={workspaceInput}
   tokenInput={tokenInput}
   agentUrl={AGENT_URL}
   onWorkspaceInputChange={setWorkspaceInput}
   onTokenInputChange={setTokenInput}
   onConnect={candidate => void connect(candidate)}
   onDisconnect={disconnect}
   onSave={() => void save()}
   onCheckTerraform={() => void checkTerraform()}
  />
  {error && (
   <div className="card" role="alert" style={{ marginBottom: 14, borderColor: "#70423d", color: "#f0a99a", fontSize: 11 }}>
    <AlertTriangle size={14} style={{ verticalAlign: "middle" }} /> {error}
   </div>
  )}
  {message && (
   <div className="card" role="status" style={{ marginBottom: 14, color: "#80e0c1", fontSize: 11 }}>
    <Check size={14} style={{ verticalAlign: "middle" }} /> {message}
   </div>
  )}
  <div className="two-col" style={{ alignItems: "start" }}>
   <TerraformFileEditor
    connected={connected}
    busy={busy}
    loadingFile={loadingFile}
    sourceDirty={sourceDirty}
    files={files}
    activeFile={activeFile}
    source={source}
    newFileName={newFileName}
    onSelectFile={name => void selectFile(name)}
    onRefresh={() => void refreshWorkspace()}
    onCopy={handleCopySource}
    onReset={handleResetSample}
    onSourceChange={handleSourceChange}
    onSave={() => connected ? void save() : void connect(tokenInput)}
    onNewFileNameChange={setNewFileName}
    onAddFile={() => void addFile()}
   />
   <div style={{ display: "grid", gap: 14 }}>
    <TerraformExecutionPipeline
     connected={connected}
     busy={busy}
     activeAction={activeAction}
     completed={completed}
     planSha={planSha}
     planMode={planMode}
     canValidate={canValidate}
     canPlan={canPlan}
     canShow={canShow}
     canShowDestroy={canShowDestroy}
     canApply={canApply}
     canApplyDestroy={canApplyDestroy}
     onRunAction={(action, sha) => void runAction(action, sha)}
     onRequestApply={() => setApproval(true)}
     onRequestDestroy={() => setDestroyConfirmOpen(true)}
    />
    <TerraformJobHistory
     recentJobs={recentJobs}
     selectedJobId={selectedJobId}
     job={job}
     busy={busy}
     activeJobId={activeJobId}
     onSelectJob={setSelectedJobId}
     onClearSelectedJob={() => setSelectedJobId(null)}
     onCancelJob={() => void cancelActiveJob()}
     onExportDiagnostics={exportDiagnostics}
    />
    <TerraformPlanReview
     hasPlan={!!plan}
     resources={resources}
     counts={counts}
     planMode={planMode}
     planSha={planSha}
     policyResult={policyResult}
     approval={approval}
     destroyConfirmOpen={destroyConfirmOpen}
     destroyApproval={destroyApproval}
     canApply={canApply}
     canApplyDestroy={canApplyDestroy}
     onApprovalChange={setApproval}
     onDestroyApprovalChange={setDestroyApproval}
     onApply={() => void runAction("apply", planSha, true)}
     onCancelApply={() => setApproval(false)}
     onApplyDestroy={() => void runAction("apply-destroy", planSha, true, true)}
     onCancelDestroy={() => { setDestroyConfirmOpen(false); setDestroyApproval(false); }}
    />
   </div>
  </div>
  <ExecutionSafetyNotice />
 </div>;
}
  <PageHeader eyebrow="Engineering / Terraform" title="Terraform execution" description="Build a Terraform workspace, run the real CLI locally, inspect every proposed change, then explicitly approve a saved plan." action={<span className="tag">Local execution · Preview</span>} />
  <div className="card" style={{ marginBottom: 15, borderColor: "#604b2e" }}>
   <div className="section-row"><div><div className="card-title">Before you connect</div><div className="card-sub">Terraform runs on this computer using the credentials available to the local agent.</div></div><AlertTriangle size={18} color="#efc17c"/></div>
   <div className="card-sub" style={{lineHeight:1.7,marginTop:9}}>Start with a disposable test account and least-privilege credentials. Check the active cloud identity and region in your terminal before planning. The starter file contains no provider or resources; add them deliberately. A successful init, validate or plan is not a security approval. Never paste access keys, secrets or production state into this editor.</div>
  </div>
  <div className="card" style={{ marginBottom: 15, borderColor: connected ? "#285b4c" : "#354052" }}>
   <div className="section-row"><div style={{ display: "flex", alignItems: "center", gap: 9 }}><span style={{ color: connected ? "#80e0c1" : "#8290a5" }}>{connected ? <Wifi size={18}/> : <WifiOff size={18}/>}</span><div><div className="card-title">Local execution agent</div><div className="card-sub">{connected ? "Agent authenticated · workspace in sync" : "Connect this browser to the agent running on your computer"}</div></div></div><span className="tag">{connected ? "Connected" : "Not connected"}</span></div>
   {connected && agentCapabilities && <div className="card-sub" style={{marginTop:10}}>Agent v3 capabilities: {Object.entries(agentCapabilities).filter(([,enabled])=>enabled).map(([key])=>key).join(" · ")}</div>}
   {connected && <div style={{display:"flex",alignItems:"center",gap:9,marginTop:10,flexWrap:"wrap"}}>
    <button className="btn" onClick={()=>void checkTerraform()} disabled={checkingTerraform||busy}><Terminal size={12}/>{checkingTerraform?"Checking Terraform…":"Check Terraform installation"}</button>
    <span className={terraformVersion?"status":"tag"}>{terraformVersion?"Terraform "+terraformVersion:"Terraform CLI not checked"}</span>
   </div>}
   {connected && agentCapabilities && <div className="card-sub" style={{marginTop:5}}>Unavailable in this agent: {Object.entries(agentCapabilities).filter(([,enabled])=>!enabled).map(([key])=>key).join(" · ") || "None"}</div> }
   {!connected ? <div className="two-col" style={{ alignItems: "end" }}>
    <div><label className="field-label" htmlFor="workspace-id">Local workspace ID</label><input id="workspace-id" className="field" value={workspaceInput} maxLength={64} onChange={event=>setWorkspaceInput(event.target.value)} placeholder="my-infrastructure"/><div className="card-sub" style={{marginTop:6}}>Separate IDs keep local Terraform directories independent.</div><label className="field-label" htmlFor="agent-token" style={{marginTop:12}}>Agent bearer token</label><input id="agent-token" className="field" type="password" autoComplete="off" value={tokenInput} onChange={e=>setTokenInput(e.target.value)} placeholder="Paste token printed by npm run agent"/><div className="card-sub" style={{ marginTop: 8 }}>The token stays in memory only; it is not saved to browser storage.</div></div>
    <button className="btn btn-primary" disabled={connecting} onClick={()=>connect(tokenInput)}>{connecting ? <LoaderCircle size={14}/> : <Wifi size={14}/>} Connect agent</button>
   </div> : <div style={{display:"flex",gap:9,alignItems:"center",flexWrap:"wrap"}}><span className="tag">{AGENT_URL}</span><span className="card-sub">Workspace: {workspaceId}</span><button className="btn" onClick={()=>{if(pollRef.current)clearTimeout(pollRef.current);pollRef.current=null;setBusy(false);setConnected(false);setToken("");setTokenInput("");setActiveJobId(null);setFiles([]);setRecentJobs([]);setJob(null);setPlan(null);setPlanSha("");setPlanMode("normal");setPolicyResult(null);setCompleted([]);setApproval(false);setDestroyApproval(false);setDestroyConfirmOpen(false);}}>Disconnect</button><button className="btn" onClick={save} disabled={busy}><Save size={13}/> Save configuration</button></div>}
   {!connected && <div className="card-sub" style={{ marginTop: 12, lineHeight: 1.7 }}>Start the agent in your repository terminal with <code>npm run agent</code>. For a hosted InfraSim domain, set <code>INFRASIM_AGENT_ORIGINS</code> on the local agent to include that exact site origin before connecting.</div>}
  </div>
  {error && <div className="card" role="alert" style={{ marginBottom: 14, borderColor: "#70423d", color: "#f0a99a", fontSize: 11 }}><AlertTriangle size={14} style={{ verticalAlign: "middle" }}/> {error}</div>}
  {message && <div className="card" role="status" style={{ marginBottom: 14, color: "#80e0c1", fontSize: 11 }}><Check size={14} style={{ verticalAlign: "middle" }}/> {message}</div>}
  <div className="two-col" style={{ alignItems: "start" }}>
   <section className="card">
    <div className="section-row"><div><div className="card-title">Configuration workspace</div><div className="card-sub">Edit a multi-file Terraform root module; save each file into the selected local workspace.</div></div><span className="tag">HCL · ${activeFile}</span><span className={sourceDirty?"status warn":"status"}>{sourceDirty?"Unsaved edits":"Saved"}</span></div>
    <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",margin:"12px 0"}}>
     <label className="card-sub" htmlFor="terraform-file-select">Open file</label>
     <select id="terraform-file-select" className="field" style={{maxWidth:260}} value={activeFile} disabled={!connected||busy||loadingFile} onChange={event=>void selectFile(event.target.value)}>
      {files.map(file=><option key={file.name} value={file.name}>{file.name}</option>)}
     </select>
     <span className="card-sub">{files.length} file{files.length===1?"":"s"}</span>
     <button className="btn" onClick={()=>void refreshWorkspace()} disabled={!connected||busy||loadingFile}><Wifi size={12}/> Refresh workspace</button>
     {loadingFile&&<span className="card-sub">Loading file…</span>}
    </div>
    <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:9}}>
     <span className="card-sub"><FileCode2 size={12} style={{verticalAlign:"middle"}}/> {activeFile} · {new TextEncoder().encode(source).length.toLocaleString()} bytes</span>
     <button className="btn" onClick={()=>navigator.clipboard?.writeText(source)}><Copy size={12}/> Copy</button>
     <button className="btn" onClick={()=>setSource(activeFile==="main.tf"?STARTER:"# "+activeFile+"\\n")} disabled={!connected||busy}>Reset sample</button>
    </div>
    <textarea aria-label={"Terraform "+activeFile+" editor"} spellCheck={false} className="field" value={source} onChange={event=>{setSource(event.target.value);setSourceDirty(true);}} style={{minHeight:380,resize:"vertical",fontFamily:"ui-monospace, SFMono-Regular, Menlo, monospace",fontSize:11,lineHeight:1.7,tabSize:2,whiteSpace:"pre"}}/>
    <div style={{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}}>
     <button className="btn btn-primary" onClick={connected?save:()=>connect(tokenInput)} disabled={busy||connecting||loadingFile}><Save size={13}/> Save {activeFile}</button>
     <div style={{display:"flex",gap:7,flex:1,minWidth:240}}>
      <input className="field" aria-label="New Terraform filename" placeholder="e.g. variables.tf" value={newFileName} maxLength={100} onChange={event=>setNewFileName(event.target.value)} disabled={!connected||busy}/>
      <button className="btn" onClick={()=>void addFile()} disabled={!connected||busy||!newFileName.trim()}>Add .tf file</button>
     </div>
    </div>
    <p className="card-sub" style={{marginTop:9}}>Only plain .tf files are accepted. Keep secrets and variable values out of source control; provider credentials remain in the local agent environment.</p>
   </section>
   <div style={{ display: "grid", gap: 14 }}>
    <section className="card">
     <div className="section-row"><div><div className="card-title">Execution pipeline</div><div className="card-sub">Prerequisites are enforced by the UI and local agent. Unsaved editor changes disable all infrastructure-mutating actions.</div></div><Terminal size={17} color="#80e0c1"/></div>
     <div style={{ display: "grid", gap: 8 }}>
      {ACTIONS.map(item=>{const done=completed.includes(item.id as ActionId);const current=activeAction===item.id && busy;const allowed=item.id==="fmt" || item.id==="init" ? true : item.id==="validate" ? canValidate : item.id==="plan" || item.id==="destroy-plan" ? canPlan : item.id==="show" ? canShow && planMode==="normal" : item.id==="show-destroy" ? canShowDestroy && planMode==="destroy" : item.id==="apply" ? canApply : item.id==="apply-destroy" ? canApplyDestroy : false;return <div key={item.id} style={{ display:"flex",alignItems:"center",gap:10,padding:"10px",border:"1px solid #263648",borderRadius:9,background:current?"#18283a":"#101923" }}><div style={{color:done?"#80e0c1":current?"#79a9ff":"#617187"}}>{done?<CircleCheck size={17}/>:current?<LoaderCircle size={17}/>:<Circle size={17}/>}</div><div style={{flex:1,minWidth:0}}><div style={{fontSize:11,fontWeight:700}}>{item.label}</div><div className="card-sub">{item.detail}</div></div><button className="btn" disabled={!connected || busy || !allowed} onClick={()=>item.id==="show"||item.id==="show-destroy"?runAction(item.id as ActionId,planSha):item.id==="apply"?setApproval(true):item.id==="apply-destroy"?setDestroyConfirmOpen(true):runAction(item.id as ActionId)}>{item.id==="apply"||item.id==="apply-destroy"?"Review":item.id==="show"||item.id==="show-destroy"?"Inspect":item.id==="fmt"?"Check formatting":item.id==="init"?"Run init":item.id==="validate"?"Validate":item.id==="destroy-plan"?"Plan destroy":"Create plan"}</button></div>})}
     </div>
     <div className="card-sub" style={{ marginTop: 12, lineHeight: 1.6 }}>Editing configuration marks the editor as unsaved. Saving uses the last server revision; if another browser or process has changed the workspace, the save is rejected so changes are not silently overwritten. Every successful save invalidates the current plan and resets prerequisites. Apply always uses the exact saved plan artifact, not a fresh implicit plan.</div>
    </section>
    <section className="card">
     <div className="section-row"><div><div className="card-title">Command output</div><div className="card-sub">Job output · refreshed once per second while running</div></div><div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}><button className="btn" onClick={exportDiagnostics}><Copy size={12}/> Export diagnostics</button>{busy&&activeJobId&&<button className="btn" onClick={()=>void cancelActiveJob()}><AlertTriangle size={12}/> Cancel job</button>}<Terminal size={16} color="#80e0c1"/></div></div>
     <div className="card-sub" style={{marginTop:9}}>Recent jobs in this workspace</div>
     {recentJobs.length ? <div className="mini-list">{recentJobs.slice(0,8).map(item=><button type="button" className="mini-row" key={item.id} aria-pressed={selectedJobId===item.id} onClick={()=>setSelectedJobId(item.id)} style={{textAlign:"left",background:selectedJobId===item.id?"#192b37":"transparent",border:selectedJobId===item.id?"1px solid #47766b":"1px solid transparent"}}><div style={{minWidth:0}}><div className="mini-main">{item.action} · <span className="mini-meta">{new Date(item.startedAt).toLocaleString()}</span></div><div className="mini-meta">Exit {item.exitCode ?? (item.status==="running"?"running":"—")} · {item.id.slice(0,12)}{item.planSha256?` · plan ${item.planSha256.slice(0,10)}`:""}</div><div className="mini-meta">{item.outputPreview ? "Output preview available" : item.status === "interrupted" || item.status === "unknown" ? "Recovered lifecycle metadata · output not retained" : "Output not retained in history"}</div></div><span className={item.status==="failed"?"status warn":item.status==="succeeded"?"status":"tag"}>{item.status}</span></button>)}</div> : <div className="empty" style={{marginTop:8}}>No previous jobs in this workspace.</div>}
     {selectedJobId && (()=>{const selected=recentJobs.find(item=>item.id===selectedJobId);return selected?<div className="card" style={{marginTop:10,padding:12,background:"#111c27"}}><div className="section-row"><div className="card-title">Selected run details</div><button className="btn" onClick={()=>setSelectedJobId(null)}>Clear</button></div><div className="two-col" style={{marginTop:8}}><div><div className="card-sub">Action / mode</div><div className="mini-main">{selected.action} · {selected.mode||"normal"}</div></div><div><div className="card-sub">Result</div><div className="mini-main">{selected.status} · exit {selected.exitCode??"—"}</div></div><div><div className="card-sub">Started</div><div className="mini-main">{new Date(selected.startedAt).toLocaleString()}</div></div><div><div className="card-sub">Finished</div><div className="mini-main">{selected.finishedAt?new Date(selected.finishedAt).toLocaleString():"Not finished"}</div></div></div>{selected.planSha256&&<><div className="card-sub" style={{marginTop:10}}>Saved plan SHA-256</div><code style={{fontSize:10,wordBreak:"break-all"}}>{selected.planSha256}</code></>}{!selected.outputPreview&&<div className="card-sub" style={{marginTop:10}}>This is recovered lifecycle metadata. Command output is intentionally not persisted across agent restarts.</div>}</div>:null})()}<pre aria-live="polite" style={{ background:"#080d14",border:"1px solid #253446",borderRadius:9,padding:13,minHeight:170,maxHeight:350,overflow:"auto",whiteSpace:"pre-wrap",wordBreak:"break-word",fontSize:10,lineHeight:1.6,color:"#b8c8da" }}>{job?.output || "No Terraform command has been run yet."}</pre>
     {job && <div className="card-sub" style={{ marginTop: 8 }}>Job {job.id} · {job.status} · exit {job.exitCode ?? "running"}</div>}


    </section>
    {plan && <section className="card">
     <div className="section-row"><div><div className="card-title">{planMode==="destroy"?"Reviewed destroy plan":"Reviewed execution plan"}</div><div className="card-sub">Resource actions parsed from the saved Terraform plan JSON{planMode === "destroy" ? " · explicit destroy plan" : ""}</div></div><ShieldCheck color="#80e0c1"/></div>
     <div className="three-col">{[{label:"Add",value:counts.add},{label:"Change",value:counts.update},{label:"Destroy",value:counts.destroy}].map(x=><div key={x.label} className="card" style={{padding:12}}><div className="card-sub">{x.label}</div><div className="stat-value" style={{fontSize:22,marginTop:6}}>{x.value}</div></div>)}</div>
     {counts.replace > 0 && <div className="card-sub" style={{marginTop:10}}>Replacement actions: {counts.replace}</div>}
     <div style={{ marginTop: 13, display:"grid",gap:7 }}>{resources.slice(0,30).map((r,i)=><div key={r.address||i} style={{display:"flex",justifyContent:"space-between",gap:12,fontSize:10,borderBottom:"1px solid #202b3a",padding:"8px 0"}}><code>{r.address||r.type||"Resource"}</code><span className="tag">{(r.change?.actions||[]).join(" → ")}</span></div>)}</div>
     {planSha && <div className="card-sub" style={{marginTop:12,wordBreak:"break-all"}}>Plan SHA-256: {planSha}</div>}
     {policyResult && <div style={{marginTop:14,padding:12,border:"1px solid "+(policyResult.allowed?"#285b4c":"#70423d"),borderRadius:9}}>
      <div className="mini-row"><strong style={{fontSize:11}}>Plan policy evaluation</strong><span className={policyResult.allowed?"status":"status warn"}>{policyResult.allowed?"Policy checks passed":"Apply blocked"}</span></div>
      <div className="card-sub">{policyResult.counts.critical} critical · {policyResult.counts.warning} warnings · {policyResult.counts.info} informational</div>
      {planMode === "destroy" && <p className="card-sub">The delete-protection rule is not treated as a violation for an explicitly generated destroy plan. Other critical policy findings still block execution, and a separate destruction approval is required.</p>}
      {policyResult.findings.map(finding=><div key={finding.id} style={{padding:"9px 0",borderBottom:"1px solid #202b3a"}}>
       <div className="mini-row"><strong style={{fontSize:10}}>{finding.title}</strong><span className={finding.severity==="critical"?"status warn":"tag"}>{finding.severity}</span></div>
       <p className="card-sub">{finding.message}</p><p className="card-sub">Remediation: {finding.remediation}</p>
      </div>)}
     </div>}
     <label style={{display:"flex",gap:9,alignItems:"center",fontSize:10,marginTop:14}}><input type="checkbox" checked={approval} onChange={e=>setApproval(e.target.checked)}/> I reviewed the resources, actions, account, and region in this exact plan.</label>
    </section>}
    {approval && canApply && <div className="card" style={{borderColor:"#795c34"}}><div style={{fontSize:12,fontWeight:700,color:"#efc17c"}}>Final apply confirmation</div><div className="card-sub" style={{lineHeight:1.6,marginTop:7}}>Applying changes real infrastructure and may incur charges or cause downtime. Confirm the AWS account, permissions, region, and plan before proceeding.</div><div style={{display:"flex",gap:8,marginTop:12}}><button className="btn btn-primary" onClick={()=>runAction("apply",planSha,true)} disabled={!approval || busy || sourceDirty || planMode!=="normal"}>Apply reviewed plan</button><button className="btn" onClick={()=>setApproval(false)}>Cancel</button></div></div>}
    {destroyConfirmOpen && canApplyDestroy && <div className="card" style={{borderColor:"#8a4a42"}}>
     <div style={{fontSize:12,fontWeight:700,color:"#f0a99a"}}>Destructive apply confirmation</div>
     <div className="card-sub" style={{lineHeight:1.6,marginTop:7}}>This applies a separately generated Terraform destroy plan. It will permanently remove infrastructure resources and may cause data loss or downtime. Confirm every target before proceeding.</div>
     <label style={{display:"flex",gap:9,alignItems:"center",fontSize:10,marginTop:12}}><input type="checkbox" checked={destroyApproval} onChange={event=>setDestroyApproval(event.target.checked)}/> I explicitly approve destruction of the resources listed in this destroy plan.</label>
     <div style={{display:"flex",gap:8,marginTop:12}}><button className="btn" style={{background:"#572a28",borderColor:"#8a4a42"}} onClick={()=>runAction("apply-destroy",planSha,true,true)} disabled={!destroyApproval || busy || planMode!=="destroy"}>Apply destroy plan</button><button className="btn" onClick={()=>{setDestroyConfirmOpen(false);setDestroyApproval(false);}}>Cancel</button></div>
    </div>}
   </div>
  </div>
  <div className="card" style={{marginTop:15,borderColor:"#604b2e"}}><div style={{display:"flex",gap:9,alignItems:"center"}}><AlertTriangle size={17} color="#efc17c"/><div className="card-title">Execution safety notice</div></div><div className="card-sub" style={{lineHeight:1.7,marginTop:9}}>Developer preview. Terraform providers and modules execute code on your computer. Use only trusted configurations and pinned versions. This single-user local agent is not a production multi-tenant runner: it has no immutable audit service, server-enforced policy-as-code, remote worker isolation, managed credential broker or state backend backup/restore. Job cancellation and bounded local recovery metadata are available, but do not replace operational reconciliation. The agent inherits provider credentials from the computer that starts it. This workspace does not accept .tfvars files; inject provider credentials through the local environment and never hard-code secrets.</div></div>
 </div>;
}
