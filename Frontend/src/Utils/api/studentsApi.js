import { apiClient } from "./client";

const unwrapList = (data) => data.results ?? data;

export const fetchStudents = (params = {}) =>
  apiClient.get("/students/", { params }).then((response) => unwrapList(response.data));

export const fetchStudentById = (id) =>
  apiClient.get(`/students/${id}/`).then((response) => response.data);

export const fetchStudentStats = (params = {}) =>
  apiClient.get("/students/stats/", { params }).then((response) => response.data);

export const fetchStudentYears = () =>
  apiClient.get("/students/years/").then((response) => response.data);

export const createStudent = (data) =>
  apiClient.post("/students/", data).then((response) => response.data);

export const updateStudent = (id, data) =>
  apiClient.patch(`/students/${id}/`, data).then((response) => response.data);

export const deleteStudent = (id) => apiClient.delete(`/students/${id}/`);

export const importStudents = (students) =>
  apiClient.post("/students/import/", { students }).then((response) => response.data);
