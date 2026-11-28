import {z} from "zod";

export const ResourceKindSchema=z.enum(["internet","vpc","subnet","gateway","load-balancer","compute","database","cache","firewall"]);
export const ResourceStatusSchema=z.enum(["healthy","warning","failed","unknown"]);
export const InfrastructureResourceSchema=z.object({
 id:z.string().min(1).max(160),name:z.string().min(1).max(200),kind:ResourceKindSchema,
 region:z.string().min(1).max(80),zone:z.string().max(80).optional(),cidr:z.string().max(64).optional(),
 status:ResourceStatusSchema,x:z.number().finite(),y:z.number().finite(),metadata:z.record(z.string()).optional()
});
export const InfrastructureLinkSchema=z.object({
 id:z.string().min(1).max(160),source:z.string().min(1).max(160),target:z.string().min(1).max(160),
 protocol:z.string().min(1).max(32),port:z.number().int().min(0).max(65535).optional()
});
export const TopologySchema=z.object({
 id:z.string().min(1).max(160),name:z.string().min(1).max(200),description:z.string().max(2000),
 resources:z.array(InfrastructureResourceSchema).max(5000),
 links:z.array(InfrastructureLinkSchema).max(20000),updatedAt:z.string().datetime()
});
export type ValidatedTopology=z.infer<typeof TopologySchema>;
