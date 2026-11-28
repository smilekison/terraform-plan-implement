import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({ title, description, action, icon }: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return <div className="empty" role="status">
    <div style={{ display: "grid", placeItems: "center", marginBottom: 12, color: "#80e0c1" }}>{icon ?? <Inbox size={24} />}</div>
    <strong style={{ display: "block", color: "#dce6f2", marginBottom: 6 }}>{title}</strong>
    <span>{description}</span>
    {action ? <div style={{ marginTop: 16 }}>{action}</div> : null}
  </div>;
}
