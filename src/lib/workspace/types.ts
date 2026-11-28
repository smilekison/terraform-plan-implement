import type { SimulationResult, Topology } from "@core/domain";
import type { Project } from "@/features/projects/types";
export type WorkspaceEnvironment = { id: string; name: string; region: string; kind: "production" | "staging" | "development" | "custom"; createdAt: string };
export type WorkspaceContext = { projectId: string; environmentId: string; topologyId: string };
export type WorkspaceSnapshot = { exportedAt: string; schemaVersion: 1; projects: Project[]; environments: WorkspaceEnvironment[]; contexts: WorkspaceContext[]; topologies: Topology[]; simulations: SimulationResult[] };
export type WorkspacePreferences = { workspaceName: string; theme: "dark"; reducedMotion: "system" | "reduce" | "full"; defaultSimulationMode: "logical" };
