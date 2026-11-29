import { AlertTriangle, CheckCircle2, Cloud, KeyRound, LockKeyhole, ShieldCheck, Terminal } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";

const activeControls = [
  "The web application does not store provider access keys or Terraform credentials in browser storage.",
  "The local Terraform agent binds to loopback and requires a transient bearer token.",
  "The agent accepts a fixed Terraform command allowlist and invokes commands without a shell.",
  "Plan approval is bound to the exact saved binary plan checksum.",
  "Destroy plans require a separate explicit approval.",
  "Terraform state inspection is read-only and verifies checksums only against a separately trusted digest.",
];

const productionGaps = [
  "No user authentication, organisation membership or tenant-isolated server persistence.",
  "No immutable server-authoritative audit trail or signed approval records.",
  "No isolated remote execution workers or managed state backend.",
  "No OIDC credential broker, provider account inventory or cloud-side least-privilege enforcement.",
  "Terraform providers, provisioners and modules execute with the local agent process permissions.",
];

export function SecurityPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Platform / governance"
        title="Security posture"
        description="A transparent view of the controls protecting the local-first workspace and the boundaries that still prevent production multi-user use."
      />
      <div className="stat-grid">
        <div className="card"><ShieldCheck color="#80e0c1" /><div className="stat-value">Local</div><div className="card-sub">Execution boundary</div></div>
        <div className="card"><KeyRound color="#80e0c1" /><div className="stat-value">0</div><div className="card-sub">Provider keys stored by the browser</div></div>
        <div className="card"><CheckCircle2 color="#80e0c1" /><div className="stat-value">{activeControls.length}</div><div className="card-sub">Documented local controls</div></div>
        <div className="card"><AlertTriangle color="#e7bc79" /><div className="stat-value">{productionGaps.length}</div><div className="card-sub">Production limitations</div></div>
      </div>
      <section className="card">
        <div className="section-row"><div className="card-title">Controls currently implemented</div><LockKeyhole size={18} color="#80e0c1" /></div>
        <div className="mini-list" style={{ marginTop: 16 }}>
          {activeControls.map(item => <div className="mini-row" key={item}><span style={{ display: "flex", gap: 9, fontSize: 11 }}><CheckCircle2 size={15} color="#80e0c1" />{item}</span><span className="status">Implemented</span></div>)}
        </div>
      </section>
      <section className="card" style={{ marginTop: 15 }}>
        <div className="section-row"><div className="card-title">Important execution boundary</div><Terminal size={18} color="#e7bc79" /></div>
        <p className="card-sub" style={{ lineHeight: 1.7, marginTop: 10 }}>
          Static Terraform plan import parses JSON as data and does not execute provider code. The separate local execution agent does run Terraform commands, providers, provisioners and modules on the computer where the agent is started. Those processes can access credentials and files available to that operating-system user. Use only trusted configurations, pinned provider/module versions and disposable accounts with least-privilege credentials.
        </p>
        <p className="card-sub" style={{ lineHeight: 1.7, marginTop: 8 }}>
          The browser keeps the agent bearer token in memory only. Cloud credentials are not sent by the browser; Terraform inherits the local agent process environment. Do not expose the agent port to the internet or use wildcard CORS origins.
        </p>
      </section>
      <section className="card" style={{ marginTop: 15 }}>
        <div className="section-row"><div className="card-title">Required before production multi-user operation</div><Cloud size={18} color="#e7bc79" /></div>
        <div className="mini-list" style={{ marginTop: 16 }}>
          {productionGaps.map(item => <div className="mini-row" key={item}><span style={{ fontSize: 11 }}>{item}</span><span className="status warn">Not available</span></div>)}
        </div>
      </section>
    </div>
  );
}
