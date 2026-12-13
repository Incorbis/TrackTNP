import { apiClient } from "./client";

export const fetchVolunteerProfile = async () => {
  const { data } = await apiClient.get("/volunteer/me/");
  return data;
};
