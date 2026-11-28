"use client";

import Link from "next/link";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { PageHeader } from "@/components/ui/page-header";
import { CheckCircle2, Circle, Rocket, ShieldCheck } from "lucide-react";
import { onboardingSteps, getCompletedSteps } from "./onboarding-steps";

export function OnboardingPage() {
  const [completed, setCompleted] = usePersistentState<string[]>("infrasim-onboarding-v1", []);
  const completedSteps = getCompletedSteps(completed);
  const progress = Math.round((completedSteps.length / onboardingSteps.length) * 100);

  function toggle(id: string) {
    setCompleted((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return <div className="page">
    <PageHeader eyebrow="Getting started" title="Build confidence before deployment." description="A guided path through the core InfraSim workflows. Everything here runs locally; no cloud account or credentials are required." action={<span className="tag"><Rocket size={12} style={{ verticalAlign: "middle", marginRight: 5 }} />{progress}% complete</span>} />
    <section className="card" style={{ marginBottom: 18 }}>
      <div className="section-row"><div><div className="card-title">Your first-run checklist</div><div className="card-sub">{completedSteps.length} of {onboardingSteps.length} steps completed</div></div><ShieldCheck size={20} color="#80e0c1" /></div>
      <div className="progress"><span style={{ width: progress + "%" }} /></div>
    </section>
    <div className="mini-list">
      {onboardingSteps.map((step, index) => {
        const done = completed.includes(step.id);
        return <article className="card" key={step.id} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
          <button type="button" className="icon-btn" aria-label={done ? `Mark ${step.title} incomplete` : `Mark ${step.title} complete`} aria-pressed={done} onClick={() => toggle(step.id)}>{done ? <CheckCircle2 size={18} color="#80e0c1" /> : <Circle size={18} />}</button>
          <div style={{ flex: 1 }}><div className="eyebrow">Step {index + 1}</div><h2 className="card-title" style={{ marginTop: 6 }}>{step.title}</h2><p className="card-sub" style={{ lineHeight: 1.7 }}>{step.description}</p><Link className="btn" href={step.href} style={{ marginTop: 12 }}>{step.action} →</Link></div>
          <span className={done ? "status" : "tag"}>{done ? "Completed" : "Not started"}</span>
        </article>;
      })}
    </div>
    <p className="card-sub" style={{ marginTop: 16 }}>Checklist progress is stored in this browser only. It does not represent a cloud deployment or production readiness assessment.</p>
  </div>;
}
