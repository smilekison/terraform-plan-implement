"use client";

import { Bell, Menu } from "lucide-react";

export function WorkspaceHeader({ mobileOpen, onToggleNavigation }: { mobileOpen: boolean; onToggleNavigation: () => void }) {
  return <header className="topbar">
    <button aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} aria-controls="primary-sidebar" className="icon-btn mobile-menu" onClick={onToggleNavigation}><Menu size={17} /></button>
    <div className="crumb"><span style={{ color: "#dce6f2" }}>Workspace</span><span style={{ padding: "0 8px", color: "#526176" }}>/</span>Infrastructure Studio</div>
    <div className="top-actions"><span className="workspace-pill">Personal workspace <span aria-hidden="true">▾</span></span><button aria-label="Notifications (no new notifications)" className="icon-btn" title="No new notifications"><Bell size={15} /></button><div className="avatar" aria-label="Workspace owner">SK</div></div>
  </header>;
}
