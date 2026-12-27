import { apiClient } from "./client";

const unwrap = (data) => data?.results ?? data ?? [];

export const collegeCoordinatorApi = {
  fetchStudents: async () => unwrap((await apiClient.get("/students/")).data),
  fetchCompanies: async () => unwrap((await apiClient.get("/companies/")).data),
  fetchApplications: async () => unwrap((await apiClient.get("/drive-applications/")).data),
  fetchOverview: async () => (await apiClient.get("/admin/overview-stats/")).data,
  fetchEvents: async () => unwrap((await apiClient.get("/events/")).data),
  fetchProfile: async () => (await apiClient.get("/staff/me/")).data,
  fetchOfferLetters: async () => unwrap((await apiClient.get("/coordinator/offer-letters/")).data),
};

export default collegeCoordinatorApi;
