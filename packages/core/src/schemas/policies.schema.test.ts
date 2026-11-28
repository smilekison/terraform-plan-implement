import {describe,expect,it} from "vitest";
import {NetworkPolicyEvaluationSchema} from "./policies.schema";

const rule={ruleNumber:100,action:"allow",protocol:"tcp",cidr:"10.0.0.0/16",portRange:{from:443,to:443}};
const policies={
 routeTable:{id:"rt",routes:[{destinationCidr:"0.0.0.0/0",targetId:"igw",targetType:"internet-gateway"}]},
 sourceAcl:{id:"a",ingress:[rule],egress:[rule]},
 destinationAcl:{id:"b",ingress:[rule],egress:[rule]},
 sourceSecurityGroup:{id:"c",ingress:[rule],egress:[rule]},
 destinationSecurityGroup:{id:"d",ingress:[rule],egress:[rule]}
};
describe("network policy request schema",()=>{
 it("accepts a bounded valid flow and policy set",()=>{
  expect(NetworkPolicyEvaluationSchema.safeParse({flow:{sourceIp:"10.0.1.1",destinationIp:"10.0.2.2",protocol:"tcp",destinationPort:443},policies}).success).toBe(true);
 });
 it("rejects reversed port ranges",()=>{
  const invalid={...policies,sourceAcl:{...policies.sourceAcl,ingress:[{...rule,portRange:{from:900,to:80}}]}};
  expect(NetworkPolicyEvaluationSchema.safeParse({flow:{sourceIp:"10.0.1.1",destinationIp:"10.0.2.2",protocol:"tcp",destinationPort:443},policies:invalid}).success).toBe(false);
 });
 it("requires ports for TCP and UDP",()=>{
  expect(NetworkPolicyEvaluationSchema.safeParse({flow:{sourceIp:"10.0.1.1",destinationIp:"10.0.2.2",protocol:"tcp"},policies}).success).toBe(false);
 });
 it("limits route and rule collection sizes",()=>{
  const oversized={...policies,routeTable:{id:"rt",routes:Array.from({length:501},(_,i)=>({destinationCidr:"0.0.0.0/0",targetId:String(i),targetType:"local"}))}};
  expect(NetworkPolicyEvaluationSchema.safeParse({flow:{sourceIp:"10.0.1.1",destinationIp:"10.0.2.2",protocol:"tcp",destinationPort:443},policies:oversized}).success).toBe(false);
 });
});
