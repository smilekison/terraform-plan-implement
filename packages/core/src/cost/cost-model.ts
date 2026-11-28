export type CostInterval="hourly"|"monthly"|"one-time";
export interface CostLineItem { id:string; name:string; category:string; quantity:number; unitRate:number; interval:CostInterval; usageFactor?:number; }
export interface CostEstimateInput { currency:string; monthlyHours?:number; items:CostLineItem[]; }
export interface CostLineEstimate { id:string; name:string; category:string; quantity:number; unitRate:number; interval:CostInterval; monthlyCost:number; annualCost:number; }
export interface CostEstimate { currency:string; monthlyHours:number; recurringMonthly:number; oneTime:number; firstMonthTotal:number; annualRecurring:number; firstYearTotal:number; items:CostLineEstimate[]; byCategory:Record<string,number>; oneTimeByCategory:Record<string,number>; }
const DEFAULT_MONTHLY_HOURS=730;
const MAX_ITEMS=1000;
const MAX_AMOUNT=1_000_000_000_000;
/** Transparent calculator; unit rates are supplied by the user, never fetched or invented. */
export function estimateInfrastructureCost(input:CostEstimateInput):CostEstimate{
 if(!/^[A-Z]{3}$/.test(input.currency))throw new RangeError("Currency must be a three-letter uppercase code.");
 const monthlyHours=input.monthlyHours??DEFAULT_MONTHLY_HOURS;
 if(!Number.isFinite(monthlyHours)||monthlyHours<=0||monthlyHours>744)throw new RangeError("Monthly hours must be greater than 0 and no more than 744.");
 if(input.items.length>MAX_ITEMS)throw new RangeError("A cost model can contain at most 1000 line items.");
 const ids=new Set<string>();
 let recurringMonthly=0,oneTime=0;
 const byCategory:Record<string,number>={};\n const oneTimeByCategory:Record<string,number>={};
 const items=input.items.map(item=>{
  if(!item.id.trim()||!item.name.trim())throw new RangeError("Every cost line item needs an ID and name.");
  if(ids.has(item.id))throw new RangeError("Cost line item IDs must be unique.");
  ids.add(item.id);
  if(!Number.isFinite(item.quantity)||item.quantity<0||!Number.isFinite(item.unitRate)||item.unitRate<0)throw new RangeError("Quantity and unit rate must be finite non-negative numbers.");
  const usageFactor=item.usageFactor??1;
  if(!Number.isFinite(usageFactor)||usageFactor<0||usageFactor>1)throw new RangeError("Usage factor must be between 0 and 1.");
  const base=item.quantity*item.unitRate*usageFactor;
  const monthlyCost=item.interval==="hourly"?base*monthlyHours:item.interval==="monthly"?base:0;
  const annualCost=item.interval==="one-time"?0:monthlyCost*12;
  if(monthlyCost>MAX_AMOUNT||annualCost>MAX_AMOUNT)throw new RangeError("Calculated line item exceeds the supported amount.");
  if(item.interval==="one-time")oneTime+=base;else recurringMonthly+=monthlyCost;
  if(item.interval==="one-time")oneTimeByCategory[item.category]=(oneTimeByCategory[item.category]??0)+base;\n  else byCategory[item.category]=(byCategory[item.category]??0)+monthlyCost;
  return {...item,monthlyCost,annualCost};
 });
 const annualRecurring=recurringMonthly*12;
 const firstMonthTotal=recurringMonthly+oneTime;
 const firstYearTotal=annualRecurring+oneTime;
 if([recurringMonthly,oneTime,annualRecurring,firstMonthTotal,firstYearTotal].some(value=>!Number.isFinite(value)||value>MAX_AMOUNT))throw new RangeError("Total cost exceeds the supported amount.");
 return {currency:input.currency,monthlyHours,recurringMonthly,oneTime,firstMonthTotal,annualRecurring,firstYearTotal,items,byCategory,oneTimeByCategory};
}
