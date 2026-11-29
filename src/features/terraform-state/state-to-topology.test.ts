import {describe,expect,it} from "vitest";
import type {Topology} from "@core/domain";
import type {StateInspection} from "@/lib/terraform/state-backup";
import {mergeStateInventoryIntoTopology} from "./state-to-topology";
const topology:Topology={id:"t",name:"Demo",description:"Demo",updatedAt:"2026-01-01T00:00:00.000Z",resources:[],links:[]};
const inspection:StateInspection={stateSchemaVersion:4,terraformVersion:"1.9.0",lineage:"lineage",serial:2,resourceCount:3,instanceCount:3,resources:[
{address:"aws_vpc.main",mode:"managed",type:"aws_vpc",provider:"registry.terraform.io/hashicorp/aws",instances:1,instanceAddresses:["aws_vpc.main"]},
{address:"aws_instance.app",mode:"managed",type:"aws_instance",provider:"registry.terraform.io/hashicorp/aws",instances:2,instanceAddresses:["aws_instance.app[0]","aws_instance.app[1]"]},
{address:"data.aws_ami.base",mode:"data",type:"aws_ami",provider:"registry.terraform.io/hashicorp/aws",instances:0,instanceAddresses:[]}
]};
describe("mergeStateInventoryIntoTopology",()=>{
 it("imports supported managed state resources as disconnected topology inventory",()=>{const result=mergeStateInventoryIntoTopology(topology,inspection,"terraform.tfstate");expect(result).toMatchObject({added:2,updated:0,skipped:1});expect(result.topology.resources[0]).toMatchObject({kind:"vpc",status:"unknown",metadata:{terraform_address:"aws_vpc.main",terraform_state_instances:"1"}});expect(result.topology.resources[1]).toMatchObject({kind:"compute",metadata:{terraform_address:"aws_instance.app",terraform_state_instances:"2"}});expect(result.topology.links).toEqual([]);});
 it("updates matching imported resources instead of duplicating them",()=>{const first=mergeStateInventoryIntoTopology(topology,inspection,"terraform.tfstate");const second=mergeStateInventoryIntoTopology(first.topology,inspection,"new-backup.tfstate");expect(second.added).toBe(0);expect(second.updated).toBe(2);expect(second.topology.resources).toHaveLength(2);expect(second.topology.resources[0].metadata?.terraform_state_file).toBe("new-backup.tfstate");});
 it("creates unique IDs for addresses that normalize to the same slug",()=>{const input={...inspection,resources:[inspection.resources[0],{...inspection.resources[0],address:"aws_vpc-main.main"}]};const result=mergeStateInventoryIntoTopology(topology,input,"state.tfstate");expect(new Set(result.topology.resources.map(resource=>resource.id)).size).toBe(2);});
});
