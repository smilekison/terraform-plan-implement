import { describe, it, expect } from "vitest";
import { checkReachability } from "./reachability";
import { demoTopology } from "../fixtures/demo-topology";

describe("logical network reachability",()=>{
  it("finds a directed path from internet to database",()=>{
    const result=checkReachability(demoTopology,"internet","db");
    expect(result.reachable).toBe(true);
    expect(result.path).toEqual(["internet","alb","app","db"]);
    expect(result.hops).toBe(3);
  });
  it("does not invent reverse connectivity",()=>{
    expect(checkReachability(demoTopology,"db","internet").reachable).toBe(false);
  });
  it("supports protocol-constrained paths",()=>{
    expect(checkReachability(demoTopology,"app","db","TCP").reachable).toBe(true);
    expect(checkReachability(demoTopology,"app","db","UDP").reachable).toBe(false);
  });
  it("returns a useful result for unknown resources",()=>{
    expect(checkReachability(demoTopology,"unknown","db").reason).toContain("does not exist");
  });

  it("does not traverse links that reference missing intermediate resources",()=>{
    const topology={...demoTopology,links:[
      ...demoTopology.links.filter(link=>link.source!=="internet"),
      {id:"dangling-a",source:"internet",target:"missing-hop",protocol:"TCP"},
      {id:"dangling-b",source:"missing-hop",target:"db",protocol:"TCP"}
    ]};
    expect(checkReachability(topology,"internet","db").reachable).toBe(false);
  });
  it("handles cycles without revisiting resources",()=>{
    const topology={...demoTopology,links:[...demoTopology.links,{id:"cycle",source:"db",target:"app",protocol:"TCP"}]};
    const result=checkReachability(topology,"internet","db");
    expect(result.reachable).toBe(true);
    expect(new Set(result.path).size).toBe(result.path.length);
  });
  it("matches protocol names without case sensitivity",()=>{
    expect(checkReachability(demoTopology,"app","db","tcp").reachable).toBe(true);
  });
});
