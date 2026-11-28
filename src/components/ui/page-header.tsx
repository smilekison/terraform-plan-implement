import type { ReactNode } from "react";
export function PageHeader({eyebrow,title,description,action}:{eyebrow:string;title:string;description:string;action?:ReactNode}){return <div className="page-head"><div><div className="eyebrow">{eyebrow}</div><h1 className="h1">{title}</h1><div className="subhead">{description}</div></div>{action}</div>}
