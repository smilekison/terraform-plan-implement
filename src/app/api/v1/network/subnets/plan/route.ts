import { NextResponse } from "next/server";
import { SubnetPlanRequestSchema } from "@core/schemas/subnet.schema";
import { splitIPv4Cidr } from "@core/network/subnet-planner";

export async function POST(request:Request){
 let body:unknown;
 try{body=await request.json();}
 catch{return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
 const parsed=SubnetPlanRequestSchema.safeParse(body);
 if(!parsed.success)return NextResponse.json({error:"Invalid subnet plan request.",issues:parsed.error.issues},{status:422});
 try{return NextResponse.json(splitIPv4Cidr(parsed.data.parentCidr,parsed.data.targetPrefix,parsed.data.maxSubnets));}
 catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Unable to create subnet plan."},{status:422});}
}
