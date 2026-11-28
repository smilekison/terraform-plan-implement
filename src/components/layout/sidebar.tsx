"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { navigationGroups } from "./navigation-config";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <aside id="primary-sidebar" className="sidebar">
      <Link href="/" className="brand" onClick={onNavigate}>
        <div className="brand-mark" aria-hidden="true">I</div>
        <div><div className="brand-name">INFRASIM</div><div className="brand-tag">INFRASTRUCTURE STUDIO</div></div>
      </Link>
      <nav aria-label="Primary navigation">
        {navigationGroups.map((group) => (
          <div key={group.label}>
            <div className="nav-label">{group.label}</div>
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
              return <Link key={href} href={href} onClick={onNavigate} className={`nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
                <Icon size={17} aria-hidden="true" />{label}
              </Link>;
            })}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="connection"><div style={{ fontSize: 10, color: "#a8b7c9" }}><span className="connection-dot" />STANDALONE WORKSPACE</div><div style={{ fontSize: 9, color: "#718096", marginTop: 7 }}>AutoDeploy integration optional</div></div>
        <div className="nav-link" aria-label="Product release channel"><Sparkles size={16} aria-hidden="true" />What&apos;s new <span className="tag" style={{ marginLeft: "auto" }}>v0.1</span></div>
      </div>
    </aside>
  );
}
