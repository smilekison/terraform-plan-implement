"use client";

import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Grid, Html, Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { PageHeader } from "@/components/ui/page-header";
import { useTopologyModel } from "@/features/topology/model/use-topology-model";
import type { InfrastructureResource, Topology } from "@core/domain";

type Point3D = [number, number, number];

function getResourcePositions(topology: Topology): Record<string, Point3D> {
  const xValues = topology.resources.map((resource) => resource.x);
  const yValues = topology.resources.map((resource) => resource.y);
  const minX = Math.min(...xValues, 0);
  const maxX = Math.max(...xValues, 1);
  const minY = Math.min(...yValues, 0);
  const maxY = Math.max(...yValues, 1);
  const width = Math.max(maxX - minX, 1);
  const height = Math.max(maxY - minY, 1);

  return Object.fromEntries(topology.resources.map((resource) => {
    const x = ((resource.x - minX) / width - 0.5) * 10;
    const y = (0.5 - (resource.y - minY) / height) * 6;
    const z = resource.kind === "database" || resource.kind === "cache" ? -0.8 : 0;
    return [resource.id, [x, y, z] as Point3D];
  }));
}

function ResourceMesh({ resource, position, selected, onSelect }: {
  resource: InfrastructureResource;
  position: Point3D;
  selected: boolean;
  onSelect: () => void;
}) {
  const color = resource.status === "failed"
    ? "#f07878"
    : resource.kind === "database" || resource.kind === "cache"
      ? "#e7bc79"
      : resource.kind === "internet"
        ? "#79a9ff"
        : "#80e0c1";

  return (
    <group position={position}>
      <mesh onClick={onSelect} castShadow>
        <boxGeometry args={[1.25, 0.75, 0.8]} />
        <meshStandardMaterial color={selected ? "#d6fff0" : color} emissive={color} emissiveIntensity={selected ? 0.35 : 0.12} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[1.6, 0.04, 1.1]} />
        <meshStandardMaterial color="#27394d" />
      </mesh>
      <Html position={[0, 0.65, 0]} center distanceFactor={9}>
        <div style={{ whiteSpace: "nowrap", fontSize: 11, color: "#e8f2ff", background: "#0b1422dd", border: "1px solid #3b536b", borderRadius: 5, padding: "4px 7px" }}>
          {resource.name}
        </div>
      </Html>
    </group>
  );
}

function Scene({ topology, selected, onSelect }: {
  topology: Topology;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const positions = useMemo(() => getResourcePositions(topology), [topology]);
  const links = useMemo(() => topology.links.flatMap((link) => {
    const source = positions[link.source];
    const target = positions[link.target];
    if (!source || !target) return [];
    return [{ id: link.id, points: [new THREE.Vector3(...source), new THREE.Vector3(...target)] as [THREE.Vector3, THREE.Vector3] }];
  }), [topology.links, positions]);

  return (
    <>
      <color attach="background" args={["#0b121d"]} />
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 7, 5]} intensity={2} castShadow />
      <Grid cellSize={1} cellThickness={0.5} sectionSize={5} sectionThickness={1} cellColor="#25374a" sectionColor="#3b536b" fadeDistance={24} infiniteGrid position={[0, -4, 0]} />
      {links.map((link) => <Line key={link.id} points={link.points} color="#80e0c1" lineWidth={1.5} transparent opacity={0.75} />)}
      {topology.resources.map((resource) => (
        <ResourceMesh
          key={resource.id}
          resource={resource}
          position={positions[resource.id] ?? [0, 0, 0]}
          selected={selected === resource.id}
          onSelect={() => onSelect(resource.id)}
        />
      ))}
      <OrbitControls makeDefault enableDamping minDistance={5} maxDistance={24} />
    </>
  );
}

export function Topology3DPage() {
  const [topology] = useTopologyModel();
  const [selected, setSelected] = useState<string | null>(null);
  const resource = topology.resources.find((item) => item.id === selected);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Engineering / spatial view"
        title="3D Infrastructure View"
        description="Explore the same saved infrastructure model as the 2D editor. Select resources and orbit the topology."
        action={<span className="tag">Live workspace model</span>}
      />
      <div className="card" style={{ padding: 8 }}>
        <div style={{ height: 570, borderRadius: 9, overflow: "hidden" }}>
          <Canvas shadows camera={{ position: [8, 7, 11], fov: 48 }}>
            <Scene topology={topology} selected={selected} onSelect={setSelected} />
          </Canvas>
        </div>
        <div className="section-row" style={{ padding: "13px 8px 5px", marginBottom: 0 }}>
          <div>
            <div className="card-title">{resource?.name ?? "Select a resource"}</div>
            <div className="card-sub">{resource ? resource.kind + " · " + resource.region + " · " + resource.status : topology.name}</div>
          </div>
          <span className="tag">{topology.resources.length} resources · {topology.links.length} links</span>
        </div>
      </div>
      <div className="card-sub" style={{ marginTop: 12 }}>
        The 3D view shares the editor&apos;s saved topology model. It visualises structure and status; network behaviour is evaluated by the independent core engine.
      </div>
    </div>
  );
}
