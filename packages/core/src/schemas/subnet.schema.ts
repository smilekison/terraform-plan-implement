import { z } from "zod";
import { parseIPv4Cidr } from "../network/cidr";

export const SubnetPlanRequestSchema=z.object({
 parentCidr:z.string().min(9).max(18).refine(value=>parseIPv4Cidr(value)!==null,"Must be a valid IPv4 CIDR."),
 targetPrefix:z.number().int().min(0).max(32),
 maxSubnets:z.number().int().min(1).max(256).default(256)
}).superRefine((input,context)=>{
 const parent=parseIPv4Cidr(input.parentCidr);
 if(parent&&input.targetPrefix<parent.prefix)context.addIssue({code:"custom",path:["targetPrefix"],message:"Child prefix cannot be shorter than the parent prefix."});
 const count=parent&&input.targetPrefix>=parent.prefix?2**(input.targetPrefix-parent.prefix):0;
 if(count>input.maxSubnets)context.addIssue({code:"custom",path:["targetPrefix"],message:"Requested split exceeds the configured subnet limit."});
});
