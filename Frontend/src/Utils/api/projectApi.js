import { apiClient } from "./client";

export const getProjects = () =>
  apiClient.get("/projects/").then((res) => res.data.results ?? res.data);

export const createProject = (payload) =>
  apiClient.post("/projects/", payload).then((res) => res.data);

// Use PATCH (not PUT) — DRF ModelViewSet does not register a PUT route
export const updateProject = (id, payload) =>
  apiClient.patch(`/projects/${id}/`, payload).then((res) => res.data);

export const deleteProject = (id) => apiClient.delete(`/projects/${id}/`);
