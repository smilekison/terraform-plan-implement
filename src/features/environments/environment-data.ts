import type { WorkspaceEnvironment } from "@/lib/workspace";
export const initialEnvironments: WorkspaceEnvironment[] = [
 { id:"environment-production",name:"Production",region:"eu-west-1",kind:"production",createdAt:"2026-11-28T00:00:00.000Z" },
 { id:"environment-staging",name:"Staging",region:"eu-central-1",kind:"staging",createdAt:"2026-11-28T00:00:00.000Z" },
 { id:"environment-development",name:"Development",region:"eu-west-1",kind:"development",createdAt:"2026-11-28T00:00:00.000Z" }
];
