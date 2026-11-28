"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { WorkspaceHeader } from "./workspace-header";

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className={mobileOpen ? "sidebar mobile-open" : "sidebar"}>
        <Sidebar onNavigate={() => setMobileOpen(false)} />
      </div>
      <main id="main-content" tabIndex={-1} className="main-area">
        <WorkspaceHeader mobileOpen={mobileOpen} onToggleNavigation={() => setMobileOpen((open) => !open)} />
        {children}
      </main>
    </div>
  );
}
