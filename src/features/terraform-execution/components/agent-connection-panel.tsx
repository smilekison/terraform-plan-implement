"use client";

import React from "react";

import { LoaderCircle, Save, Terminal, Wifi, WifiOff } from "lucide-react";
import type { AgentCapabilities } from "../agent-client";

interface AgentConnectionPanelProps {
  connected: boolean;
  connecting: boolean;
  checkingTerraform: boolean;
  terraformVersion: string | null;
  agentCapabilities: AgentCapabilities | null;
  workspaceId: string;
  workspaceInput: string;
  tokenInput: string;
  agentUrl: string;
  onWorkspaceInputChange: (value: string) => void;
  onTokenInputChange: (value: string) => void;
  onConnect: (candidate: string) => void;
  onDisconnect: () => void;
  onSave: () => void;
  onCheckTerraform: () => void;
}

export function AgentConnectionPanel({
  connected,
  connecting,
  checkingTerraform,
  terraformVersion,
  agentCapabilities,
  workspaceId,
  workspaceInput,
  tokenInput,
  agentUrl,
  onWorkspaceInputChange,
  onTokenInputChange,
  onConnect,
  onDisconnect,
  onSave,
  onCheckTerraform,
}: AgentConnectionPanelProps) {
  return (
    <section className="card" style={{ marginBottom: 15, borderColor: connected ? "#285b4c" : "#354052" }}>
      <div className="section-row">
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ color: connected ? "#80e0c1" : "#8290a5" }}>
            {connected ? <Wifi size={18} /> : <WifiOff size={18} />}
          </span>
          <div>
            <div className="card-title">Local execution agent</div>
            <div className="card-sub">
              {connected ? "Agent authenticated · workspace in sync" : "Connect this browser to the agent running on your computer"}
            </div>
          </div>
        </div>
        <span className="tag">{connected ? "Connected" : "Not connected"}</span>
      </div>

      {connected && agentCapabilities && (
        <div className="card-sub" style={{ marginTop: 10 }}>
          Agent v3 capabilities: {Object.entries(agentCapabilities).filter(([, enabled]) => enabled).map(([key]) => key).join(" · ")}
        </div>
      )}

      {connected && (
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={onCheckTerraform} disabled={checkingTerraform}>
            <Terminal size={12} />
            {checkingTerraform ? "Checking Terraform…" : "Check Terraform installation"}
          </button>
          <span className={terraformVersion ? "status" : "tag"}>
            {terraformVersion ? "Terraform " + terraformVersion : "Terraform CLI not checked"}
          </span>
        </div>
      )}

      {connected && agentCapabilities && (
        <div className="card-sub" style={{ marginTop: 5 }}>
          Unavailable in this agent: {Object.entries(agentCapabilities).filter(([, enabled]) => !enabled).map(([key]) => key).join(" · ") || "None"}
        </div>
      )}

      {!connected ? (
        <>
          <div className="two-col" style={{ alignItems: "end", marginTop: 12 }}>
            <div>
              <label className="field-label" htmlFor="workspace-id">Local workspace ID</label>
              <input
                id="workspace-id"
                className="field"
                value={workspaceInput}
                maxLength={64}
                onChange={event => onWorkspaceInputChange(event.target.value)}
                placeholder="my-infrastructure"
                autoComplete="off"
              />
              <div className="card-sub" style={{ marginTop: 6 }}>Separate IDs keep local Terraform directories independent.</div>
              <label className="field-label" htmlFor="agent-token" style={{ marginTop: 12 }}>Agent bearer token</label>
              <input
                id="agent-token"
                className="field"
                type="password"
                autoComplete="off"
                value={tokenInput}
                onChange={event => onTokenInputChange(event.target.value)}
                placeholder="Paste token printed by npm run agent"
              />
              <div className="card-sub" style={{ marginTop: 8 }}>The token stays in memory only; it is not saved to browser storage.</div>
            </div>
            <button className="btn btn-primary" disabled={connecting} onClick={() => onConnect(tokenInput)}>
              {connecting ? <LoaderCircle size={14} /> : <Wifi size={14} />}
              {connecting ? "Connecting…" : "Connect agent"}
            </button>
          </div>
          <p className="card-sub" style={{ marginTop: 12, lineHeight: 1.7 }}>
            Start the agent in your repository terminal with <code>npm run agent</code>. For a hosted InfraSim domain,
            set <code>INFRASIM_AGENT_ORIGINS</code> on the local agent to include that exact site origin before connecting.
          </p>
        </>
      ) : (
        <div style={{ display: "flex", gap: 9, alignItems: "center", flexWrap: "wrap", marginTop: 12 }}>
          <span className="tag">{agentUrl}</span>
          <span className="card-sub">Workspace: {workspaceId}</span>
          <button className="btn" onClick={onDisconnect}>Disconnect</button>
          <button className="btn" onClick={onSave}><Save size={13} /> Save configuration</button>
        </div>
      )}
    </section>
  );
}
