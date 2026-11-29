"use client";

import Link from "next/link";
import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { PageHeader } from "@/components/ui/page-header";
import { CheckCircle2, Circle, Rocket, ShieldCheck, BookOpen, ArrowRight, RotateCcw } from "lucide-react";
import { onboardingSteps, getCompletedSteps } from "./onboarding-steps";

export function OnboardingPage() {
  const [completed, setCompleted] = usePersistentState<string[]>("infrasim-onboarding-v1", []);
  const completedSteps = getCompletedSteps(completed);
  const progress = Math.round((completedSteps.length / onboardingSteps.length) * 100);

  function toggle(id: string) {
    setCompleted((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function reset() {
    setCompleted([]);
  }

  return (
    <div className="page onboarding-page">
      <PageHeader
        eyebrow="First-time user guide"
        title="Your first project, step by step."
        description="Follow this practical path to understand how InfraSim's project, topology, network analysis, simulations and Terraform tools fit together."
        action={<span className="tag"><Rocket size={12} style={{ verticalAlign: "middle", marginRight: 5 }} />{progress}% complete</span>}
      />

      <section className="onboarding-intro">
        <div className="onboarding-intro-icon"><BookOpen size={21} /></div>
        <div>
          <strong>Start with a local design — deploy only when you are ready.</strong>
          <p>InfraSim brings several workflows into one workspace. First create a project, design its topology, validate it and run a simulation. Terraform execution is an optional, separate step that uses a local agent.</p>
          <div className="onboarding-intro-meta"><span><ShieldCheck size={13} /> No cloud credentials needed for the first six steps</span><span>About 20–30 minutes</span></div>
        </div>
      </section>

      <section className="card onboarding-progress-card">
        <div className="section-row">
          <div><div className="card-title">Your learning progress</div><div className="card-sub">{completedSteps.length} of {onboardingSteps.length} steps marked complete</div></div>
          <div className="onboarding-progress-actions">
            <span className="onboarding-progress-value">{progress}%</span>
            <button type="button" className="btn btn-quiet" onClick={reset} disabled={completed.length === 0}><RotateCcw size={12} /> Reset</button>
          </div>
        </div>
        <div className="progress onboarding-progress"><span style={{ width: progress + "%" }} /></div>
        <p className="card-sub">Mark a step complete after you have tried it. Your checklist is saved in this browser and can be revisited at any time.</p>
      </section>

      <div className="onboarding-section-heading">
        <div><div className="eyebrow">Guided learning path</div><h2>Follow the steps in order</h2></div>
        <span className="card-sub">Each step explains what to do and what success looks like.</span>
      </div>

      <div className="onboarding-steps">
        {onboardingSteps.map((step, index) => {
          const done = completed.includes(step.id);
          return (
            <article className={`onboarding-step ${done ? "is-complete" : ""}`} key={step.id}>
              <div className="onboarding-step-marker">
                <span>{done ? <CheckCircle2 size={17} /> : String(index + 1).padStart(2, "0")}</span>
                {index < onboardingSteps.length - 1 && <i />}
              </div>
              <div className="card onboarding-step-card">
                <div className="onboarding-step-topline">
                  <div><div className="eyebrow">STEP {String(index + 1).padStart(2, "0")}</div><h3>{step.title}</h3></div>
                  <span className={done ? "status" : "tag"}>{done ? "Completed" : "To do"}</span>
                </div>
                <p className="onboarding-step-summary">{step.summary}</p>
                <div className="onboarding-why"><strong>Why this matters</strong><p>{step.why}</p></div>
                <div className="onboarding-detail-grid">
                  <div>
                    <div className="onboarding-detail-title">What to do</div>
                    <ol className="onboarding-instructions">{step.instructions.map((instruction, instructionIndex) => <li key={instructionIndex}>{instruction}</li>)}</ol>
                  </div>
                  <div className="onboarding-outcome">
                    <div className="onboarding-detail-title">What success looks like</div>
                    <p>{step.expected}</p>
                    {step.safety && <div className="onboarding-safety"><ShieldCheck size={14} /><span>{step.safety}</span></div>}
                  </div>
                </div>
                <div className="onboarding-step-footer">
                  <Link className="btn btn-primary" href={step.href}>{step.action} <ArrowRight size={13} /></Link>
                  <button type="button" className={done ? "btn btn-quiet" : "btn"} aria-pressed={done} onClick={() => toggle(step.id)}>
                    {done ? <><CheckCircle2 size={13} /> Mark incomplete</> : <><Circle size={13} /> Mark complete</>}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="onboarding-finish">
        <div><div className="eyebrow">You are ready for the next level</div><h2>From model to Terraform plan</h2><p>Once you understand the local model and simulation workflow, use Terraform execution to initialise, validate and inspect a plan. Applying it is a deliberate real-world action and is not part of the beginner simulation.</p></div>
        <Link className="btn btn-primary" href="/terraform">Explore Terraform execution <ArrowRight size={13} /></Link>
      </section>
      <p className="card-sub onboarding-footnote">InfraSim&apos;s local topology, network checks and logical simulations do not prove that cloud resources exist or are reachable. The Terraform agent is experimental; review the Security page before using it with real credentials.</p>
    </div>
  );
}
