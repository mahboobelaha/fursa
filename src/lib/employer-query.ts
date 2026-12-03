import { queryOptions } from "@tanstack/react-query";
import { getOrganizationAdmin } from "./admin-organizations.functions";
import {
  getOrganization,
  listEmployerProjects,
  getEmployerProject,
  discoverTalent,
  listOrganizationsAdmin,
} from "./employer.functions";
export const organizationQuery = queryOptions({
  queryKey: ["employer", "organization"],
  queryFn: () => getOrganization(),
});
export const employerProjectsQuery = queryOptions({
  queryKey: ["employer", "projects"],
  queryFn: () => listEmployerProjects(),
});
export const employerProjectQuery = (id: string) =>
  queryOptions({
    queryKey: ["employer", "project", id],
    queryFn: () => getEmployerProject({ data: { id } }),
  });
export const talentQuery = (projectId: string) =>
  queryOptions({
    queryKey: ["employer", "talent", projectId],
    queryFn: () => discoverTalent({ data: { projectId } }),
  });
export const organizationsAdminQuery = queryOptions({
  queryKey: ["admin", "organizations"],
  queryFn: () => listOrganizationsAdmin(),
});
export const organizationAdminQuery = (employerId: string) => queryOptions({
  queryKey: ["admin", "organizations", employerId],
  queryFn: () => getOrganizationAdmin({ data: { employerId } }),
});
