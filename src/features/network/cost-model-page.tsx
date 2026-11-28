"use client";

import { useMemo, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { estimateInfrastructureCost, type CostLineItem } from "@core/cost/cost-model";
import { serializeCostEstimateCsv } from "@core/cost/cost-csv";
import { downloadJson } from "@/lib/files/download-json";

const initialItems:CostLineItem[]=[
 {id:"compute-app",name:"Application compute",category:"Compute",quantity:2,unitRate:0.12,interval:"hourly",usageFactor:1},
 {id:"database",name:"Managed database",category:"Database",quantity:1,unitRate:85,interval:"monthly",usageFactor:1},
 {id:"storage",name:"Object storage",category:"Storage",quantity:500,unitRate:0.00002,interval:"monthly",usageFactor:1},
 {id:"setup",name:"Initial setup",category:"Services",quantity:1,unitRate:250,interval:"one-time",usageFactor:1}
];
const money=(value:number,currency:string)=>new Intl.NumberFormat(undefined,{style:"currency",currency,maximumFractionDigits:2}).format(value);
export function CostModelPage(){
 const [currency,setCurrency]=useState("EUR");
 const [monthlyHours,setMonthlyHours]=useState("730");
 const [items,setItems]=useState<CostLineItem[]>(initialItems);
 const [name,setName]=useState("New cost item");
 const [category,setCategory]=useState("Compute");
 const [quantity,setQuantity]=useState("1");
 const [rate,setRate]=useState("0.1");
 const [interval,setInterval]=useState<CostLineItem["interval"]>("hourly");
 const [error,setError]=useState("");
 const estimate=useMemo(()=>{try{return estimateInfrastructureCost({currency,monthlyHours:Number(monthlyHours),items});}catch{return null;}},[currency,monthlyHours,items]);
 function addItem(){
  const parsedQuantity=Number(quantity),parsedRate=Number(rate);
  if(!name.trim()||!category.trim()||!Number.isFinite(parsedQuantity)||parsedQuantity<0||!Number.isFinite(parsedRate)||parsedRate<0){setError("Enter a name, category and non-negative numeric quantity and unit rate.");return;}
  setItems(current=>[...current,{id:"cost-"+Date.now(),name:name.trim(),category:category.trim(),quantity:parsedQuantity,unitRate:parsedRate,interval,usageFactor:1}]);setError("");setName("New cost item");
 }
 const exportModel=()=>{if(estimate)downloadJson({input:{currency,monthlyHours:Number(monthlyHours),items},estimate},"infrasim-cost-estimate.json");};
 const exportCsv=()=>{if(estimate){const blob=new Blob([serializeCostEstimateCsv(estimate)],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const anchor=document.createElement("a");anchor.href=url;anchor.download="infrasim-cost-estimate.csv";anchor.click();URL.revokeObjectURL(url);}};
 return <div className="page">
  <PageHeader eyebrow="Planning / financial modelling" title="Infrastructure Cost Model" description="Build transparent monthly and annual infrastructure estimates using your own unit rates and usage assumptions." action={<span className="tag">User-supplied rates</span>}/>
  <div className="stat-grid">
   <div className="card"><div className="stat-label">Recurring monthly</div><div className="stat-value">{estimate?money(estimate.recurringMonthly,currency):"—"}</div></div>
   <div className="card"><div className="stat-label">One-time costs</div><div className="stat-value">{estimate?money(estimate.oneTime,currency):"—"}</div></div>
   <div className="card"><div className="stat-label">First month total</div><div className="stat-value">{estimate?money(estimate.firstMonthTotal,currency):"—"}</div></div>
   <div className="card"><div className="stat-label">First year total</div><div className="stat-value">{estimate?money(estimate.firstYearTotal,currency):"—"}</div></div>
  </div>
  <section className="card" style={{marginTop:15}}>
   <div className="section-row"><div><div className="card-title">Model assumptions</div><div className="card-sub">Adjust currency and monthly billable hours</div></div><span className="tag">730 hours by default</span></div>
   <div className="two-col">
    <div><label className="field-label" htmlFor="cost-currency">Currency</label><select id="cost-currency" className="field" value={currency} onChange={event=>setCurrency(event.target.value)}>{["EUR","USD","GBP","NOK","SEK","DKK","NPR"].map(code=><option key={code}>{code}</option>)}</select></div>
    <div><label className="field-label" htmlFor="cost-hours">Monthly hours</label><input id="cost-hours" className="field" type="number" min="1" max="744" value={monthlyHours} onChange={event=>setMonthlyHours(event.target.value)}/></div>
   </div>
  </section>
  <section className="card" style={{marginTop:15}}>
   <div className="section-row"><div><div className="card-title">Cost line items</div><div className="card-sub">Rates are assumptions supplied by you, not live provider quotes</div></div>{estimate&&<div style={{display:"flex",gap:8}}><button className="btn" onClick={exportCsv}><Download size={13}/> Export CSV</button><button className="btn" onClick={exportModel}><Download size={13}/> Export JSON</button></div>}</div>
   <div style={{overflowX:"auto"}}><table className="table"><thead><tr><th>Resource</th><th>Category</th><th>Quantity</th><th>Unit rate</th><th>Interval</th><th>Monthly equivalent</th><th></th></tr></thead><tbody>
    {items.map(item=><tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.category}</td><td>{item.quantity}</td><td>{money(item.unitRate,currency)}</td><td>{item.interval}</td><td>{estimate?money(estimate.items.find(line=>line.id===item.id)?.monthlyCost??0,currency):"—"}</td><td><button className="btn" aria-label={"Remove "+item.name} onClick={()=>setItems(current=>current.filter(line=>line.id!==item.id))}><Trash2 size={13}/></button></td></tr>)}
   </tbody></table></div>
   <div className="two-col" style={{marginTop:17}}>
    <div><label className="field-label" htmlFor="cost-name">New item name</label><input id="cost-name" className="field" value={name} onChange={event=>setName(event.target.value)}/></div>
    <div><label className="field-label" htmlFor="cost-category">Category</label><input id="cost-category" className="field" value={category} onChange={event=>setCategory(event.target.value)}/></div>
    <div><label className="field-label" htmlFor="cost-quantity">Quantity</label><input id="cost-quantity" className="field" type="number" min="0" value={quantity} onChange={event=>setQuantity(event.target.value)}/></div>
    <div><label className="field-label" htmlFor="cost-rate">Unit rate ({currency})</label><input id="cost-rate" className="field" type="number" min="0" step="any" value={rate} onChange={event=>setRate(event.target.value)}/></div>
    <div><label className="field-label" htmlFor="cost-interval">Billing interval</label><select id="cost-interval" className="field" value={interval} onChange={event=>setInterval(event.target.value as CostLineItem["interval"])}><option value="hourly">Hourly</option><option value="monthly">Monthly</option><option value="one-time">One-time</option></select></div>
    <div style={{display:"flex",alignItems:"end"}}><button className="btn btn-primary" onClick={addItem}><Plus size={13}/> Add cost item</button></div>
   </div>
   {error&&<div role="alert" style={{color:"#f0ad9c",fontSize:11,marginTop:10}}>{error}</div>}
   {!estimate&&<div role="alert" style={{color:"#f0ad9c",fontSize:11,marginTop:10}}>Check the currency and monthly-hours assumptions. Hours must be between 1 and 744.</div>}
  </section>
  {estimate&&<section className="card" style={{marginTop:15}}><div className="card-title">Recurring monthly spend by category</div><div className="mini-list" style={{marginTop:10}}>{Object.entries(estimate.byCategory).map(([key,value])=><div className="mini-row" key={key}><span className="mini-main">{key}</span><strong>{money(value,currency)}</strong></div>)}</div></section>}
  <section className="card" style={{marginTop:15}}><div className="card-title">Important assumptions</div><div className="card-sub" style={{marginTop:7}}>This is a scenario calculator, not a cloud pricing feed. It excludes taxes, discounts, commitments, data transfer tiers, regional price differences and provider-specific billing rules unless you model them as separate line items. One-time costs are included in the first month and first year totals, not recurring totals.</div></section>
 </div>;
}
