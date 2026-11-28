"use client";

import { usePersistentState } from "@/lib/storage/use-persistent-state";
import { demoTopology } from "@core/fixtures/demo-topology";
import type { Topology } from "@core/domain";
import { TopologySchema } from "@core/schemas/topology.schema";

/**
 * The browser workspace's canonical topology model.
 *
 * Feature pages consume this hook instead of maintaining disconnected demo
 * fixtures. Persistence is deliberately local-first; a server repository can
 * replace this adapter without changing the core simulation package.
 */
export const TOPOLOGY_STORAGE_KEY = "infrasim-topology-model-v1";

const isTopology = (value: unknown): value is Topology => TopologySchema.safeParse(value).success;

export function useTopologyModel() {
  return usePersistentState<Topology>(TOPOLOGY_STORAGE_KEY, demoTopology, isTopology);
}
