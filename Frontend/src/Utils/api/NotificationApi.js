import { apiClient as client } from "./client";

// ============================================================
// NOTIFICATIONS API
// ============================================================

export const notificationsApi = {

  // ----------------------------------------------------------
  // Fetch notifications
  // Student filtering is handled by the backend using:
  // college + department + year
  // ----------------------------------------------------------
  list: async (params = {}) => {
    const {
      search = "",
      notificationType = "all",
      page = 1,
    } = params;

    const { data } = await client.get(
      "/notifications/",
      {
        params: {
          search,
          notificationType,
          page,
        },
      }
    );

    return data.results ?? data;
  },


  // ----------------------------------------------------------
  // Fetch notification statistics
  // ----------------------------------------------------------
  stats: async () => {
    const { data } = await client.get(
      "/notifications/stats/"
    );

    return data;
  },


  // ----------------------------------------------------------
  // Create notification
  // Used by notification/admin side
  // ----------------------------------------------------------
  create: async (payload) => {
    const { data } = await client.post(
      "/notifications/",
      payload
    );

    return data;
  },


  // ----------------------------------------------------------
  // Delete notification
  // ----------------------------------------------------------
  remove: async (id) => {
    await client.delete(
      `/notifications/${id}/`
    );

    return id;
  },


  // ----------------------------------------------------------
  // Mark notification as read
  // ----------------------------------------------------------
  markRead: async (id) => {
    const { data } = await client.post(
      `/notifications/${id}/mark_read/`
    );

    return data;
  },
};


export default client;