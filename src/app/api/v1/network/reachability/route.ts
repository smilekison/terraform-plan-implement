import {NextResponse} from "next/server";
import {TopologySchema} from "@core/schemas/topology.schema";
import {checkReachability} from "@core/network/reachability";

export async function POST(request:Request){
 let body:unknown;
 try{body=await request.json();}catch{return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
 if(!body||typeof body!=="object")return NextResponse.json({error:"Request body must be an object."},{status:422});
 const input=body as Record<string,unknown>;
 const parsed=TopologySchema.safeParse(input.topology);
 if(!parsed.success)return NextResponse.json({error:"Invalid topology payload.",issues:parsed.error.issues},{status:422});
 if(typeof input.sourceId!=="string"||typeof input.targetId!=="string")return NextResponse.json({error:"sourceId and targetId are required."},{status:422});
 const protocol=typeof input.protocol==="string"?input.protocol:undefined;
 return NextResponse.json(checkReachability(parsed.data,input.sourceId,input.targetId,protocol));
}
