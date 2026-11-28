import { NextResponse } from "next/server";
import { estimateInfrastructureCost } from "@core/cost/cost-model";
import { CostEstimateRequestSchema } from "@core/schemas/cost.schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = CostEstimateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cost estimate request.", issues: parsed.error.issues },
      { status: 422 }
    );
  }

  try {
    return NextResponse.json(estimateInfrastructureCost(parsed.data));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to calculate infrastructure costs." },
      { status: 422 }
    );
  }
}
