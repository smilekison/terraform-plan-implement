import { z } from "zod";
import { parseIPv4Cidr } from "../network/cidr";

const IPv4CidrSchema = z.string().min(9).max(18).refine(
  (value) => parseIPv4Cidr(value) !== null,
  "Must be a valid IPv4 CIDR range.",
);
const PortRangeSchema = z.object({
  from: z.number().int().min(0).max(65535),
  to: z.number().int().min(0).max(65535),
}).refine((range) => range.from <= range.to, "Port range start must not exceed its end.");
const ProtocolSchema = z.enum(["tcp", "udp", "icmp", "all"]);
const ActionSchema = z.enum(["allow", "deny"]);

const NetworkAclRuleSchema = z.object({
  ruleNumber: z.number().int().min(1).max(32766),
  action: ActionSchema,
  protocol: ProtocolSchema,
  cidr: IPv4CidrSchema,
  portRange: PortRangeSchema.optional(),
}).superRefine((rule, context) => {
  if ((rule.protocol === "tcp" || rule.protocol === "udp") && !rule.portRange) {
    context.addIssue({ code: "custom", path: ["portRange"], message: "TCP and UDP ACL rules require a port range." });
  }
});

const SecurityGroupRuleSchema = z.object({
  action: z.literal("allow"),
  protocol: ProtocolSchema,
  cidr: IPv4CidrSchema,
  portRange: PortRangeSchema.optional(),
}).superRefine((rule, context) => {
  if ((rule.protocol === "tcp" || rule.protocol === "udp") && !rule.portRange) {
    context.addIssue({ code: "custom", path: ["portRange"], message: "TCP and UDP security group rules require a port range." });
  }
});

const NetworkAclSchema = z.object({
  id: z.string().min(1).max(160),
  ingress: z.array(NetworkAclRuleSchema).max(500),
  egress: z.array(NetworkAclRuleSchema).max(500),
}).superRefine((acl, context) => {
  for (const direction of ["ingress", "egress"] as const) {
    const seen = new Set<number>();
    acl[direction].forEach((rule, index) => {
      if (seen.has(rule.ruleNumber)) {
        context.addIssue({ code: "custom", path: [direction, index, "ruleNumber"], message: "Rule numbers must be unique within each ACL direction." });
      }
      seen.add(rule.ruleNumber);
    });
  }
});

const SecurityGroupSchema = z.object({
  id: z.string().min(1).max(160),
  ingress: z.array(SecurityGroupRuleSchema).max(500),
  egress: z.array(SecurityGroupRuleSchema).max(500),
});

export const NetworkPolicySetSchema = z.object({
  routeTable: z.object({
    id: z.string().min(1).max(160),
    routes: z.array(z.object({
      destinationCidr: IPv4CidrSchema,
      targetId: z.string().min(1).max(160),
      targetType: z.enum(["local", "internet-gateway", "nat-gateway", "transit-gateway", "peering"]),
      status: z.enum(["active", "blackhole"]).optional(),
    })).max(500),
  }),
  sourceAcl: NetworkAclSchema,
  destinationAcl: NetworkAclSchema,
  sourceSecurityGroup: SecurityGroupSchema,
  destinationSecurityGroup: SecurityGroupSchema,
});

export const NetworkFlowSchema = z.object({
  sourceIp: z.string().max(15),
  destinationIp: z.string().max(15),
  protocol: z.enum(["tcp", "udp", "icmp"]),
  destinationPort: z.number().int().min(1).max(65535).optional(),
}).superRefine((flow, context) => {
  if (flow.protocol !== "icmp" && flow.destinationPort === undefined) {
    context.addIssue({ code: "custom", path: ["destinationPort"], message: "TCP and UDP require a destination port." });
  }
});

export const NetworkPolicyEvaluationSchema = z.object({
  flow: NetworkFlowSchema,
  policies: NetworkPolicySetSchema,
});
