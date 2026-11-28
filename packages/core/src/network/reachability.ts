import type { InfrastructureLink, Topology } from "../domain";

export interface ReachabilityResult {
  reachable: boolean;
  sourceId: string;
  targetId: string;
  path: string[];
  hops: number;
  reason: string;
}

/** Directed graph reachability. This is a logical topology check, not a packet-level network emulator. */
export function checkReachability(topology: Topology, sourceId: string, targetId: string, protocol?: string): ReachabilityResult {
  const ids = new Set(topology.resources.map(resource => resource.id));
  if (!ids.has(sourceId) || !ids.has(targetId)) {
    return { reachable:false, sourceId, targetId, path:[], hops:0, reason:"Source or destination resource does not exist in this topology." };
  }
  if (sourceId === targetId) {
    return { reachable:true, sourceId, targetId, path:[sourceId], hops:0, reason:"Source and destination are the same resource." };
  }
  const adjacency = new Map<string, InfrastructureLink[]>();
  for (const link of topology.links) {
    if (!ids.has(link.source) || !ids.has(link.target)) continue;
    if (protocol && link.protocol.toLowerCase() !== protocol.toLowerCase()) continue;
    const outgoing = adjacency.get(link.source);
    if (outgoing) outgoing.push(link);
    else adjacency.set(link.source, [link]);
  }
  const queue: string[] = [sourceId];
  const previous = new Map<string,string|null>([[sourceId,null]]);
  for (let queueIndex = 0; queueIndex < queue.length; queueIndex += 1) {
    const current = queue[queueIndex];
    for (const link of adjacency.get(current) ?? []) {
      if (previous.has(link.target)) continue;
      previous.set(link.target,current);
      if (link.target === targetId) {
        const path=[targetId];let cursor:string|null=targetId;
        while ((cursor=previous.get(cursor) ?? null)!==null) path.unshift(cursor);
        return {reachable:true,sourceId,targetId,path,hops:path.length-1,reason:"A directed connection path exists in the logical topology."};
      }
      queue.push(link.target);
    }
  }
  const reason = protocol ? "No " + protocol + " path connects these resources." : "No directed connection path connects these resources.";
  return {reachable:false,sourceId,targetId,path:[],hops:0,reason};
}
