import { NextResponse } from "next/server";
import { TopologyDriftRequestSchema } from "@core/schemas/drift.schema";
import { compareTopologies } from "@core/topology/drift";

export async function POST(request:Request){
 let body:unknown;
 try{body=await request.json();}
 catch{return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
 const parsed=TopologyDriftRequestSchema.safeParse(body);
 if(!parsed.success)return NextResponse.json({error:"Invalid topology drift request.",issues:parsed.error.issues},{status:422});
 return NextResponse.json(compareTopologies(parsed.data.baseline,parsed.data.candidate));
}
