import type {Topology,ResourceKind} from "@core/domain";
import type {StateInspection} from "@/lib/terraform/state-backup";
const resourceKinds:Record<string,ResourceKind>={aws_vpc:"vpc",aws_subnet:"subnet",aws_internet_gateway:"gateway",aws_nat_gateway:"gateway",aws_security_group:"firewall",aws_lb:"load-balancer",aws_instance:"compute",aws_db_instance:"database",aws_elasticache_cluster:"cache"};
const slug=(value:string)=>value.toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,52)||"resource";
export interface StateTopologyMergeResult{topology:Topology;added:number;updated:number;skipped:number}
export function mergeStateInventoryIntoTopology(topology:Topology,inspection:StateInspection,filename:string):StateTopologyMergeResult{
 const resources=[...topology.resources];let added=0,updated=0,skipped=0;
 const known=new Map<string,number>();
 resources.forEach((resource,index)=>{const address=resource.metadata?.terraform_address;if(address)known.set(address,index);});
 for(const stateResource of inspection.resources){
  const kind=resourceKinds[stateResource.type];
  if(!kind||stateResource.mode!=="managed"){skipped++;continue;}
  const metadata={terraform_address:stateResource.address,terraform_type:stateResource.type,terraform_provider:stateResource.provider,terraform_state_instances:String(stateResource.instances),terraform_state_file:filename,terraform_state_imported:"true"};
  const existingIndex=known.get(stateResource.address);
  if(existingIndex!==undefined){const existing=resources[existingIndex];resources[existingIndex]={...existing,metadata:{...existing.metadata,...metadata}};updated++;continue;}
  const baseId="state-"+slug(stateResource.address);let id=baseId;let suffix=2;
  while(resources.some(resource=>resource.id===id)){id=baseId+"-"+suffix;suffix++;}
  const position=resources.length;
  resources.push({id,name:stateResource.address.slice(0,180),kind,region:"unknown",status:"unknown",x:100+(position%3)*280,y:100+Math.floor(position/3)*190,metadata});
  known.set(stateResource.address,resources.length-1);added++;
 }
 return {topology:{...topology,resources,updatedAt:new Date().toISOString()},added,updated,skipped};
}
