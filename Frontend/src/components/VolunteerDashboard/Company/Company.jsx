import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Building2,
  Users,
  Calendar,
  Download,
  Search,
  MapPin,
  Clock,
  AlertCircle,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { useTheme } from "../../../Utils/context/ThemeContext";
import {
  fetchVolunteerProfile,
  markVolunteerAttendance,
  recordVolunteerRoundResult,
} from "../../../Utils/api/volunteerApi";

const Badge = ({ children, variant = "default", theme }) => {
  const baseStyles =
    "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors shadow-sm";
  const lightVariants = {
    default: "bg-gray-200 text-gray-800 border border-gray-300",
    success: "bg-green-600 text-white",
    error: "bg-red-600 text-white",
    warning: "bg-amber-600 text-white",
    info: "bg-blue-600 text-white",
  };
  const darkVariants = {
    default: "bg-gray-800 text-gray-300",
    success: "bg-green-900/30 text-green-400",
    error: "bg-red-900/30 text-red-400",
    warning: "bg-amber-900/30 text-amber-400",
    info: "bg-blue-900/30 text-blue-400",
  };
  const variants = theme === "dark" ? darkVariants : lightVariants;
  return (
    <span className={`${baseStyles} ${variants[variant]}`}>{children}</span>
  );
};

// Derive a display status from the drive's real backend state.
const driveStatus = (drive) => {
  if (drive.drive_completed) return "completed";
  const driveDate = drive.date ? new Date(drive.date) : null;
  if (driveDate && driveDate.getTime() > Date.now()) return "upcoming";
  return "ongoing";
};

const normalizeApplicant = (application) => ({
  id: application.id,
  drive_id: application.drive_id ?? application.company,
  company_name: application.company_name,
  name: application.name || application.student_name || "Student",
  prn_number: application.prn_number,
  department: application.department || application.department_name || "",
  year: application.year,
  outcome: application.outcome || "pending",
  attendance_status: application.attendance_status || "pending",
  rounds: application.rounds || [],
});

const VolunteerDashboard = () => {
  const { theme } = useTheme();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDriveId, setSelectedDriveId] = useState(null);
  const [assignedDrives, setAssignedDrives] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getLightTheme = () => ({
    background: "bg-gradient-to-br from-slate-50 to-slate-100",
    cardBg: "bg-white",
    cardBorder: "border-slate-200",
    cardShadow: "shadow-md",
    cardHoverShadow: "hover:shadow-xl",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-600",
    textTertiary: "text-slate-400",
    inputBg: "bg-white",
    inputBorder: "border-slate-300",
    inputText: "text-slate-900",
    inputPlaceholder: "placeholder:text-slate-400",
    buttonPrimary: "bg-blue-600 hover:bg-blue-700 text-white",
    buttonSecondary: "bg-slate-200 hover:bg-slate-300 text-slate-700",
    statCard1Gradient: "from-white to-blue-50",
    statCard2Gradient: "from-white to-green-50",
    statIcon1Bg: "bg-blue-100",
    statIcon1Text: "text-blue-600",
    statIcon2Bg: "bg-green-100",
    statIcon2Text: "text-green-600",
    tableBorder: "border-slate-200",
    tableHeaderBg: "bg-slate-50",
    tableRowHover: "hover:bg-slate-50",
  });

  const getDarkTheme = () => ({
    background: "bg-gradient-to-br from-slate-950 to-slate-900",
    cardBg: "bg-slate-900",
    cardBorder: "border-slate-700",
    cardShadow: "shadow-lg shadow-black/20",
    cardHoverShadow: "hover:shadow-2xl hover:shadow-black/40",
    textPrimary: "text-slate-50",
    textSecondary: "text-slate-400",
    textTertiary: "text-slate-500",
    inputBg: "bg-slate-950",
    inputBorder: "border-slate-600",
    inputText: "text-slate-50",
    inputPlaceholder: "placeholder:text-slate-500",
    buttonPrimary: "bg-blue-600 hover:bg-blue-700 text-white",
    buttonSecondary: "bg-slate-700 hover:bg-slate-600 text-slate-200",
    statCard1Gradient: "from-slate-800 to-blue-900/30",
    statCard2Gradient: "from-slate-800 to-green-900/30",
    statIcon1Bg: "bg-blue-900/30",
    statIcon1Text: "text-blue-400",
    statIcon2Bg: "bg-green-900/30",
    statIcon2Text: "text-green-400",
    tableBorder: "border-slate-700",
    tableHeaderBg: "bg-slate-800",
    tableRowHover: "hover:bg-slate-800/50",
  });

  const themeStyles = theme === "dark" ? getDarkTheme() : getLightTheme();

  // Load the volunteer's real multi-drive assignment and the merged
  // applicant list across those drives from GET /api/volunteer/me/.
  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const profile = await fetchVolunteerProfile();
      const drives = Array.isArray(profile.assigned_drives)
        ? profile.assigned_drives
        : profile.assigned_drive
        ? [profile.assigned_drive]
        : [];
      setAssignedDrives(drives);
      setApplicants(
        Array.isArray(profile.applicants)
          ? profile.applicants.map(normalizeApplicant)
          : []
      );
      setSelectedDriveId((prev) =>
        prev && drives.some((d) => d.id === prev)
          ? prev
          : drives[0]?.id ?? null
      );
    } catch (err) {
      console.error(err);
      setError("Failed to load your assigned drives.");
      setAssignedDrives([]);
      setApplicants([]);
      setSelectedDriveId(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "upcoming":
        return "info";
      case "ongoing":
        return "warning";
      case "completed":
        return "success";
      default:
        return "default";
    }
  };

  const replaceApplicant = (application) => {
    const updated = normalizeApplicant(application);
    setApplicants((previous) =>
      previous.map((item) =>
        item.id === updated.id ? { ...item, ...updated } : item
      )
    );
  };

  const handleAttendanceChange = async (applicant, attendanceStatus) => {
    try {
      replaceApplicant(
        await markVolunteerAttendance(applicant.id, attendanceStatus)
      );
    } catch (error) {
      setError(
        error.response?.data?.detail ||
          "Could not save attendance. Please try again."
      );
    }
  };

  const handleRoundResult = async (applicant, round, result) => {
    try {
      replaceApplicant(
        await recordVolunteerRoundResult(applicant.id, round.id, result)
      );
    } catch (error) {
      setError(
        error.response?.data?.detail ||
          "Could not save the round result. Please try again."
      );
    }
  };

  const selectedDrive = useMemo(
    () => assignedDrives.find((d) => d.id === selectedDriveId) || null,
    [assignedDrives, selectedDriveId]
  );

  const driveApplicants = useMemo(
    () => applicants.filter((a) => a.drive_id === selectedDriveId),
    [applicants, selectedDriveId]
  );

  const filteredApplicants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return driveApplicants;
    return driveApplicants.filter(
      (a) =>
        (a.name || "").toLowerCase().includes(query) ||
        (a.prn_number || "").toLowerCase().includes(query) ||
        (a.department || "").toLowerCase().includes(query)
    );
  }, [driveApplicants, searchQuery]);

  const exportToCSV = () => {
    if (!selectedDrive) return;

    const headers = [
      "Sr No",
      "PRN No",
      "Name",
      "Department",
      "Year",
      "Company",
      "Outcome",
      "Rounds Marked",
    ];
    const rows = filteredApplicants.map((applicant, index) => {
      const rounds = (applicant.rounds || [])
        .filter((round) => round.result === "passed")
        .map((round) => round.name);
      return [
        index + 1,
        applicant.prn_number,
        applicant.name,
        applicant.department,
        applicant.year,
        applicant.company_name,
        applicant.outcome,
        rounds.length > 0 ? rounds.join(", ") : "None",
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedDrive.company_name}_applicants_${
      new Date().toISOString().split("T")[0]
    }.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const stats = useMemo(() => {
    const totalDrives = assignedDrives.length;
    const upcomingDrives = assignedDrives.filter(
      (d) => driveStatus(d) === "upcoming"
    ).length;
    return { totalDrives, upcomingDrives };
  }, [assignedDrives]);

  return (
    <div className={`min-h-screen ${themeStyles.background}`}>
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${themeStyles.textPrimary}`}>
              Volunteer Dashboard
            </h1>
            <p className={`mt-2 text-sm sm:text-base ${themeStyles.textSecondary}`}>
              Manage attendance for your assigned company drives
            </p>
          </div>
          {!loading && !error && (
            <button
              onClick={loadProfile}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} ${themeStyles.buttonSecondary} text-sm font-medium transition-colors`}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          )}
        </div>

        {error && (
          <div
            className={`rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} p-4 flex items-center gap-3`}
          >
            <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
            <p className={`text-sm ${themeStyles.textSecondary}`}>{error}</p>
          </div>
        )}

        {/* Summary Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div
            className={`rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} bg-gradient-to-br ${themeStyles.statCard1Gradient}`}
          >
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-semibold ${themeStyles.textSecondary} uppercase tracking-wide`}>
                    Assigned Drives
                  </p>
                  <h3 className={`text-3xl font-bold ${themeStyles.textPrimary} mt-2`}>
                    {loading ? "…" : stats.totalDrives}
                  </h3>
                </div>
                <div className={`h-12 w-12 ${themeStyles.statIcon1Bg} rounded-xl flex items-center justify-center`}>
                  <Building2 className={`h-6 w-6 ${themeStyles.statIcon1Text}`} />
                </div>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} bg-gradient-to-br ${themeStyles.statCard2Gradient}`}
          >
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-semibold ${themeStyles.textSecondary} uppercase tracking-wide`}>
                    Upcoming Drives
                  </p>
                  <h3 className={`text-3xl font-bold ${themeStyles.textPrimary} mt-2`}>
                    {loading ? "…" : stats.upcomingDrives}
                  </h3>
                </div>
                <div className={`h-12 w-12 ${themeStyles.statIcon2Bg} rounded-xl flex items-center justify-center`}>
                  <Calendar className={`h-6 w-6 ${themeStyles.statIcon2Text}`} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Drives */}
        <div className={`rounded-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} ${themeStyles.cardShadow}`}>
          <div className="p-6">
            <h2 className={`text-xl font-bold ${themeStyles.textPrimary} mb-6`}>
              Your Assigned Drives
            </h2>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-40 rounded-xl animate-pulse ${themeStyles.tableHeaderBg}`}
                  />
                ))}
              </div>
            ) : assignedDrives.length === 0 ? (
              <div className="text-center py-10">
                <UserCheck className={`h-12 w-12 ${themeStyles.textTertiary} mx-auto mb-3`} />
                <h3 className={`text-lg font-semibold ${themeStyles.textPrimary} mb-2`}>
                  No drives assigned yet
                </h3>
                <p className={themeStyles.textSecondary}>
                  Your coordinator will assign active drives to you; they will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assignedDrives.map((drive) => {
                  const status = driveStatus(drive);
                  return (
                    <div
                      key={drive.id}
                      onClick={() => setSelectedDriveId(drive.id)}
                      className={`border ${themeStyles.cardBorder} rounded-xl p-5 cursor-pointer transition-all ${
                        selectedDriveId === drive.id
                          ? "ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20"
                          : `${themeStyles.cardHoverShadow}`
                      }`}
                    >
                      <div className="flex items-start gap-3 mb-3">
                        <div className={`h-10 w-10 ${themeStyles.statIcon1Bg} rounded-lg flex items-center justify-center flex-shrink-0`}>
                          <Building2 className={`h-5 w-5 ${themeStyles.statIcon1Text}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className={`font-bold ${themeStyles.textPrimary} truncate`}>
                            {drive.company_name}
                          </h3>
                          <p className={`text-sm ${themeStyles.textSecondary} truncate`}>
                            {drive.job_profile || "—"}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className={`h-4 w-4 ${themeStyles.textSecondary}`} />
                          <span className={themeStyles.textSecondary}>
                            {formatDate(drive.date)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className={`h-4 w-4 ${themeStyles.textSecondary}`} />
                          <span className={`${themeStyles.textSecondary} truncate`}>
                            {drive.venue || "—"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className={`h-4 w-4 ${themeStyles.textSecondary}`} />
                          <span className={themeStyles.textSecondary}>
                            {drive.total_registered} registered
                          </span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <Badge variant={getStatusColor(status)} theme={theme}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Applicants / Attendance */}
        {selectedDrive && (
          <div className={`rounded-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} ${themeStyles.cardShadow}`}>
            <div className="p-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <h2 className={`text-xl font-bold ${themeStyles.textPrimary}`}>
                    Applicants - {selectedDrive.company_name}
                  </h2>
                  <p className={`text-sm ${themeStyles.textSecondary} mt-1`}>
                    {filteredApplicants.length} applicant
                    {filteredApplicants.length !== 1 ? "s" : ""} registered
                  </p>
                </div>
                <button
                  onClick={exportToCSV}
                  className={`px-4 py-2 rounded-xl ${themeStyles.buttonPrimary} flex items-center gap-2 transition-colors shadow-sm`}
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
              </div>

              <div className="mb-6">
                <div className="relative">
                  <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${themeStyles.textTertiary} h-4 w-4`} />
                  <input
                    type="text"
                    placeholder="Search by name, PRN or department..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full pl-10 pr-4 py-2.5 border ${themeStyles.inputBorder} rounded-xl ${themeStyles.inputBg} ${themeStyles.inputText} ${themeStyles.inputPlaceholder} focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500`}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={themeStyles.tableHeaderBg}>
                    <tr>
                      <th className={`px-4 py-3 text-left text-xs font-semibold ${themeStyles.textSecondary} uppercase tracking-wider`}>
                        PRN No
                      </th>
                      <th className={`px-4 py-3 text-left text-xs font-semibold ${themeStyles.textSecondary} uppercase tracking-wider`}>
                        Name
                      </th>
                      <th className={`px-4 py-3 text-left text-xs font-semibold ${themeStyles.textSecondary} uppercase tracking-wider`}>
                        Department
                      </th>
                      <th className={`px-4 py-3 text-left text-xs font-semibold ${themeStyles.textSecondary} uppercase tracking-wider hidden sm:table-cell`}>
                        Year
                      </th>
                      <th className={`px-4 py-3 text-left text-xs font-semibold ${themeStyles.textSecondary} uppercase tracking-wider`}>
                        Attendance
                      </th>
                      <th className={`px-4 py-3 text-left text-xs font-semibold ${themeStyles.textSecondary} uppercase tracking-wider`}>
                        Outcome
                      </th>
                      <th className={`px-4 py-3 text-left text-xs font-semibold ${themeStyles.textSecondary} uppercase tracking-wider`}>
                        Rounds Marked
                      </th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${themeStyles.tableBorder}`}>
                    {filteredApplicants.map((applicant) => {
                      const rounds = applicant.rounds || [];
                      const driveRounds = selectedDrive.rounds || rounds;
                      return (
                        <tr key={applicant.id} className={themeStyles.tableRowHover}>
                          <td className={`px-4 py-4 whitespace-nowrap text-sm ${themeStyles.textPrimary} font-medium`}>
                            {applicant.prn_number}
                          </td>
                          <td className={`px-4 py-4 whitespace-nowrap text-sm ${themeStyles.textPrimary} font-medium`}>
                            {applicant.name}
                          </td>
                          <td className={`px-4 py-4 whitespace-nowrap text-sm ${themeStyles.textPrimary}`}>
                            {applicant.department}
                          </td>
                          <td className={`px-4 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary} hidden sm:table-cell`}>
                            {applicant.year}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleAttendanceChange(applicant, "present")}
                                className={`px-2 py-1 rounded text-xs font-semibold ${
                                  applicant.attendance_status === "present"
                                    ? "bg-green-600 text-white"
                                    : themeStyles.buttonSecondary
                                }`}
                              >
                                Present
                              </button>
                              <button
                                onClick={() => handleAttendanceChange(applicant, "absent")}
                                className={`px-2 py-1 rounded text-xs font-semibold ${
                                  applicant.attendance_status === "absent"
                                    ? "bg-red-600 text-white"
                                    : themeStyles.buttonSecondary
                                }`}
                              >
                                Absent
                              </button>
                            </div>
                          </td>
                          <td className={`px-4 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}>
                            <Badge
                              variant={
                                applicant.outcome === "placement"
                                  ? "success"
                                  : applicant.outcome === "internship"
                                  ? "info"
                                  : applicant.outcome === "not_selected"
                                  ? "error"
                                  : "default"
                              }
                              theme={theme}
                            >
                              {(applicant.outcome || "pending")
                                .charAt(0)
                                .toUpperCase() + (applicant.outcome || "pending").slice(1)}
                            </Badge>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="flex flex-wrap gap-2">
                              {driveRounds.map((round, index) => {
                                const previousRounds = driveRounds.filter(
                                  (item) => item.sequence < round.sequence
                                );
                                const canMark =
                                  applicant.attendance_status === "present" &&
                                  previousRounds.every((item) =>
                                    rounds.some(
                                      (saved) =>
                                        saved.id === item.id &&
                                        saved.result === "passed"
                                    )
                                  );
                                const state = rounds.find(
                                  (item) => item.id === round.id
                                )?.result || "pending";
                                return (
                                  <div key={round.id} className="flex items-center gap-1">
                                    <span className={`text-xs ${themeStyles.textSecondary}`}>
                                      {round.name || `Round ${index + 1}`}
                                    </span>
                                    <button
                                      disabled={!canMark}
                                      onClick={() => handleRoundResult(applicant, round, "passed")}
                                      className={`px-2 py-1 rounded text-xs font-semibold ${
                                        state === "passed"
                                          ? "bg-green-600 text-white"
                                          : canMark
                                          ? "bg-green-100 text-green-800"
                                          : "bg-slate-100 text-slate-400 cursor-not-allowed"
                                      }`}
                                    >
                                      Pass
                                    </button>
                                    <button
                                      disabled={!canMark}
                                      onClick={() => handleRoundResult(applicant, round, "failed")}
                                      className={`px-2 py-1 rounded text-xs font-semibold ${
                                        state === "failed"
                                          ? "bg-red-600 text-white"
                                          : canMark
                                          ? "bg-red-100 text-red-800"
                                          : "bg-slate-100 text-slate-400 cursor-not-allowed"
                                      }`}
                                    >
                                      Fail
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredApplicants.length === 0 && (
                  <div className="text-center py-12">
                    <AlertCircle className={`h-12 w-12 ${themeStyles.textTertiary} mx-auto mb-4`} />
                    <h3 className={`text-lg font-semibold ${themeStyles.textPrimary} mb-2`}>
                      No applicants found
                    </h3>
                    <p className={themeStyles.textSecondary}>
                      No students have registered for this drive yet, or adjust your search
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* No Drive Selected State */}
        {!selectedDrive && !loading && !error && (
          <div className={`rounded-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} ${themeStyles.cardShadow}`}>
            <div className="p-12 text-center">
              <UserCheck className={`h-16 w-16 ${themeStyles.textTertiary} mx-auto mb-4`} />
              <h3 className={`text-lg font-semibold ${themeStyles.textPrimary} mb-2`}>
                Select a Drive
              </h3>
              <p className={themeStyles.textSecondary}>
                Choose one of your assigned drives above to manage applicant attendance
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VolunteerDashboard;
