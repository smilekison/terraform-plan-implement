import { describe, expect, it } from "vitest";
import { evaluateNetworkPolicy, type NetworkPolicySet, type NetworkFlow } from "./policies";

const flow:NetworkFlow={sourceIp:"10.0.1.10",destinationIp:"10.0.2.20",protocol:"tcp",destinationPort:443};
const allowRules={action:"allow" as const,protocol:"tcp" as const,cidr:"10.0.0.0/16",portRange:{from:443,to:443}};
const allowAcl={ruleNumber:100,...allowRules};
const policies:NetworkPolicySet={
 routeTable:{id:"rt-private",routes:[
  {destinationCidr:"0.0.0.0/0",targetId:"igw",targetType:"internet-gateway"},
  {destinationCidr:"10.0.0.0/16",targetId:"local",targetType:"local"}
 ]},
 sourceAcl:{id:"acl-source",egress:[allowAcl],ingress:[allowAcl]},
 destinationAcl:{id:"acl-destination",egress:[allowAcl],ingress:[allowAcl]},
 sourceSecurityGroup:{id:"sg-source",egress:[allowRules],ingress:[]},
 destinationSecurityGroup:{id:"sg-destination",ingress:[allowRules],egress:[]}
};

describe("explainable network policy evaluation",()=>{
 it("allows a flow when route, ACLs and security groups permit it",()=>{
  const result=evaluateNetworkPolicy(flow,policies);
  expect(result.allowed).toBe(true);
  expect(result.trace.map(step=>step.control)).toEqual(["route","network-acl-egress","security-group-egress","security-group-ingress","network-acl-ingress"]);
 });
 it("selects the most-specific matching route",()=>{
  const result=evaluateNetworkPolicy(flow,policies);
  expect(result.selectedRoute?.targetId).toBe("local");
 });
 it("denies when no route matches",()=>{
  const result=evaluateNetworkPolicy({...flow,destinationIp:"192.0.2.10"},{...policies,routeTable:{id:"empty",routes:[]}});
  expect(result.allowed).toBe(false);
  expect(result.reason).toContain("No route");
 });
 it("denies a blackhole route even when a default route exists",()=>{
  const result=evaluateNetworkPolicy(flow,{...policies,routeTable:{id:"rt",routes:[
   {destinationCidr:"0.0.0.0/0",targetId:"igw",targetType:"internet-gateway"},
   {destinationCidr:"10.0.2.0/24",targetId:"nat-deleted",targetType:"nat-gateway",status:"blackhole"}
  ]}});
  expect(result.allowed).toBe(false);
  expect(result.selectedRoute?.targetId).toBe("nat-deleted");
 });
 it("uses lowest numbered matching NACL rule, not array order",()=>{
  const result=evaluateNetworkPolicy(flow,{...policies,sourceAcl:{...policies.sourceAcl,egress:[
   {...allowAcl,ruleNumber:200,action:"allow"},
   {...allowAcl,ruleNumber:90,action:"deny"}
  ]}});
  expect(result.allowed).toBe(false);
  expect(result.trace.at(-1)?.rule).toBe("90");
 });
 it("applies implicit deny when a network ACL has no matching rule",()=>{
  const result=evaluateNetworkPolicy(flow,{...policies,sourceAcl:{...policies.sourceAcl,egress:[]}});
  expect(result.allowed).toBe(false);
  expect(result.reason).toContain("implicit default is deny");
 });
 it("requires both source egress and destination ingress security group permission",()=>{
  const egress=evaluateNetworkPolicy(flow,{...policies,sourceSecurityGroup:{...policies.sourceSecurityGroup,egress:[]}});
  const ingress=evaluateNetworkPolicy(flow,{...policies,destinationSecurityGroup:{...policies.destinationSecurityGroup,ingress:[]}});
  expect(egress.allowed).toBe(false);
  expect(ingress.allowed).toBe(false);
 });
 it("matches protocol and port ranges",()=>{
  expect(evaluateNetworkPolicy({...flow,destinationPort:80},policies).allowed).toBe(false);
  expect(evaluateNetworkPolicy({...flow,protocol:"udp"},policies).allowed).toBe(false);
 });
 it("validates addresses and transport ports",()=>{
  expect(evaluateNetworkPolicy({...flow,sourceIp:"999.1.1.1"},policies).allowed).toBe(false);
  expect(evaluateNetworkPolicy({...flow,destinationPort:0},policies).reason).toContain("destination port");
 });
 it("treats ICMP as protocol matched without a TCP/UDP port",()=>{
  const icmpFlow:NetworkFlow={sourceIp:flow.sourceIp,destinationIp:flow.destinationIp,protocol:"icmp"};
  const icmpRules={action:"allow" as const,protocol:"icmp" as const,cidr:"10.0.0.0/16"};
  const icmpPolicies:NetworkPolicySet={
   ...policies,
   sourceAcl:{id:"a",ingress:[],egress:[{ruleNumber:100,...icmpRules}]},
   destinationAcl:{id:"b",ingress:[{ruleNumber:100,...icmpRules}],egress:[]},
   sourceSecurityGroup:{id:"c",ingress:[],egress:[icmpRules]},
   destinationSecurityGroup:{id:"d",ingress:[icmpRules],egress:[]}
  };
  expect(evaluateNetworkPolicy(icmpFlow,icmpPolicies).allowed).toBe(true);
 });
 it("does not accept malformed CIDR rules or invalid port ranges",()=>{
  const result=evaluateNetworkPolicy(flow,{...policies,sourceAcl:{...policies.sourceAcl,egress:[
   {...allowAcl,cidr:"10.0.999.0/24",portRange:{from:500,to:10}}
  ]}});
  expect(result.allowed).toBe(false);
 });
});
