import type { ReactNode } from "react";

export function SectionCard({ title, description, action, children, className = "" }: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return <section className={`card ${className}`}>
    <div className="section-row">
      <div><h2 className="card-title">{title}</h2>{description ? <p className="card-sub">{description}</p> : null}</div>
      {action}
    </div>
    {children}
  </section>;
}
