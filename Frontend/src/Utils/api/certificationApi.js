import { apiClient } from "./client";

export const fetchCertifications = () =>
  apiClient.get("/certifications/").then((res) => res.data.results ?? res.data);

export const createCertification = (formData) =>
  apiClient
    .post("/certifications/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);

export const updateCertification = (id, formData) =>
  apiClient
    .patch(`/certifications/${id}/`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);

export const deleteCertification = (id) =>
  apiClient.delete(`/certifications/${id}/`);
