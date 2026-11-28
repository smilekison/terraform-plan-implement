import type { Project, ProjectEnvironment } from "./types";
export type ProjectFilters = { query: string; environment: ProjectEnvironment | "All" };
export function filterProjects(projects: Project[], filters: ProjectFilters): Project[] {
  const query = filters.query.trim().toLocaleLowerCase();
  return projects.filter((project) => {
    const matchesQuery = !query || [project.name, project.region, project.environment].some((value) => value.toLocaleLowerCase().includes(query));
    return matchesQuery && (filters.environment === "All" || project.environment === filters.environment);
  });
}
export function createProjectId(uuid: string): string { return `project-${uuid}`; }
