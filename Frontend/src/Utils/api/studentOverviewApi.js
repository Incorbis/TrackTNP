import { apiClient } from "./client";

/**
 * Aggregate statistics backing the student Overview page.
 * Backed by GET /api/student/overview-stats/ (IsStudent).
 */
export const fetchStudentOverviewStats = () =>
  apiClient.get("/student/overview-stats/").then((res) => res.data);

/**
 * The authenticated student's own profile payload (also used by the
 * calendar to scope events to the student's college).
 */
export const fetchStudentProfile = () =>
  apiClient.get("/students/complete-profile/").then((res) => res.data);

/**
 * Persist a profile avatar. The backend stores it on the linked User.
 */
export const uploadStudentProfileImage = (file) => {
  const formData = new FormData();
  formData.append("profile_image", file);
  return apiClient
    .patch("/students/complete-profile/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);
};
