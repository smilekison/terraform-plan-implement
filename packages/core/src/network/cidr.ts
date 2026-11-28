export interface IPv4CidrRange {
  address: string;
  prefix: number;
  network: number;
  broadcast: number;
}

function ipv4ToNumber(address: string): number | null {
  const parts = address.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return null;
    value = (value * 256 + octet) >>> 0;
  }
  return value >>> 0;
}

export function parseIPv4Cidr(input: string): IPv4CidrRange | null {
  const [address, prefixText, ...extra] = input.trim().split("/");
  if (!address || prefixText === undefined || extra.length > 0 || !/^\d{1,2}$/.test(prefixText)) return null;
  const ip = ipv4ToNumber(address);
  const prefix = Number(prefixText);
  if (ip === null || prefix < 0 || prefix > 32) return null;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ip & mask) >>> 0;
  const hostMask = (~mask) >>> 0;
  return { address, prefix, network, broadcast: (network | hostMask) >>> 0 };
}

export function cidrContains(parent: string, candidate: string): boolean {
  const outer = parseIPv4Cidr(parent);
  const inner = parseIPv4Cidr(candidate);
  return Boolean(outer && inner && outer.network <= inner.network && outer.broadcast >= inner.broadcast);
}

export function cidrOverlaps(left: string, right: string): boolean {
  const a = parseIPv4Cidr(left);
  const b = parseIPv4Cidr(right);
  return Boolean(a && b && a.network <= b.broadcast && b.network <= a.broadcast);
}
