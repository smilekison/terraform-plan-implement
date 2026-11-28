import { describe, expect, it } from "vitest";
import { cidrContains, cidrOverlaps, parseIPv4Cidr } from "./cidr";

describe("IPv4 CIDR utilities", () => {
  it("parses network and broadcast bounds", () => {
    expect(parseIPv4Cidr("10.0.1.14/24")).toEqual({
      address: "10.0.1.14",
      prefix: 24,
      network: 167772416,
      broadcast: 167772671,
    });
  });

  it("rejects malformed addresses and prefixes", () => {
    expect(parseIPv4Cidr("10.0.999.1/24")).toBeNull();
    expect(parseIPv4Cidr("10.0.0.1/33")).toBeNull();
    expect(parseIPv4Cidr("10.0.0/24")).toBeNull();
  });

  it("checks containment and overlap", () => {
    expect(cidrContains("10.0.0.0/16", "10.0.1.0/24")).toBe(true);
    expect(cidrContains("10.0.1.0/24", "10.0.0.0/16")).toBe(false);
    expect(cidrOverlaps("10.0.0.0/16", "10.0.8.0/21")).toBe(true);
    expect(cidrOverlaps("10.0.0.0/24", "10.0.1.0/24")).toBe(false);
  });
});
