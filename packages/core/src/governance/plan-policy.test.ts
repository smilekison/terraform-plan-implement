import {describe,expect,it} from "vitest";
import {defaultPlanPolicies,evaluateTerraformPlan} from "./plan-policy";
describe("Terraform plan policies",()=>{
 it("blocks deletions and public exposure",()=>{const r=evaluateTerraformPlan([{address:"aws_s3_bucket.old",type:"aws_s3_bucket",actions:["delete"]},{address:"aws_s3_bucket.public",type:"aws_s3_bucket",actions:["update"],after:{acl:"public-read",tags:{owner:"platform"}}}]);expect(r.allowed).toBe(false);expect(r.counts.critical).toBe(2);});
 it("allows a deletion when destructive change policy is deliberately disabled",()=>{const r=evaluateTerraformPlan([{address:"aws_db_instance.db",type:"aws_db_instance",actions:["delete"]}],defaultPlanPolicies.map(p=>({...p,enabled:p.id!=="deny-destroy"})));expect(r.allowed).toBe(true);});
 it("warns when S3 encryption is not detected",()=>{const r=evaluateTerraformPlan([{address:"aws_s3_bucket.logs",type:"aws_s3_bucket",actions:["create"],after:{tags:{env:"test"}}}]);expect(r.counts.warning).toBe(1);});
});
