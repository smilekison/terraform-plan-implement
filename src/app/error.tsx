"use client";

import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page" role="alert">
      <section className="card" style={{ maxWidth: 620, margin: "12vh auto", padding: 30, textAlign: "center" }}>
        <AlertTriangle size={30} color="#e7bc79" style={{ margin: "0 auto 16px" }} />
        <div className="eyebrow">Workspace error</div>
        <h1 className="h1">This view could not be loaded</h1>
        <p className="subhead">The page encountered an unexpected problem. Your locally saved workspace data has not been intentionally changed.</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 22, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={reset}><RefreshCw size={14} /> Try again</button>
          <Link className="btn" href="/"><Home size={14} /> Return to overview</Link>
        </div>
      </section>
    </main>
  );
}
