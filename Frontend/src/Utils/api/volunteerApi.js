import { apiClient } from "./client";

export const fetchVolunteerProfile = async () => {
  const { data } = await apiClient.get("/volunteer/me/");
  return data;
};

export const markVolunteerAttendance = async (applicationId, attendanceStatus) => {
  const { data } = await apiClient.patch(
    `/volunteer/applications/${applicationId}/attendance/`,
    { attendance_status: attendanceStatus }
  );
  return data;
};

export const recordVolunteerRoundResult = async (
  applicationId,
  roundId,
  result
) => {
  const { data } = await apiClient.patch(
    `/volunteer/applications/${applicationId}/round-result/`,
    { round_id: roundId, result }
  );
  return data;
};
