import {describe,it,expect} from "vitest";
import {importTerraformPlanJson} from "./terraform-plan-json";

describe("Terraform plan JSON importer",()=>{
  it("maps supported AWS resources without executing Terraform",()=>{
    const result=importTerraformPlanJson(JSON.stringify({resource_changes:[
      {address:"aws_vpc.main",type:"aws_vpc",change:{actions:["create"],after:{cidr_block:"10.0.0.0/16",region:"eu-west-1",tags:{Name:"Main VPC"}}}},
      {address:"aws_instance.api",type:"aws_instance",change:{actions:["create"],after:{region:"eu-west-1"}}}
    ]}));
    expect(result.resources).toHaveLength(2);
    expect(result.resources[0].kind).toBe("vpc");
    expect(result.resources[0].cidr).toBe("10.0.0.0/16");
    expect(result.resources[1].kind).toBe("compute");
  });
  it("skips deleted and unsupported resources with a warning",()=>{
    const result=importTerraformPlanJson(JSON.stringify({resource_changes:[
      {address:"aws_vpc.old",type:"aws_vpc",change:{actions:["delete"],after:null}},
      {address:"random_id.example",type:"random_id",change:{actions:["create"],after:{}}}
    ]}));
    expect(result.resources).toHaveLength(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });
  it("rejects malformed JSON and non-plan JSON",()=>{
    expect(()=>importTerraformPlanJson("{")).toThrow("valid JSON");
    expect(()=>importTerraformPlanJson("{}")).toThrow("resource_changes");
  });
});
