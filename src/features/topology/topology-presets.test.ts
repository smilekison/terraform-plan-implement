import {describe,expect,it} from "vitest";
import {validateTopology} from "@core/topology/validate";
import type {Topology} from "@core/domain";
import {buildPreset,topologyPresets} from "./topology-presets";

describe("starter topology templates",()=>{
 it("provides the expected common architecture patterns",()=>{
  expect(topologyPresets.map(preset=>preset.id)).toEqual(["three-tier","private-network","simple-web","app-data"]);
 });
 it.each(topologyPresets)("$name creates unique resource and connection identities",preset=>{
  const built=buildPreset(preset,"project-test");
  expect(new Set(built.resources.map(resource=>resource.id)).size).toBe(built.resources.length);
  expect(new Set(built.links.map(link=>link.id)).size).toBe(built.links.length);
  expect(built.links.every(link=>built.resources.some(resource=>resource.id===link.source)&&built.resources.some(resource=>resource.id===link.target))).toBe(true);
 });
 it.each(topologyPresets)("$name contains no blocking topology validation errors",preset=>{
  const built=buildPreset(preset,"project-test");
  const model:Topology={id:"test-topology",name:preset.name,description:preset.description,updatedAt:new Date().toISOString(),...built};
  expect(validateTopology(model).filter(issue=>issue.severity==="error")).toEqual([]);
 });
});
