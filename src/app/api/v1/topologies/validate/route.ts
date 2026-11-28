import {NextResponse} from "next/server";
import {TopologySchema} from "@core/schemas/topology.schema";
import {validateTopology} from "@core/topology/validate";

export async function POST(request:Request){
 let body:unknown;
 try{body=await request.json();}catch{return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
 const parsed=TopologySchema.safeParse(body);
 if(!parsed.success)return NextResponse.json({error:"Invalid topology payload.",issues:parsed.error.issues.map(issue=>({path:issue.path,message:issue.message}))},{status:422});
 const findings=validateTopology(parsed.data);
 return NextResponse.json({topologyId:parsed.data.id,valid:findings.every(item=>item.severity!=="error"),summary:{errors:findings.filter(x=>x.severity==="error").length,warnings:findings.filter(x=>x.severity==="warning").length},findings});
}
