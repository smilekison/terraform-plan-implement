"use client";
import {useEffect,useState} from "react";
import {readStoredValue,writeStoredValue} from "./persistent-state";
/** Hydration-safe local persistence that rehydrates whenever the storage key changes. */
export function usePersistentState<T>(key:string,initialValue:T,validate?:(value:unknown)=>value is T):[T,(value:T|((current:T)=>T))=>void,boolean,boolean]{
 const [value,setValue]=useState<T>(initialValue);const [hydratedKey,setHydratedKey]=useState<string|null>(null);const [persisted,setPersisted]=useState(true);const hydrated=hydratedKey===key;
 useEffect(()=>{const result=readStoredValue(window.localStorage,key,initialValue,validate);setValue(result.value);setPersisted(result.status!=="invalid");setHydratedKey(key);
 // Values and validators are part of a key's contract and should remain stable for that key.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[key]);
 useEffect(()=>{if(hydrated)setPersisted(writeStoredValue(window.localStorage,key,value));},[key,value,hydrated]);
 return [value,setValue,hydrated,persisted];
}
