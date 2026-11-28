"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Boxes, ChartNoAxesCombined, Cloud, GitBranch, LayoutDashboard, Network, GitCompareArrows, Calculator, RadioTower, Settings, ShieldCheck, Sparkles, Workflow, Menu, Bell } from "lucide-react";
import type { ReactNode } from "react";
const groups = [
 {label:"Workspace",items:[{href:"/",label:"Overview",icon:LayoutDashboard},{href:"/projects",label:"Projects",icon:Boxes},{href:"/simulations",label:"Simulations",icon:Activity},{href:"/infrastructure",label:"Infrastructure",icon:Network}]},
 {label:"Engineering",items:[{href:"/topology",label:"Topology Studio",icon:Workflow},{href:"/topology/3d",label:"3D Infrastructure",icon:Boxes},{href:"/network",label:"Network Explorer",icon:Network},{href:"/network/policies",label:"Policy Lab",icon:ShieldCheck},{href:"/network/subnets",label:"Subnet Planner",icon:Network},{href:"/network/drift",label:"Infrastructure Drift",icon:GitCompareArrows},{href:"/network/costs",label:"Cost Model",icon:Calculator},{href:"/scenarios",label:"Models & Scenarios",icon:GitBranch},{href:"/environments",label:"Environments",icon:Cloud},{href:"/insights",label:"Insights & Reports",icon:ChartNoAxesCombined}]},
 {label:"Platform",items:[{href:"/integrations",label:"Integrations",icon:RadioTower},{href:"/security",label:"Security",icon:ShieldCheck},{href:"/settings",label:"Settings",icon:Settings}]}
];
export function AppShell({children}:{children:ReactNode}) {
 const pathname=usePathname();const [mobileOpen,setMobileOpen]=useState(false);
 return <div className="app-shell"><a className="skip-link" href="#main-content">Skip to main content</a><aside id="primary-sidebar" className={`sidebar ${mobileOpen?"mobile-open":""}`}><Link href="/" className="brand"><div className="brand-mark">I</div><div><div className="brand-name">INFRASIM</div><div className="brand-tag">INFRASTRUCTURE STUDIO</div></div></Link>
 <nav aria-label="Primary navigation">{groups.map(group=><div key={group.label}><div className="nav-label">{group.label}</div>{group.items.map(item=>{const Icon=item.icon;const active=pathname===item.href||(item.href!=="/"&&pathname.startsWith(item.href));return <Link onClick={()=>setMobileOpen(false)} className={`nav-link ${active?"active":""}`} href={item.href} key={item.href}><Icon size={17}/>{item.label}</Link>})}</div>)}</nav>
 <div className="sidebar-bottom"><div className="connection"><div style={{fontSize:10,color:"#a8b7c9"}}><span className="connection-dot"/>STANDALONE WORKSPACE</div><div style={{fontSize:9,color:"#718096",marginTop:7}}>AutoDeploy integration optional</div></div><div className="nav-link"><Sparkles size={16}/>What&apos;s new <span className="tag" style={{marginLeft:"auto"}}>v0.1</span></div></div></aside>
 <main id="main-content" tabIndex={-1} className="main-area"><header className="topbar"><button aria-label="Open navigation" aria-expanded={mobileOpen} aria-controls="primary-sidebar" className="icon-btn mobile-menu" onClick={()=>setMobileOpen(value=>!value)}><Menu size={17}/></button><div className="crumb"><span style={{color:"#dce6f2"}}>Workspace</span> <span style={{padding:"0 8px",color:"#526176"}}>/</span> Infrastructure Studio</div><div className="top-actions"><span className="workspace-pill">Personal workspace ▾</span><button aria-label="Notifications" className="icon-btn"><Bell size={15}/></button><div className="avatar">SK</div></div></header>{children}</main></div>;
}
