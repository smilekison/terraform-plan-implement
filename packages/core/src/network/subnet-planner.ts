import { parseIPv4Cidr } from "./cidr";

export interface PlannedSubnet {
  cidr: string;
  prefix: number;
  networkAddress: string;
  firstUsableAddress: string;
  lastUsableAddress: string;
  broadcastAddress: string;
  addressCount: number;
  usableAddressCount: number;
}
export interface SubnetPlan {
  parentCidr: string;
  targetPrefix: number;
  subnetCount: number;
  subnets: PlannedSubnet[];
}
const IPV4_SPACE = 0x1_0000_0000;
function numberToIPv4(value: number): string {
  const address = value >>> 0;
  return [address >>> 24, (address >>> 16) & 255, (address >>> 8) & 255, address & 255].join(".");
}

/** Split an IPv4 parent CIDR into bounded, aligned child networks. */
export function splitIPv4Cidr(parentCidr: string, targetPrefix: number, maxSubnets = 4096): SubnetPlan {
  const parent = parseIPv4Cidr(parentCidr);
  if (!parent) throw new RangeError("Parent CIDR must be a valid IPv4 network.");
  if (!Number.isInteger(targetPrefix) || targetPrefix < parent.prefix || targetPrefix > 32) {
    throw new RangeError("Target prefix must be between the parent prefix and /32.");
  }
  if (!Number.isInteger(maxSubnets) || maxSubnets < 1 || maxSubnets > 65536) {
    throw new RangeError("Maximum subnet count must be between 1 and 65536.");
  }
  const subnetCount = 2 ** (targetPrefix - parent.prefix);
  if (subnetCount > maxSubnets) {
    throw new RangeError("This split creates " + subnetCount + " subnets; the configured limit is " + maxSubnets + ".");
  }
  const addressCount = 2 ** (32 - targetPrefix);
  const usableAddressCount = targetPrefix === 32 ? 1 : targetPrefix === 31 ? 2 : addressCount - 2;
  const subnets = Array.from({ length: subnetCount }, (_, index): PlannedSubnet => {
    const network = parent.network + index * addressCount;
    const broadcast = network + addressCount - 1;
    const firstUsable = targetPrefix >= 31 ? network : network + 1;
    const lastUsable = targetPrefix >= 31 ? broadcast : broadcast - 1;
    return {
      cidr: numberToIPv4(network) + "/" + targetPrefix,
      prefix: targetPrefix,
      networkAddress: numberToIPv4(network),
      firstUsableAddress: numberToIPv4(firstUsable),
      lastUsableAddress: numberToIPv4(lastUsable),
      broadcastAddress: numberToIPv4(broadcast),
      addressCount,
      usableAddressCount,
    };
  });
  return { parentCidr: numberToIPv4(parent.network) + "/" + parent.prefix, targetPrefix, subnetCount, subnets };
}

/** Summarise IPv4 capacity without allocating child subnet records. */
export function getIPv4CidrSummary(cidr: string): Omit<PlannedSubnet, "cidr" | "prefix"> {
  const range = parseIPv4Cidr(cidr);
  if (!range) throw new RangeError("CIDR must be a valid IPv4 network.");
  const addressCount = 2 ** (32 - range.prefix);
  const usableAddressCount = range.prefix === 32 ? 1 : range.prefix === 31 ? 2 : addressCount - 2;
  return {
    networkAddress:numberToIPv4(range.network),
    firstUsableAddress:numberToIPv4(range.prefix >= 31 ? range.network : range.network + 1),
    lastUsableAddress:numberToIPv4(range.prefix >= 31 ? range.broadcast : range.broadcast - 1),
    broadcastAddress:numberToIPv4(range.broadcast),
    addressCount,
    usableAddressCount,
  };
}
