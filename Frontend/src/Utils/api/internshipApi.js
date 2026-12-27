import { apiClient } from "./client";

export const fetchInternships = () =>
  apiClient.get("/internships/").then((res) => res.data.results ?? res.data);

export const createInternship = (formData) =>
  apiClient
    .post("/internships/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);

export const updateInternship = (id, formData) =>
  apiClient
    .patch(`/internships/${id}/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);

export const deleteInternship = (id) => apiClient.delete(`/internships/${id}/`);
