import { AlertTriangle } from "lucide-react";

export function ExecutionSafetyNotice() {
  return (
    <section className="card" style={{ marginTop: 15, borderColor: "#604b2e" }}>
      <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
        <AlertTriangle size={17} color="#efc17c" />
        <div className="card-title">Execution safety notice</div>
      </div>
      <p className="card-sub" style={{ lineHeight: 1.7, marginTop: 9 }}>
        Developer preview. Terraform providers and modules execute code on your computer. Use only trusted
        configurations and pinned versions. This single-user local agent is not a production multi-tenant runner:
        it has no immutable audit service, server-enforced policy-as-code, remote worker isolation, managed
        credential broker or state backend backup/restore. Job cancellation and bounded local recovery metadata
        are available, but do not replace operational reconciliation. The agent inherits provider credentials
        from the computer that starts it. This workspace does not accept .tfvars files; inject provider credentials
        through the local environment and never hard-code secrets.
      </p>
    </section>
  );
}
