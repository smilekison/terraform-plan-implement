import type { Project } from "./types";

export const initialProjects: Project[] = [
  { id: "project-cloud-platform", name: "Cloud platform production", environment: "Production", region: "eu-west-1", updatedAt: "Updated today", status: "Healthy" },
  { id: "project-customer-portal", name: "Customer portal", environment: "Staging", region: "eu-central-1", updatedAt: "Updated yesterday", status: "Healthy" },
  { id: "project-data-services", name: "Internal data services", environment: "Development", region: "eu-west-1", updatedAt: "Updated 25 Nov", status: "Review" },
];
