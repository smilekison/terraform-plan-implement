import { cidrContains, parseIPv4Cidr } from "./cidr";

export type NetworkProtocol = "tcp" | "udp" | "icmp";
export type NetworkAction = "allow" | "deny";
export type RouteTargetType = "local" | "internet-gateway" | "nat-gateway" | "transit-gateway" | "peering";

export interface RouteEntry {
  destinationCidr: string;
  targetId: string;
  targetType: RouteTargetType;
  status?: "active" | "blackhole";
}
export interface RouteTable { id: string; routes: RouteEntry[]; }
export interface PortRange { from: number; to: number; }
export interface NetworkAclRule {
  ruleNumber: number;
  action: NetworkAction;
  protocol: NetworkProtocol | "all";
  cidr: string;
  portRange?: PortRange;
}
export interface NetworkAcl { id: string; ingress: NetworkAclRule[]; egress: NetworkAclRule[]; }
export interface SecurityGroupRule {
  action: NetworkAction;
  protocol: NetworkProtocol | "all";
  cidr: string;
  portRange?: PortRange;
}
export interface SecurityGroup { id: string; ingress: SecurityGroupRule[]; egress: SecurityGroupRule[]; }
export interface NetworkPolicySet {
  routeTable: RouteTable;
  sourceAcl: NetworkAcl;
  destinationAcl: NetworkAcl;
  sourceSecurityGroup: SecurityGroup;
  destinationSecurityGroup: SecurityGroup;
}
export interface NetworkFlow {
  sourceIp: string;
  destinationIp: string;
  protocol: NetworkProtocol;
  destinationPort?: number;
}
export interface PolicyTraceStep {
  control: "route" | "network-acl-egress" | "security-group-egress" | "security-group-ingress" | "network-acl-ingress";
  decision: "allow" | "deny";
  policyId: string;
  rule?: string;
  detail: string;
}
export interface NetworkPolicyResult {
  allowed: boolean;
  reason: string;
  selectedRoute?: RouteEntry;
  trace: PolicyTraceStep[];
}

function validIp(ip: string): boolean {
  return parseIPv4Cidr(ip + "/32") !== null;
}
function protocolMatches(rule: NetworkAclRule | SecurityGroupRule, flow: NetworkFlow): boolean {
  if (rule.protocol === "all") return true;
  if (rule.protocol !== flow.protocol) return false;
  if (flow.protocol === "icmp") return true;
  if (!rule.portRange) return false;
  return flow.destinationPort !== undefined &&
    flow.destinationPort >= rule.portRange.from &&
    flow.destinationPort <= rule.portRange.to;
}
function validPortRange(range?: PortRange): boolean {
  return !range || (Number.isInteger(range.from) && Number.isInteger(range.to) &&
    range.from >= 0 && range.to <= 65535 && range.from <= range.to);
}
function matches(rule: NetworkAclRule | SecurityGroupRule, ip: string, flow: NetworkFlow): boolean {
  return validPortRange(rule.portRange) &&
    parseIPv4Cidr(rule.cidr) !== null &&
    cidrContains(rule.cidr, ip + "/32") &&
    protocolMatches(rule, flow);
}
function evaluateAcl(
  acl: NetworkAcl,
  direction: "ingress" | "egress",
  ip: string,
  flow: NetworkFlow,
  control: "network-acl-egress" | "network-acl-ingress",
): PolicyTraceStep {
  const rules = [...acl[direction]].sort((left, right) => left.ruleNumber - right.ruleNumber);
  const matched = rules.find(rule => matches(rule, ip, flow));
  if (!matched) return { control, decision:"deny", policyId:acl.id, detail:"No network ACL rule matched; the implicit default is deny." };
  return {
    control,
    decision:matched.action,
    policyId:acl.id,
    rule:String(matched.ruleNumber),
    detail:"Network ACL " + direction + " rule " + matched.ruleNumber + " matched and returned " + matched.action + ".",
  };
}
function evaluateSecurityGroup(
  group: SecurityGroup,
  direction: "ingress" | "egress",
  ip: string,
  flow: NetworkFlow,
  control: "security-group-egress" | "security-group-ingress",
): PolicyTraceStep {
  const matched = group[direction].find(rule => matches(rule, ip, flow));
  if (!matched) return { control, decision:"deny", policyId:group.id, detail:"No security group " + direction + " rule matched." };
  return {
    control,
    decision:matched.action,
    policyId:group.id,
    rule:String(group[direction].indexOf(matched) + 1),
    detail:"Security group " + direction + " rule matched and returned " + matched.action + ".",
  };
}

/**
 * Deterministic, explainable IPv4 policy evaluation for a new connection.
 * It models longest-prefix routing, ordered/stateless network ACLs and
 * stateful security-group permissions. It does not emulate packet state,
 * NAT translation, ephemeral return ports, or provider control planes.
 */
export function evaluateNetworkPolicy(flow: NetworkFlow, policies: NetworkPolicySet): NetworkPolicyResult {
  const trace: PolicyTraceStep[] = [];
  if (!validIp(flow.sourceIp) || !validIp(flow.destinationIp)) {
    return { allowed:false, reason:"Source and destination must be valid IPv4 addresses.", trace };
  }
  if (flow.protocol !== "icmp" && (!Number.isInteger(flow.destinationPort) || flow.destinationPort! < 1 || flow.destinationPort! > 65535)) {
    return { allowed:false, reason:"TCP and UDP flows require a destination port between 1 and 65535.", trace };
  }

  const matchingRoutes = policies.routeTable.routes
    .filter(route => parseIPv4Cidr(route.destinationCidr) !== null && cidrContains(route.destinationCidr, flow.destinationIp + "/32"))
    .sort((left, right) => parseIPv4Cidr(right.destinationCidr)!.prefix - parseIPv4Cidr(left.destinationCidr)!.prefix);
  const route = matchingRoutes[0];
  if (!route) return { allowed:false, reason:"No route matches the destination address.", trace };
  if (route.status === "blackhole") {
    trace.push({control:"route",decision:"deny",policyId:policies.routeTable.id,rule:route.destinationCidr,detail:"The most-specific route points to an unavailable target."});
    return {allowed:false,reason:"The selected route target is in a blackhole state.",selectedRoute:route,trace};
  }
  trace.push({control:"route",decision:"allow",policyId:policies.routeTable.id,rule:route.destinationCidr,detail:"Longest-prefix route selected: " + route.targetType + " (" + route.targetId + ")."});

  const checks: PolicyTraceStep[] = [
    evaluateAcl(policies.sourceAcl,"egress",flow.destinationIp,flow,"network-acl-egress"),
    evaluateSecurityGroup(policies.sourceSecurityGroup,"egress",flow.destinationIp,flow,"security-group-egress"),
    evaluateSecurityGroup(policies.destinationSecurityGroup,"ingress",flow.sourceIp,flow,"security-group-ingress"),
    evaluateAcl(policies.destinationAcl,"ingress",flow.sourceIp,flow,"network-acl-ingress"),
  ];
  for (const step of checks) {
    trace.push(step);
    if (step.decision === "deny") {
      return {allowed:false,reason:step.detail,selectedRoute:route,trace};
    }
  }
  return {allowed:true,reason:"A route was found and all modeled network policy controls allowed the new connection.",selectedRoute:route,trace};
}
