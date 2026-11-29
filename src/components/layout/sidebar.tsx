"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { navigationGroups } from "./navigation-config";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<string[]>(() =>
    navigationGroups.filter((group) => group.items.some((item) => item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`)))).map((group) => group.label)
  );

  useEffect(() => {
    const activeGroup = navigationGroups.find((group) => group.items.some((item) => item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`))));
    if (activeGroup) setExpanded((current) => current.includes(activeGroup.label) ? current : [...current, activeGroup.label]);
  }, [pathname]);

  function toggleGroup(label: string) {
    setExpanded((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label]);
  }

  return (
    <aside id="primary-sidebar" className="sidebar-panel">
      <Link href="/" className="brand" onClick={onNavigate} aria-label="InfraSim overview">
        <div className="brand-mark" aria-hidden="true">I</div>
        <div className="brand-copy"><div className="brand-name">INFRASIM</div><div className="brand-tag">INFRASTRUCTURE STUDIO</div></div>
      </Link>
      <nav className="sidebar-nav" aria-label="Primary navigation">
        {navigationGroups.map((group) => {
          const isWorkspace = group.label === "Workspace";
          const isOpen = isWorkspace || expanded.includes(group.label);
          const activeInGroup = group.items.some(({ href }) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
          return (
            <section className={`nav-group ${activeInGroup ? "has-active" : ""}`} key={group.label}>
              {isWorkspace ? (
                <div className="nav-label">{group.label}</div>
              ) : (
                <button type="button" className="nav-group-toggle" aria-expanded={isOpen} onClick={() => toggleGroup(group.label)}>
                  <span>{group.label}</span><ChevronDown size={14} className={isOpen ? "nav-chevron open" : "nav-chevron"} />
                </button>
              )}
              {isOpen && <div className="nav-group-items">
                {group.items.map(({ href, label, icon: Icon }) => {
                  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
                  const isGettingStarted = href === "/onboarding";
                  return (
                    <Link key={href} href={href} onClick={onNavigate} className={`nav-link ${active ? "active" : ""} ${isGettingStarted ? "nav-link-guide" : ""}`} aria-current={active ? "page" : undefined}>
                      <Icon size={16} aria-hidden="true" /><span className="nav-link-text">{label}</span>
                      {isGettingStarted && <span className="nav-new">GUIDE</span>}
                    </Link>
                  );
                })}
              </div>}
            </section>
          );
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="connection">
          <div className="connection-title"><span className="connection-dot" />LOCAL WORKSPACE</div>
          <div className="connection-note">AutoDeploy integration optional</div>
        </div>
        <div className="sidebar-version"><Sparkles size={13} aria-hidden="true" /><span>InfraSim preview</span><span className="tag">v0.1</span></div>
      </div>
    </aside>
  );
}
