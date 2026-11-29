import type { InfrastructureLink, InfrastructureResource, ResourceKind, Topology } from "@core/domain";
export type TopologyPreset={id:string;name:string;description:string;level:string;resources:Array<[ResourceKind,string,number,number,string?]>;links:Array<[number,number,string]>};
export const topologyPresets:TopologyPreset[]=[
 {id:"three-tier",name:"3-tier web application",level:"Most popular",description:"Public entry, load balancing, private compute and a data tier.",resources:[["internet","Internet",70,150],["gateway","Internet gateway",300,150],["firewall","Network firewall",530,150],["load-balancer","Application load balancer",760,150],["compute","Web application",1010,90],["compute","API service",1010,240],["database","Managed database",1280,165]],links:[[0,1,"HTTPS"],[1,2,"TCP"],[2,3,"HTTPS"],[3,4,"HTTP"],[3,5,"HTTP"],[4,6,"TCP"],[5,6,"TCP"]]},
 {id:"private-network",name:"Private network",level:"Secure baseline",description:"VPC with isolated subnet, firewall, compute and private data store.",resources:[["internet","Internet",70,170],["gateway","NAT gateway",310,170],["vpc","Production VPC",560,170,"10.0.0.0/16"],["subnet","Private subnet",820,170,"10.0.1.0/24"],["firewall","Security boundary",1060,80],["compute","Application server",1060,260],["database","Private database",1320,260]],links:[[0,1,"HTTPS"],[1,2,"TCP"],[2,3,"TCP"],[3,4,"TCP"],[4,5,"TCP"],[5,6,"TCP"]]},
 {id:"simple-web",name:"Simple web server",level:"Beginner",description:"A minimal single-instance web stack with a secure ingress path.",resources:[["internet","Internet",100,170],["gateway","Gateway",390,170],["firewall","Firewall",680,170],["compute","Web server",970,170]],links:[[0,1,"HTTPS"],[1,2,"TCP"],[2,3,"HTTP"]]},
 {id:"app-data",name:"Application + data",level:"Common pattern",description:"Application compute tier connected to a database and cache.",resources:[["internet","Internet",90,170],["load-balancer","Load balancer",370,170],["compute","Application",660,170],["database","Database",980,90],["cache","Cache",980,260]],links:[[0,1,"HTTPS"],[1,2,"HTTP"],[2,3,"TCP"],[2,4,"TCP"]]}
];
export function buildPreset(preset:TopologyPreset,projectId:string,offsetX=0,offsetY=0):Pick<Topology,"resources"|"links">{
 const prefix=`${preset.id}-${crypto.randomUUID().slice(0,12)}`;
 const resources:InfrastructureResource[]=preset.resources.map(([kind,name,x,y,cidr],i)=>({id:`${prefix}-r${i+1}`,name,kind,region:"eu-west-1",status:"healthy",x:x+offsetX,y:y+offsetY,...(cidr?{cidr}:{})}));
 const links:InfrastructureLink[]=preset.links.map(([source,target,protocol],i)=>({id:`${prefix}-l${i+1}`,source:resources[source].id,target:resources[target].id,protocol}));
 return {resources,links};
}
