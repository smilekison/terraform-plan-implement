/** Project portfolio contract. Project records currently persist in this browser only. */
export type ProjectEnvironment = "Development" | "Staging" | "Production";
export type ProjectStatus = "Healthy" | "Review";
export type Project = {
  id: string;
  name: string;
  environment: ProjectEnvironment;
  region: string;
  updatedAt: string;
  status: ProjectStatus;
};
