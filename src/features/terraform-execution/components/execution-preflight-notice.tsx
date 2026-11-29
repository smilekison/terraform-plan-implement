import { AlertTriangle } from "lucide-react";

export function ExecutionPreflightNotice() {
  return (
    <section className="card" style={{ marginBottom: 15, borderColor: "#604b2e" }}>
      <div className="section-row">
        <div>
          <div className="card-title">Before you connect</div>
          <div className="card-sub">Terraform runs on this computer using the credentials available to the local agent.</div>
        </div>
        <AlertTriangle size={18} color="#efc17c" />
      </div>
      <p className="card-sub" style={{ lineHeight: 1.7, marginTop: 9 }}>
        Start with a disposable test account and least-privilege credentials. Check the active cloud identity
        and region in your terminal before planning. The starter file contains no provider or resources; add
        them deliberately. A successful init, validate or plan is not a security approval. Never paste access
        keys, secrets or production state into this editor.
      </p>
    </section>
  );
}
