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
});
