"use client";
import {useMemo,useState} from "react";
import {Canvas} from "@react-three/fiber";
import {Grid,Html,Line,OrbitControls} from "@react-three/drei";
import {PageHeader} from "@/components/ui/page-header";
import {demoTopology} from "@core/fixtures/demo-topology";
import type {InfrastructureResource} from "@core/domain";
import * as THREE from "three";

const positions:Record<string,[number,number,number]>={internet:[-5,0,0],alb:[-2.5,0,0],app:[0,0,0],cache:[3,1.7,0],db:[3,-1.7,0],firewall:[0,-2.6,0]};
function ResourceMesh({resource,position,selected,onSelect}:{resource:InfrastructureResource;position:[number,number,number];selected:boolean;onSelect:()=>void}){
 const color=resource.kind==="database"?"#e7bc79":resource.kind==="firewall"?"#f08d8d":resource.kind==="internet"?"#79a9ff":"#80e0c1";
 return <group position={position}><mesh onClick={onSelect} castShadow><boxGeometry args={[1.25,.75,.8]}/><meshStandardMaterial color={selected?"#d6fff0":color} emissive={color} emissiveIntensity={selected ? 0.35 : 0.12}/></mesh><mesh position={[0,-.5,0]}><boxGeometry args={[1.6,.04,1.1]}/><meshStandardMaterial color="#27394d"/></mesh><Html position={[0,.65,0]} center distanceFactor={9}><div style={{whiteSpace:"nowrap",fontSize:11,color:"#e8f2ff",background:"#0b1422dd",border:"1px solid #3b536b",borderRadius:5,padding:"4px 7px"}}>{resource.name}</div></Html></group>;
}
function Scene({selected,onSelect}:{selected:string|null;onSelect:(id:string)=>void}){
 const points=useMemo(()=>demoTopology.links.map(link=>{const from=positions[link.source]??[0,0,0];const to=positions[link.target]??[0,0,0];return {id:link.id,from:new THREE.Vector3(from[0],from[1],from[2]),to:new THREE.Vector3(to[0],to[1],to[2])};}),[]);
 return <><color attach="background" args={["#0b121d"]}/><ambientLight intensity={1.1}/><directionalLight position={[4,7,5]} intensity={2} castShadow/><Grid cellSize={1} cellThickness={0.5} sectionSize={5} sectionThickness={1} cellColor="#25374a" sectionColor="#3b536b" fadeDistance={24} infiniteGrid position={[0,-3.1,0]}/>{points.map(p=><Line key={p.id} points={[p.from,p.to]} color="#80e0c1" lineWidth={1.5} transparent opacity={.75}/>)}
 {demoTopology.resources.map(r=><ResourceMesh key={r.id} resource={r} position={positions[r.id]??[0,0,0]} selected={selected===r.id} onSelect={()=>onSelect(r.id)}/>)}
 <OrbitControls makeDefault enableDamping minDistance={5} maxDistance={20}/></>;
}
export function Topology3DPage(){
 const [selected,setSelected]=useState<string|null>("app");
 const resource=demoTopology.resources.find(r=>r.id===selected);
 return <div className="page"><PageHeader eyebrow="Engineering / spatial view" title="3D Infrastructure View" description="Explore the same infrastructure model in a spatial scene. Select resources and orbit the topology." action={<span className="tag">3D renderer · Preview</span>}/>
 <div className="card" style={{padding:8}}><div style={{height:570,borderRadius:9,overflow:"hidden"}}><Canvas shadows camera={{position:[8,7,11],fov:48}}><Scene selected={selected} onSelect={setSelected}/></Canvas></div><div className="section-row" style={{padding:"13px 8px 5px",marginBottom:0}}><div><div className="card-title">{resource?.name??"Select a resource"}</div><div className="card-sub">{resource?resource.kind+" · "+resource.region:"Click a 3D resource to inspect it"}</div></div><span className="tag">Orbit · Pan · Zoom</span></div></div>
 <div className="card-sub" style={{marginTop:12}}>The 3D renderer reads the shared topology model; it does not calculate network behaviour. Simulation remains in the independent core engine.</div></div>;
}
