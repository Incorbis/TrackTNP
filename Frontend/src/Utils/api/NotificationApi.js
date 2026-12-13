import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api";

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.title?.[0] ||
      error.response?.data?.message?.[0] ||
      error.response?.data?.non_field_errors?.[0] ||
      error.message ||
      "Something went wrong.";

    return Promise.reject({
      message,
      fieldErrors: error.response?.data,
      raw: error,
    });
  }
);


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