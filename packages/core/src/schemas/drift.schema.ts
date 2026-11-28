import { z } from "zod";
import { TopologySchema } from "./topology.schema";

export const TopologyDriftRequestSchema=z.object({
 baseline:TopologySchema,
 candidate:TopologySchema
}).refine(input=>input.baseline.id!==input.candidate.id,"Baseline and candidate must have distinct snapshot IDs.");
