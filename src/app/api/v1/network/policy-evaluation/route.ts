import { NextResponse } from "next/server";
import { NetworkPolicyEvaluationSchema } from "@core/schemas/policies.schema";
import { evaluateNetworkPolicy } from "@core/network/policies";

export async function POST(request:Request) {
 let body:unknown;
 try { body=await request.json(); }
 catch { return NextResponse.json({error:"Request body must be valid JSON."},{status:400}); }
 const parsed=NetworkPolicyEvaluationSchema.safeParse(body);
 if(!parsed.success) return NextResponse.json({error:"Invalid network policy evaluation payload.",issues:parsed.error.issues},{status:422});
 return NextResponse.json(evaluateNetworkPolicy(parsed.data.flow,parsed.data.policies));
}
