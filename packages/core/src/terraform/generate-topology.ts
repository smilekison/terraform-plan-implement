import type {Topology,InfrastructureResource} from "../domain";
import {validateTopology} from "../topology/validate";

export interface GeneratedTerraformFile{name:string;content:string}
export interface GeneratedTerraformBundle{provider:"aws";files:GeneratedTerraformFile[];warnings:string[];resourceCount:number;topologyId:string}
const ident=(value:string)=>value.toLowerCase().replace(/[^a-z0-9_]/g,"_").replace(/^[^a-z_]/,"r_")||"resource";
const quote=(value:string)=>JSON.stringify(value);
const block=(kind:string,name:string,body:string)=>"resource \""+kind+"\" \""+name+"\" {\n"+body.split("\n").map(line=>"  "+line).join("\n")+"\n}\n";
const variable=(name:string,type:string,description:string,required=true,defaultValue?:string)=>"variable \""+name+"\" {\n  type = "+type+"\n  description = "+quote(description)+"\n"+(required?"":"  default = "+(defaultValue??"null")+"\n")+(name.includes("password")?"  sensitive = true\n":"")+"}\n";
const byKind=(topology:Topology,resource:InfrastructureResource,kind:string)=>topology.links.filter(link=>link.source===resource.id||link.target===resource.id).map(link=>topology.resources.find(item=>item.id===(link.source===resource.id?link.target:link.source))).filter((item):item is InfrastructureResource=>!!item&&item.kind===kind);
const connectedSubnet=(topology:Topology,resource:InfrastructureResource)=>byKind(topology,resource,"subnet")[0]??byKind(topology,resource,"firewall").flatMap(firewall=>byKind(topology,firewall,"subnet"))[0];
const connectedVpc=(topology:Topology,resource:InfrastructureResource)=>byKind(topology,resource,"vpc")[0]??byKind(topology,resource,"subnet").map(subnet=>byKind(topology,subnet,"vpc")[0]).find(Boolean)??byKind(topology,resource,"firewall").map(firewall=>byKind(topology,firewall,"vpc")[0]??byKind(topology,firewall,"subnet").map(subnet=>byKind(topology,subnet,"vpc")[0]).find(Boolean)).find(Boolean);
const tagBlock=(resource:InfrastructureResource)=>"tags = {\n    Name = "+quote(resource.name)+"\n    ManagedBy = \"InfraSim\"\n    TopologyId = "+quote(resource.id)+"\n  }";
export function generateAwsTerraform(topology:Topology):GeneratedTerraformBundle{
 const issues=validateTopology(topology);
 const errors=issues.filter(issue=>issue.severity==="error");
 if(errors.length)throw new Error("Resolve topology validation errors before generating Terraform: "+errors.slice(0,5).map(issue=>issue.message).join("; "));
 const warnings=issues.filter(issue=>issue.severity==="warning").map(issue=>issue.message);
 const vars=new Map<string,string>();
 const requiredInputs:string[]=[];
 const inputTypes=new Map<string,string>();
 const resources:string[]=[];
 const outputs:string[]=[];
 const ids=new Map<string,string>();
 const usedAddresses=new Set<string>();
 for(const resource of topology.resources){const address=ident(resource.id);if(usedAddresses.has(address))throw new Error("Resource IDs produce the same Terraform address: "+address);usedAddresses.add(address);ids.set(resource.id,address);}
 const addVar=(name:string,type:string,description:string,required=true,defaultValue?:string)=>{if(!vars.has(name)){vars.set(name,variable(name,type,description,required,defaultValue));inputTypes.set(name,type);if(required)requiredInputs.push(name);}return "var."+name;};
 const awsResources=topology.resources.filter(resource=>resource.kind!=="internet");
 for(const resource of awsResources){
  const name=ids.get(resource.id)!;
  if(resource.kind==="vpc"){
   const cidr=resource.cidr?quote(resource.cidr):addVar("vpc_cidr_"+name,"string","IPv4 CIDR for "+resource.name,false,quote("10.0.0.0/16"));
   if(!resource.cidr)warnings.push(resource.name+": using a default VPC CIDR placeholder; review before applying.");
   resources.push(block("aws_vpc",name,"cidr_block = "+cidr+"\nenable_dns_support = true\nenable_dns_hostnames = true\n"+tagBlock(resource)));
   outputs.push("output \""+name+"_vpc_id\" {\n  value = aws_vpc."+name+".id\n}");
  }
  if(resource.kind==="subnet"){
   const parent=byKind(topology,resource,"vpc")[0];
   const vpcId=parent&&ids.has(parent.id)?"aws_vpc."+ids.get(parent.id)+".id":addVar("vpc_id_"+name,"string","Existing VPC ID for "+resource.name);
   const cidr=resource.cidr?quote(resource.cidr):addVar("subnet_cidr_"+name,"string","IPv4 CIDR for "+resource.name);
   if(!parent)warnings.push(resource.name+": no connected VPC found; generated configuration requires an existing VPC ID.");
   if(!resource.cidr)warnings.push(resource.name+": CIDR must be supplied before planning.");
   const az=addVar("availability_zone","string","AWS availability zone",false,"null");
   resources.push(block("aws_subnet",name,"vpc_id = "+vpcId+"\ncidr_block = "+cidr+"\navailability_zone = "+az+"\n"+tagBlock(resource)));
  }
  if(resource.kind==="gateway"){
   const parent=connectedVpc(topology,resource);
   const vpcId=parent&&ids.has(parent.id)?"aws_vpc."+ids.get(parent.id)+".id":addVar("gateway_vpc_id_"+name,"string","VPC ID to attach "+resource.name);
   const gatewayType=(resource.metadata?.gateway_type??resource.name).toLowerCase();
   if(gatewayType.includes("nat")){
    const subnet=connectedSubnet(topology,resource);
    const subnetId=subnet&&ids.has(subnet.id)?"aws_subnet."+ids.get(subnet.id)+".id":addVar("nat_subnet_id_"+name,"string","Public subnet ID for NAT gateway "+resource.name);
    resources.push(block("aws_eip",name+"_eip","domain = \"vpc\"\n"+tagBlock(resource)));
    resources.push(block("aws_nat_gateway",name,"allocation_id = aws_eip."+name+"_eip.id\nsubnet_id = "+subnetId+"\n"+tagBlock(resource)));
    outputs.push("output \""+name+"_nat_gateway_id\" {\n  value = aws_nat_gateway."+name+".id\n}");
    warnings.push(resource.name+": NAT gateway requires a public subnet, EIP allocation and route-table associations. Review data-transfer charges.");
   }else{
    resources.push(block("aws_internet_gateway",name,"vpc_id = "+vpcId+"\n"+tagBlock(resource)));
    outputs.push("output \""+name+"_internet_gateway_id\" {\n  value = aws_internet_gateway."+name+".id\n}");
   }
   if(!parent)warnings.push(resource.name+": no connected VPC found; generated gateway requires an existing VPC ID.");
  }
  if(resource.kind==="firewall"){
   const parent=connectedVpc(topology,resource);
   const vpcId=parent&&ids.has(parent.id)?"aws_vpc."+ids.get(parent.id)+".id":addVar("firewall_vpc_id_"+name,"string","VPC ID for security group "+resource.name);
   if(!parent)warnings.push(resource.name+": no connected VPC found; supply the VPC ID. Security group rules are intentionally empty by default.");
   resources.push(block("aws_security_group",name,"name = "+quote(name)+"\ndescription = "+quote("InfraSim generated security boundary for "+resource.name)+"\nvpc_id = "+vpcId+"\n"+tagBlock(resource)));
   outputs.push("output \""+name+"_security_group_id\" {\n  value = aws_security_group."+name+".id\n}");
  }
  if(resource.kind==="compute"){
   const subnet=connectedSubnet(topology,resource);
   const firewall=byKind(topology,resource,"firewall")[0];
   const ami=addVar("ami_id_"+name,"string","Reviewed AMI ID for "+resource.name);
   const instanceType=addVar("instance_type_"+name,"string","EC2 instance type for "+resource.name,false,quote("t3.micro"));
   const subnetId=subnet&&ids.has(subnet.id)?"aws_subnet."+ids.get(subnet.id)+".id":addVar("subnet_id_"+name,"string","Subnet ID for "+resource.name);
   const groups=firewall&&ids.has(firewall.id)?"[aws_security_group."+ids.get(firewall.id)+".id]":addVar("security_group_ids_"+name,"list(string)","Security group IDs for "+resource.name,false,"[]");
   if(!subnet)warnings.push(resource.name+": no connected subnet found; supply an existing subnet ID.");
   if(!firewall)warnings.push(resource.name+": no connected firewall found; supply reviewed security group IDs.");
   resources.push(block("aws_instance",name,"ami = "+ami+"\ninstance_type = "+instanceType+"\nsubnet_id = "+subnetId+"\nvpc_security_group_ids = "+groups+"\n"+tagBlock(resource)));
   outputs.push("output \""+name+"_instance_id\" {\n  value = aws_instance."+name+".id\n}");
  }
  if(resource.kind==="load-balancer"){
   const subnetIds=addVar("load_balancer_subnet_ids_"+name,"list(string)","Subnet IDs for the application load balancer");
   const securityGroups=addVar("load_balancer_security_group_ids_"+name,"list(string)","Security group IDs for the application load balancer");
   resources.push(block("aws_lb",name,"name = "+quote(name.replace(/_/g,"-").slice(0,32))+"\ninternal = false\nload_balancer_type = \"application\"\nsubnets = "+subnetIds+"\nsecurity_groups = "+securityGroups+"\n"+tagBlock(resource)));
   const targetName=name+"_tg";
   const vpc=connectedVpc(topology,resource);
   const vpcId=vpc&&ids.has(vpc.id)?"aws_vpc."+ids.get(vpc.id)+".id":addVar("load_balancer_vpc_id_"+name,"string","VPC ID for target group "+resource.name);
   resources.push(block("aws_lb_target_group",targetName,"name = "+quote(targetName.replace(/_/g,"-").slice(0,32))+"\nport = 80\nprotocol = \"HTTP\"\nvpc_id = "+vpcId+"\nhealth_check {\n  path = \"/\"\n  matcher = \"200-399\"\n}\n"+tagBlock(resource)));
   resources.push(block("aws_lb_listener",name+"_http","load_balancer_arn = aws_lb."+name+".arn\nport = 80\nprotocol = \"HTTP\"\ndefault_action {\n  type = \"forward\"\n  target_group_arn = aws_lb_target_group."+targetName+".arn\n}"));
   outputs.push("output \""+name+"_dns_name\" {\n  value = aws_lb."+name+".dns_name\n}");
   warnings.push(resource.name+": generated listener uses HTTP port 80. Configure TLS, certificates, target attachments and security rules before production.");
  }
  if(resource.kind==="database"){
   const dbUser=addVar("db_username_"+name,"string","Database master username for "+resource.name);
   const dbPassword=addVar("db_password_"+name,"string","Database master password for "+resource.name);
   const finalSnapshot=addVar("final_snapshot_identifier_"+name,"string","Unique final snapshot identifier used when destroying "+resource.name);
   const subnetGroup=addVar("db_subnet_group_name_"+name,"string","Existing DB subnet group name for "+resource.name);
   const securityGroups=addVar("db_security_group_ids_"+name,"list(string)","Reviewed DB security group IDs for "+resource.name,false,"[]");
   resources.push(block("aws_db_instance",name,"identifier = "+quote(name)+"\nengine = \"postgres\"\ninstance_class = \"db.t3.micro\"\nallocated_storage = 20\nstorage_encrypted = true\nusername = "+dbUser+"\npassword = "+dbPassword+"\ndb_subnet_group_name = "+subnetGroup+"\nvpc_security_group_ids = "+securityGroups+"\npublicly_accessible = false\nskip_final_snapshot = false\nfinal_snapshot_identifier = "+finalSnapshot+"\ndeletion_protection = true\n"+tagBlock(resource)));
   outputs.push("output \""+name+"_endpoint\" {\n  value = aws_db_instance."+name+".endpoint\n}");
   warnings.push(resource.name+": database is encrypted, private and deletion-protected. Disable deletion protection deliberately before an approved destroy.");
  }
  if(resource.kind==="cache"){
   const subnetGroup=addVar("cache_subnet_group_name_"+name,"string","Existing ElastiCache subnet group name for "+resource.name);
   const securityGroups=addVar("cache_security_group_ids_"+name,"list(string)","Reviewed cache security group IDs for "+resource.name,false,"[]");
   resources.push(block("aws_elasticache_cluster",name,"cluster_id = "+quote(name)+"\nengine = \"redis\"\nnode_type = \"cache.t3.micro\"\nnum_cache_nodes = 1\nparameter_group_name = \"default.redis7\"\nport = 6379\nsubnet_group_name = "+subnetGroup+"\nsecurity_group_ids = "+securityGroups+"\n"+tagBlock(resource)));
   outputs.push("output \""+name+"_cache_address\" {\n  value = aws_elasticache_cluster."+name+".cache_nodes[0].address\n}");
  }
 }
 for(const loadBalancer of topology.resources.filter(resource=>resource.kind==="load-balancer")){
  const lbName=ids.get(loadBalancer.id)!;
  const targetName=lbName+"_tg";
  for(const compute of byKind(topology,loadBalancer,"compute")){
   const computeName=ids.get(compute.id);
   if(computeName)resources.push(block("aws_lb_target_group_attachment",lbName+"_"+computeName,"target_group_arn = aws_lb_target_group."+targetName+".arn\ntarget_id = aws_instance."+computeName+".id\nport = 80"));
  }
 }
 if(topology.resources.some(resource=>resource.kind==="gateway"))warnings.push("Internet gateways are generated, but route tables, route associations and NAT egress paths must be reviewed and configured separately.");
 const main=["terraform {","  required_version = \">= 1.5.0\"","  required_providers {","    aws = {","      source = \"hashicorp/aws\"","      version = \"~> 5.0\"","    }","  }","}","","provider \"aws\" {","  region = var.aws_region","}","", "# Generated from topology "+topology.id+". Review every assumption before applying.","",resources.join("\n")].join("\n");
 const variables=[variable("aws_region","string","AWS region for this deployment",false,quote(topology.resources[0]?.region||"eu-west-1")),...vars.values()].join("\n");
 const outputFile=outputs.length?outputs.join("\n\n")+"\n":"# No managed resource outputs were generated.\n";
 const tfvarsExample=["# Local variable values for this topology.","# Uncomment and replace each required value before running terraform plan.","# Keep secrets in this local file only; do not commit it.",...requiredInputs.map(name=>inputTypes.get(name)==="list(string)"?"# "+name+" = []":"# "+name+" = \"REPLACE_ME\"")].join("\n")+"\n";
 const readme=["# Generated Terraform bundle","","Generated from InfraSim topology: "+topology.name,"","## Before running Terraform","- Review every generated resource and variable.","- Configure AWS credentials using your normal secure credential chain; do not put secrets in these files.","- Supply every required variable and inspect the exact Terraform plan.","- Security groups are generated with no ingress or egress rules. Add only required least-privilege rules.","- Database deletion protection is enabled. Disable it only through a separately reviewed change.","- The internet node is conceptual and does not create an AWS resource.","- HTTP listener, database, cache, subnet and account assumptions require environment-specific review.","","## Generated resources",...awsResources.map(resource=>"- "+resource.name+" ("+resource.kind+")"),"","## Generator warnings",...(warnings.length?warnings.map(warning=>"- "+warning):["- No additional topology warnings."]),"","This bundle is a reviewed starting point, not a claim of production readiness."].join("\n");
 return {provider:"aws",files:[{name:"main.tf",content:main},{name:"variables.tf",content:variables},{name:"outputs.tf",content:outputFile},{name:"terraform.tfvars",content:tfvarsExample},{name:"README.md",content:readme}],warnings,resourceCount:awsResources.length,topologyId:topology.id};
}
