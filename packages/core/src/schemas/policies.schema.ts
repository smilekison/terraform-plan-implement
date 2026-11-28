import { z } from "zod";\nimport { parseIPv4Cidr } from "../network/cidr";

const IPv4CidrSchema = z.string().min(9).max(18).regex(/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/);
const PortRangeSchema = z.object({from:z.number().int().min(0).max(65535),to:z.number().int().min(0).max(65535)}).refine(range=>range.from<=range.to,"Port range start must not exceed its end.");
const ProtocolSchema = z.enum(["tcp","udp","icmp","all"]);
const ActionSchema = z.enum(["allow","deny"]);
const NetworkAclRuleSchema = z.object({
 ruleNumber:z.number().int().min(1).max(32766),action:ActionSchema,protocol:ProtocolSchema,cidr:IPv4CidrSchema,portRange:PortRangeSchema.optional()
});
const SecurityGroupRuleSchema = z.object({
 action:ActionSchema,protocol:ProtocolSchema,cidr:IPv4CidrSchema,portRange:PortRangeSchema.optional()
});
const NetworkAclSchema=z.object({id:z.string().min(1).max(160),ingress:z.array(NetworkAclRuleSchema).max(500),egress:z.array(NetworkAclRuleSchema).max(500)}).superRefine((acl,context)=>{for(const direction of ["ingress","egress"] as const){const seen=new Set<number>();acl[direction].forEach((rule,index)=>{if(seen.has(rule.ruleNumber))context.addIssue({code:"custom",path:[direction,index,"ruleNumber"],message:"Rule numbers must be unique within each ACL direction."});seen.add(rule.ruleNumber);});}});\nconst SecurityGroupSchema=z.object({id:z.string().min(1).max(160),ingress:z.array(SecurityGroupRuleSchema).max(500),egress:z.array(SecurityGroupRuleSchema).max(500)});\nexport const NetworkPolicySetSchema=z.object({
 routeTable:z.object({id:z.string().min(1).max(160),routes:z.array(z.object({
  destinationCidr:IPv4CidrSchema,targetId:z.string().min(1).max(160),
  targetType:z.enum(["local","internet-gateway","nat-gateway","transit-gateway","peering"]),
  status:z.enum(["active","blackhole"]).optional()
 })).max(500)}),
 sourceAcl:z.object({id:z.string().min(1).max(160),ingress:z.array(NetworkAclRuleSchema).max(500),egress:z.array(NetworkAclRuleSchema).max(500)}),
 destinationAcl:z.object({id:z.string().min(1).max(160),ingress:z.array(NetworkAclRuleSchema).max(500),egress:z.array(NetworkAclRuleSchema).max(500)}),
 sourceSecurityGroup:z.object({id:z.string().min(1).max(160),ingress:z.array(SecurityGroupRuleSchema).max(500),egress:z.array(SecurityGroupRuleSchema).max(500)}),
 destinationSecurityGroup:z.object({id:z.string().min(1).max(160),ingress:z.array(SecurityGroupRuleSchema).max(500),egress:z.array(SecurityGroupRuleSchema).max(500)})
});
export const NetworkFlowSchema=z.object({
 sourceIp:z.string().max(15),destinationIp:z.string().max(15),
 protocol:z.enum(["tcp","udp","icmp"]),destinationPort:z.number().int().min(1).max(65535).optional()
}).superRefine((flow,context)=>{
 if(flow.protocol!=="icmp"&&flow.destinationPort===undefined)context.addIssue({code:"custom",path:["destinationPort"],message:"TCP and UDP require a destination port."});
});
export const NetworkPolicyEvaluationSchema=z.object({flow:NetworkFlowSchema,policies:NetworkPolicySetSchema});
