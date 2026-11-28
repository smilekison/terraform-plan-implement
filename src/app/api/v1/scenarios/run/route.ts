import {NextResponse} from "next/server";
import {TopologySchema} from "@core/schemas/topology.schema";
import {ScenarioSchema} from "@core/schemas/scenario.schema";
import {runScenario} from "@core/scenarios/runner";

export async function POST(request:Request){
 let body:unknown;
 try{body=await request.json();}catch{return NextResponse.json({error:"Request body must be valid JSON."},{status:400});}
 if(!body||typeof body!=="object")return NextResponse.json({error:"Request body must be an object."},{status:422});
 const input=body as Record<string,unknown>;
 const topology=TopologySchema.safeParse(input.topology);
 const scenario=ScenarioSchema.safeParse(input.scenario);
 if(!topology.success||!scenario.success)return NextResponse.json({error:"Invalid topology or scenario contract.",topologyIssues:topology.success?[]:topology.error.issues,scenarioIssues:scenario.success?[]:scenario.error.issues},{status:422});
 if(!scenario.data.enabled)return NextResponse.json({error:"This scenario is disabled."},{status:409});
 return NextResponse.json({result:runScenario(topology.data,scenario.data),executionMode:"local-logical",mutatesInfrastructure:false});
}
