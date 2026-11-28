import type { Scenario } from "@core/domain";
export const scenarios:Scenario[]=[
{id:"az-failure",name:"Availability zone failure",description:"Simulate loss of an entire availability zone and evaluate recovery paths.",category:"resilience",durationSeconds:180,enabled:true},
{id:"database-latency",name:"Database latency spike",description:"Inject elevated database response times and observe application impact.",category:"performance",durationSeconds:120,enabled:true},
{id:"ingress-audit",name:"Public ingress audit",description:"Inspect internet-facing routes and exposed service ports.",category:"security",durationSeconds:60,enabled:true},
{id:"nat-outage",name:"NAT gateway outage",description:"Validate private subnet egress behaviour when a NAT gateway becomes unavailable.",category:"network",durationSeconds:90,enabled:true}
];
