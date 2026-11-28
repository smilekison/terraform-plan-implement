import {describe,expect,it} from "vitest";
import {estimateInfrastructureCost} from "./cost-model";

describe("infrastructure cost model",()=>{
 const items=[
  {id:"vm",name:"Application VM",category:"compute",quantity:2,unitRate:0.12,interval:"hourly" as const},
  {id:"db",name:"Managed database",category:"database",quantity:1,unitRate:80,interval:"monthly" as const,usageFactor:0.5},
  {id:"setup",name:"Initial setup",category:"services",quantity:1,unitRate:250,interval:"one-time" as const}
 ];
 it("calculates hourly, monthly and one-time costs transparently",()=>{
  const result=estimateInfrastructureCost({currency:"EUR",items});
  expect(result.recurringMonthly).toBeCloseTo(2*0.12*730+40);
  expect(result.oneTime).toBe(250);
  expect(result.firstMonthTotal).toBeCloseTo(465.2);
  expect(result.firstYearTotal).toBeCloseTo((2*0.12*730+40)*12+250);
 });
 it("supports custom monthly hours and usage factors",()=>{
  const result=estimateInfrastructureCost({currency:"USD",monthlyHours:100,items:[items[0]]});
  expect(result.recurringMonthly).toBeCloseTo(24);
 });
 it("rejects duplicate identifiers and invalid usage factors",()=>{
  expect(()=>estimateInfrastructureCost({currency:"USD",items:[items[0],items[0]]})).toThrow("unique");
  expect(()=>estimateInfrastructureCost({currency:"USD",items:[{...items[0],usageFactor:2}]})).toThrow("between 0 and 1");
 });
 it("rejects invalid currencies, rates and monthly-hour bounds",()=>{
  expect(()=>estimateInfrastructureCost({currency:"usd",items:[]})).toThrow("Currency");
  expect(()=>estimateInfrastructureCost({currency:"USD",monthlyHours:745,items:[]})).toThrow("Monthly hours");
  expect(()=>estimateInfrastructureCost({currency:"USD",items:[{...items[0],unitRate:-1}]})).toThrow("non-negative");
 });
 it("groups estimates by category",()=>{
  const result=estimateInfrastructureCost({currency:"EUR",items});
  expect(result.byCategory.compute).toBeCloseTo(175.2);
  expect(result.byCategory.database).toBe(40);
  expect(result.byCategory.services).toBeUndefined();\n  expect(result.oneTimeByCategory.services).toBe(250);
 });
 it("handles an empty model",()=>{
  expect(estimateInfrastructureCost({currency:"USD",items:[]}).firstYearTotal).toBe(0);
 });
});
