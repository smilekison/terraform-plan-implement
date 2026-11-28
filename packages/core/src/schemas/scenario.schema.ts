import {z} from "zod";
export const ScenarioSchema=z.object({
 id:z.string().min(1).max(120),name:z.string().min(1).max(200),description:z.string().max(2000),
 category:z.enum(["resilience","network","performance","security"]),
 durationSeconds:z.number().int().min(1).max(86400),enabled:z.boolean(),
 action:z.enum(["fail-resource","degrade-resource","increase-latency"]).optional(),
 targetResourceId:z.string().min(1).max(160).optional()
});
