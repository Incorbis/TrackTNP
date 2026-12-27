import { apiClient } from "./client";

/**
 * Aggregate statistics backing the admin Overview page.
 * Backed by GET /api/admin/overview-stats/ (IsAdmin).
 */
export const fetchAdminOverviewStats = () =>
  apiClient.get("/admin/overview-stats/").then((res) => res.data);
