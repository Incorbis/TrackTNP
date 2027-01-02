import { apiClient } from "./client";

export const fetchVolunteers = () =>
  apiClient.get("/volunteers/").then((res) => res.data.results ?? res.data);

export const fetchVolunteerById = (id) =>
  apiClient.get(`/volunteers/${id}/`).then((res) => res.data);

export const createVolunteer = (data) =>
  apiClient.post("/volunteers/", data).then((res) => res.data);

export const updateVolunteer = (id, data) =>
  apiClient.patch(`/volunteers/${id}/`, data).then((res) => res.data);

export const deleteVolunteer = (id) =>
  apiClient.delete(`/volunteers/${id}/`);

export const fetchStaff = () =>
  apiClient.get("/staff/").then((res) => res.data.results ?? res.data);

export const fetchMyStaff = () =>
  apiClient.get("/staff/me/").then((res) => res.data);

export const fetchColleges = () =>
  apiClient.get("/colleges/").then((res) => res.data.results ?? res.data);

export const fetchDepartments = (collegeId) =>
  apiClient.get("/departments/", {
    params: collegeId ? { college: collegeId } : {},
  }).then((res) => res.data.results ?? res.data);

export const createStaff = (data) =>
  apiClient.post("/staff/", data).then((res) => res.data);

export const updateStaff = (id, data) =>
  apiClient.patch(`/staff/${id}/`, data).then((res) => res.data);

export const deleteStaff = (id) =>
  apiClient.delete(`/staff/${id}/`);