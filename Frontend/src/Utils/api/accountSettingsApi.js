import { apiClient } from "./client";

export const accountSettingsApi = {
  async getProfile() {
    const response = await apiClient.get("/account/settings/");
    return response.data;
  },

  async updateProfile(profile) {
    const response = await apiClient.patch("/account/settings/", profile);
    return response.data;
  },

  async changePassword(passwords) {
    const response = await apiClient.post(
      "/account/change-password/",
      passwords
    );
    return response.data;
  },
};
