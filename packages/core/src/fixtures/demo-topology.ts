import type { Topology } from "../domain";
export const demoTopology:Topology={id:"topology-production",name:"Production VPC — eu-west-1",description:"Three-tier application network with isolated data services.",updatedAt:"2026-11-28T09:00:00.000Z",
 resources:[
 {id:"internet",name:"Internet",kind:"internet",region:"global",status:"healthy",x:55,y:170},
 {id:"alb",name:"Public ALB",kind:"load-balancer",region:"eu-west-1",zone:"eu-west-1a",status:"healthy",x:260,y:170},
 {id:"app",name:"App Service",kind:"compute",region:"eu-west-1",zone:"eu-west-1a",status:"healthy",x:480,y:170},
 {id:"cache",name:"Redis Cache",kind:"cache",region:"eu-west-1",zone:"eu-west-1a",status:"healthy",x:690,y:75},
 {id:"db",name:"Primary Database",kind:"database",region:"eu-west-1",zone:"eu-west-1b",status:"healthy",x:690,y:270},
 {id:"firewall",name:"Security Group",kind:"firewall",region:"eu-west-1",status:"healthy",x:480,y:330}
 ],
 links:[{id:"l1",source:"internet",target:"alb",protocol:"HTTPS",port:443},{id:"l2",source:"alb",target:"app",protocol:"HTTP",port:8080},{id:"l3",source:"app",target:"cache",protocol:"TCP",port:6379},{id:"l4",source:"app",target:"db",protocol:"TCP",port:5432},{id:"l5",source:"firewall",target:"app",protocol:"POLICY",port:0}]};
