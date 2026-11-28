"use client";
import {useEffect,useState} from "react";

export function usePersistentState<T>(key:string,initialValue:T,validate?:(value:unknown)=>value is T):[T,(value:T|((current:T)=>T))=>void,boolean]{
 const [value,setValue]=useState<T>(initialValue);
 const [hydrated,setHydrated]=useState(false);
 useEffect(()=>{
  try{const stored=window.localStorage.getItem(key);if(stored!==null){const parsed:unknown=JSON.parse(stored);if(validate&&!validate(parsed))throw new Error("Stored value failed validation.");setValue(parsed as T);}}
  catch{try{window.localStorage.removeItem(key);}catch{/* Storage can be unavailable in restricted browser contexts. */}}
  finally{setHydrated(true);}
 },[key,validate]);
 useEffect(()=>{
  if(!hydrated)return;
  try{window.localStorage.setItem(key,JSON.stringify(value));}
  catch{/* Storage may be disabled or full; in-memory state remains usable. */}
 },[key,value,hydrated]);
 return [value,setValue,hydrated];
}
