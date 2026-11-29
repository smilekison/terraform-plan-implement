import type {InfrastructureResource} from "@core/domain";
import type {CostLineItem} from "@core/cost/cost-model";
const categoryByKind:Record<InfrastructureResource["kind"],string>={internet:"Network",vpc:"Network",subnet:"Network",gateway:"Network",firewall:"Security", "load-balancer":"Load balancing",compute:"Compute",database:"Database",cache:"Cache"};
const intervalByKind:Record<InfrastructureResource["kind"],CostLineItem["interval"]>={internet:"monthly",vpc:"monthly",subnet:"monthly",gateway:"hourly",firewall:"monthly","load-balancer":"hourly",compute:"hourly",database:"monthly",cache:"monthly"};
export function addTopologyResourcesToCostModel(items:CostLineItem[],resources:InfrastructureResource[]):{items:CostLineItem[];added:number}{
 const existing=new Set(items.map(item=>item.id));const additions:CostLineItem[]=[];
 for(const resource of resources){const id="topology-"+resource.id;if(existing.has(id))continue;existing.add(id);additions.push({id,name:resource.name,category:categoryByKind[resource.kind],quantity:1,unitRate:0,interval:intervalByKind[resource.kind],usageFactor:1});}
 return {items:[...items,...additions],added:additions.length};
}
