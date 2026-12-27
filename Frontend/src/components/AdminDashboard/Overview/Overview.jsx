import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Users,
  TrendingUp,
  Calendar,
  Shield,
  GraduationCap,
  BarChart3,
  ArrowUpRight,
  Activity,
  Target,
  Award,
  FileText,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useTheme } from "../../../Utils/context/ThemeContext";
import { fetchAdminOverviewStats } from "../../../Utils/api/adminOverviewApi";
import { companyApi } from "../../../Utils/api/companyAPI";
import { parseLpaToRupees } from "../../../Utils/api/driveResults";

// ─── helpers ─────────────────────────────────────────────────────────────────

const formatCurrency = (amount) => {
  if (!amount || amount <= 0) return "—";
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} LPA`;
  return `₹${Number(amount).toLocaleString("en-IN")}`;
};

const formatLpa = (lpa) => (lpa ? `₹${Number(lpa).toFixed(2)} LPA` : "—");

const formatDriveDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const relativeTime = (value) => {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? "s" : ""} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days !== 1 ? "s" : ""} ago`;
};

// ─── component ───────────────────────────────────────────────────────────────

const PlacementOverviewDashboard = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isDarkTheme = theme === "dark";

  const [stats, setStats] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsData, companyList, applicationList] = await Promise.all([
        fetchAdminOverviewStats(),
        companyApi.fetchCompanies(),
        companyApi.fetchDriveApplications(),
      ]);
      setStats(statsData);
      setCompanies(companyList || []);
      setApplications(applicationList || []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Could not load overview data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── derived datasets (all from real API payloads) ─────────────────────────

  const activeDrives = useMemo(
    () =>
      companies
        .filter(
          (c) =>
            c.registration_status === "open" && c.drive_completed !== true
        )
        .slice(0, 5),
    [companies]
  );

  const placementApplications = useMemo(
    () =>
      applications
        .filter((a) => a.outcome === "placement")
        .slice(0, 5),
    [applications]
  );

  const topCompanies = useMemo(() => {
    const counts = {};
    applications
      .filter((a) => a.outcome === "placement")
      .forEach((a) => {
        const name = a.company_name || "Unknown";
        counts[name] = (counts[name] || 0) + 1;
      });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }, [applications]);

  const recentActivity = useMemo(
    () => applications.slice(0, 5),
    [applications]
  );

  // ─── theme maps (unchanged visual language) ────────────────────────────────

  const getLightTheme = () => ({
    background: "bg-gradient-to-br from-slate-50 to-slate-100",
    cardBg: "bg-white",
    cardBorder: "border-slate-200",
    cardShadow: "shadow-md",
    cardHoverShadow: "hover:shadow-xl",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-600",
    textTertiary: "text-slate-400",
    statCard1Gradient: "from-white to-blue-50",
    statCard2Gradient: "from-white to-green-50",
    statCard3Gradient: "from-white to-purple-50",
    statCard4Gradient: "from-white to-amber-50",
    statCard5Gradient: "from-white to-pink-50",
    statCard6Gradient: "from-white to-cyan-50",
    statIcon1Bg: "bg-blue-100",
    statIcon1Text: "text-blue-600",
    statIcon2Bg: "bg-green-100",
    statIcon2Text: "text-green-600",
    statIcon3Bg: "bg-purple-100",
    statIcon3Text: "text-purple-600",
    statIcon4Bg: "bg-amber-100",
    statIcon4Text: "text-amber-600",
    statIcon5Bg: "bg-pink-100",
    statIcon5Text: "text-pink-600",
    statIcon6Bg: "bg-cyan-100",
    statIcon6Text: "text-cyan-600",
    dividerBorder: "border-slate-200",
    buttonBg: "bg-white",
    buttonBorder: "border-slate-300",
    buttonHover: "hover:bg-slate-50",
    tableHeaderBg: "bg-slate-50",
    tableRowHover: "hover:bg-slate-50",
    skeletonBlock: "bg-slate-200 animate-pulse",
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
    statCard1Gradient: "from-slate-800 to-blue-900/30",
    statCard2Gradient: "from-slate-800 to-green-900/30",
    statCard3Gradient: "from-slate-800 to-purple-900/30",
    statCard4Gradient: "from-slate-800 to-amber-900/30",
    statCard5Gradient: "from-slate-800 to-pink-900/30",
    statCard6Gradient: "from-slate-800 to-cyan-900/30",
    statIcon1Bg: "bg-blue-900/30",
    statIcon1Text: "text-blue-400",
    statIcon2Bg: "bg-green-900/30",
    statIcon2Text: "text-green-400",
    statIcon3Bg: "bg-purple-900/30",
    statIcon3Text: "text-purple-400",
    statIcon4Bg: "bg-amber-900/30",
    statIcon4Text: "text-amber-400",
    statIcon5Bg: "bg-pink-900/30",
    statIcon5Text: "text-pink-400",
    statIcon6Bg: "bg-cyan-900/30",
    statIcon6Text: "text-cyan-400",
    dividerBorder: "border-slate-700",
    buttonBg: "bg-slate-700",
    buttonBorder: "border-slate-600",
    buttonHover: "hover:bg-slate-600",
    tableHeaderBg: "bg-slate-800",
    tableRowHover: "hover:bg-slate-800/50",
    skeletonBlock: "bg-slate-700 animate-pulse",
  });

  const themeStyles = isDarkTheme ? getDarkTheme() : getLightTheme();

  // ─── stat cards driven by the aggregate endpoint ───────────────────────────

  const statCards = stats
    ? [
        {
          icon: Building2,
          label: "Total Companies",
          value: stats.total_companies,
          subtitle: `${stats.open_drives} drives open`,
          bgColor: themeStyles.statCard1Gradient,
          iconBg: themeStyles.statIcon1Bg,
          iconColor: themeStyles.statIcon1Text,
        },
        {
          icon: GraduationCap,
          label: "Total Colleges",
          value: stats.total_colleges,
          subtitle: `${stats.completed_drives} drives completed`,
          bgColor: themeStyles.statCard2Gradient,
          iconBg: themeStyles.statIcon2Bg,
          iconColor: themeStyles.statIcon2Text,
        },
        {
          icon: Users,
          label: "Total Staff",
          value: stats.total_staff,
          subtitle: "active staff members",
          bgColor: themeStyles.statCard3Gradient,
          iconBg: themeStyles.statIcon3Bg,
          iconColor: themeStyles.statIcon3Text,
        },
        {
          icon: Target,
          label: "Total Students",
          value: stats.total_students,
          subtitle: `${stats.active_students} active`,
          bgColor: themeStyles.statCard4Gradient,
          iconBg: themeStyles.statIcon4Bg,
          iconColor: themeStyles.statIcon4Text,
        },
        {
          icon: Award,
          label: "Total Placements",
          value: stats.total_placements,
          subtitle: `${stats.placement_rate}% rate`,
          bgColor: themeStyles.statCard5Gradient,
          iconBg: themeStyles.statIcon5Bg,
          iconColor: themeStyles.statIcon5Text,
        },
        {
          icon: TrendingUp,
          label: "Highest Package",
          value: formatLpa(stats.highest_package_lpa),
          subtitle: `avg ${formatLpa(stats.average_package_lpa)}`,
          bgColor: themeStyles.statCard6Gradient,
          iconBg: themeStyles.statIcon6Bg,
          iconColor: themeStyles.statIcon6Text,
        },
      ]
    : [];

  // ─── quick actions wired to real routes ────────────────────────────────────

  const quickActions = [
    {
      icon: Building2,
      label: "Company Drives",
      color: "blue",
      path: "/admindashboard/company/drive",
    },
    {
      icon: FileText,
      label: "Add Company",
      color: "purple",
      path: "/admindashboard/company/add",
    },
    {
      icon: Users,
      label: "Staff Details",
      color: "green",
      path: "/admindashboard/staff",
    },
    {
      icon: Award,
      label: "Placement Results",
      color: "amber",
      path: "/admindashboard/results",
    },
    {
      icon: GraduationCap,
      label: "Student Details",
      color: "pink",
      path: "/admindashboard/student/details",
    },
    {
      icon: BarChart3,
      label: "Notifications",
      color: "cyan",
      path: "/admindashboard/notifications",
    },
  ];

  const actionColorClasses = (color) => ({
    circle:
      color === "blue"
        ? "bg-blue-100 dark:bg-blue-900/30"
        : color === "green"
        ? "bg-green-100 dark:bg-green-900/30"
        : color === "purple"
        ? "bg-purple-100 dark:bg-purple-900/30"
        : color === "amber"
        ? "bg-amber-100 dark:bg-amber-900/30"
        : color === "pink"
        ? "bg-pink-100 dark:bg-pink-900/30"
        : "bg-cyan-100 dark:bg-cyan-900/30",
    icon:
      color === "blue"
        ? "text-blue-600 dark:text-blue-400"
        : color === "green"
        ? "text-green-600 dark:text-green-400"
        : color === "purple"
        ? "text-purple-600 dark:text-purple-400"
        : color === "amber"
        ? "text-amber-600 dark:text-amber-400"
        : color === "pink"
        ? "text-pink-600 dark:text-pink-400"
        : "text-cyan-600 dark:text-cyan-400",
  });

  // ─── shared loading / error renderers ─────────────────────────────────────

  const StatSkeleton = () => (
    <div
      className={`rounded-2xl border ${themeStyles.cardBorder} p-6 shadow-lg bg-gradient-to-br ${themeStyles.statCard1Gradient}`}
    >
      <div className={`h-12 w-12 rounded-xl ${themeStyles.skeletonBlock}`} />
      <div className={`h-3 w-24 mt-4 rounded ${themeStyles.skeletonBlock}`} />
      <div className={`h-7 w-16 mt-2 rounded ${themeStyles.skeletonBlock}`} />
    </div>
  );

  const ListSkeleton = ({ rows = 4 }) => (
    <div className="p-6 space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className={`h-14 rounded-xl ${themeStyles.skeletonBlock}`}
        />
      ))}
    </div>
  );

  const CardShell = ({ icon: Icon, iconBg, iconText, title, subtitle, children }) => (
    <div
      className={`rounded-2xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} overflow-hidden ${themeStyles.cardBg}`}
    >
      <div className={`p-6 border-b ${themeStyles.dividerBorder}`}>
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${iconBg}`}>
            <Icon className={`h-5 w-5 ${iconText}`} />
          </div>
          <div>
            <h2 className={`text-xl font-bold ${themeStyles.textPrimary}`}>
              {title}
            </h2>
            <p className={`text-sm ${themeStyles.textSecondary}`}>{subtitle}</p>
          </div>
        </div>
      </div>
      {children}
    </div>
  );

  return (
    <div className={`min-h-screen ${themeStyles.background} p-6`}>
      <div className="max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
          <div>
            <h1 className={`text-4xl font-bold ${themeStyles.textPrimary}`}>
              Overview
            </h1>
            <p className={`text-sm ${themeStyles.textSecondary} mt-2`}>
              Complete insights into your campus placement ecosystem
            </p>
          </div>
          {!loading && !error && (
            <button
              onClick={loadData}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${themeStyles.buttonBorder} ${themeStyles.buttonBg} ${themeStyles.buttonHover} ${themeStyles.textSecondary} text-sm font-medium transition-colors`}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          )}
        </div>

        {/* Error state */}
        {error && (
          <div
            className={`rounded-2xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} p-6 mb-10 flex flex-col sm:flex-row items-start sm:items-center gap-4`}
          >
            <AlertCircle className="h-6 w-6 text-red-500 shrink-0" />
            <div className="flex-1">
              <p className={`font-semibold ${themeStyles.textPrimary}`}>
                Could not load overview data
              </p>
              <p className={`text-sm ${themeStyles.textSecondary} mt-1`}>
                {error}
              </p>
            </div>
            <button
              onClick={loadData}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors`}
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        )}

        {/* Main Stats Grid */}
        {!error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-10">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <StatSkeleton key={i} />)
              : statCards.map((stat, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border ${themeStyles.cardBorder} p-6 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm bg-gradient-to-br ${stat.bgColor}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div
                        className={`h-12 w-12 ${stat.iconBg} rounded-xl flex items-center justify-center flex-shrink-0`}
                      >
                        <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
                      </div>
                    </div>
                    <p
                      className={`text-sm font-medium ${themeStyles.textSecondary}`}
                    >
                      {stat.label}
                    </p>
                    <h3
                      className={`text-2xl font-bold ${themeStyles.textPrimary} mt-1`}
                    >
                      {stat.value}
                    </h3>
                    <p className={`text-xs ${themeStyles.textTertiary} mt-1`}>
                      {stat.subtitle}
                    </p>
                  </div>
                ))}
          </div>
        )}

        {/* Two Column Layout */}
        {!error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
            {/* Active Drives */}
            <CardShell
              icon={Calendar}
              iconBg={themeStyles.statIcon1Bg}
              iconText={themeStyles.statIcon1Text}
              title="Active Drives"
              subtitle="Current recruitment drives"
            >
              {loading ? (
                <ListSkeleton />
              ) : activeDrives.length === 0 ? (
                <div className="p-6">
                  <p className={`text-sm ${themeStyles.textSecondary}`}>
                    No drives are currently open for registration.
                  </p>
                </div>
              ) : (
                <div className="p-6 space-y-4">
                  {activeDrives.map((company) => (
                    <div
                      key={company.id}
                      className={`p-4 rounded-xl border ${themeStyles.cardBorder} ${themeStyles.tableRowHover} transition-all`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className={`font-bold ${themeStyles.textPrimary}`}>
                            {company.company_name || "Unnamed drive"}
                          </h3>
                          <p
                            className={`text-sm ${themeStyles.textSecondary} mt-1`}
                          >
                            {company.job_profile || "—"} ·{" "}
                            {formatDriveDate(company.date)}
                          </p>
                        </div>
                        <ArrowUpRight
                          className={`h-5 w-5 ${themeStyles.textTertiary}`}
                        />
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className={themeStyles.textSecondary}>
                          Venue: {company.venue || "—"}
                        </span>
                        <span className="font-semibold text-green-600 dark:text-green-400">
                          Selected: {company.total_selected ?? 0}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardShell>

            {/* Top Companies */}
            <CardShell
              icon={BarChart3}
              iconBg={themeStyles.statIcon2Bg}
              iconText={themeStyles.statIcon2Text}
              title="Top Companies"
              subtitle="By finalized placement count"
            >
              {loading ? (
                <ListSkeleton />
              ) : topCompanies.length === 0 ? (
                <div className="p-6">
                  <p className={`text-sm ${themeStyles.textSecondary}`}>
                    No finalized placements recorded yet.
                  </p>
                </div>
              ) : (
                <div className="p-6 space-y-4">
                  {topCompanies.map((company, idx) => (
                    <div
                      key={company.name}
                      className={`flex items-center gap-4 p-4 rounded-xl border ${themeStyles.cardBorder} ${themeStyles.tableRowHover} transition-all`}
                    >
                      <div
                        className={`flex items-center justify-center w-10 h-10 rounded-full ${themeStyles.statIcon2Bg} ${themeStyles.statIcon2Text} font-bold`}
                      >
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <h3 className={`font-bold ${themeStyles.textPrimary}`}>
                          {company.name}
                        </h3>
                        <p className={`text-sm ${themeStyles.textSecondary}`}>
                          {company.count} placement
                          {company.count !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardShell>
          </div>
        )}

        {/* Three Column Layout */}
        {!error && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
            {/* Recent Placements */}
            <div className="lg:col-span-2">
              <CardShell
                icon={Award}
                iconBg={themeStyles.statIcon5Bg}
                iconText={themeStyles.statIcon5Text}
                title="Recent Placements"
                subtitle="Latest finalized placement decisions"
              >
                {loading ? (
                  <ListSkeleton rows={5} />
                ) : placementApplications.length === 0 ? (
                  <div className="p-6">
                    <p className={`text-sm ${themeStyles.textSecondary}`}>
                      No finalized placements recorded yet.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className={themeStyles.tableHeaderBg}>
                        <tr>
                          <th
                            className={`px-6 py-4 text-left text-xs font-medium ${themeStyles.textSecondary} uppercase tracking-wider`}
                          >
                            Student
                          </th>
                          <th
                            className={`px-6 py-4 text-left text-xs font-medium ${themeStyles.textSecondary} uppercase tracking-wider`}
                          >
                            College
                          </th>
                          <th
                            className={`px-6 py-4 text-left text-xs font-medium ${themeStyles.textSecondary} uppercase tracking-wider`}
                          >
                            Company
                          </th>
                          <th
                            className={`px-6 py-4 text-right text-xs font-medium ${themeStyles.textSecondary} uppercase tracking-wider`}
                          >
                            Package
                          </th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${themeStyles.dividerBorder}`}>
                        {placementApplications.map((application) => (
                          <tr
                            key={application.id}
                            className={`${themeStyles.tableRowHover} transition-colors`}
                          >
                            <td
                              className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${themeStyles.textPrimary}`}
                            >
                              {application.student_name || "Student"}
                            </td>
                            <td
                              className={`px-6 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}
                            >
                              {application.college_name || "—"}
                            </td>
                            <td
                              className={`px-6 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}
                            >
                              {application.company_name || "—"}
                            </td>
                            <td
                              className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${themeStyles.textPrimary} text-right`}
                            >
                              {formatCurrency(
                                parseLpaToRupees(application.salary_offered)
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardShell>
            </div>

            {/* Recent Activity */}
            <CardShell
              icon={Activity}
              iconBg={themeStyles.statIcon4Bg}
              iconText={themeStyles.statIcon4Text}
              title="Recent Activity"
              subtitle="Latest drive applications"
            >
              {loading ? (
                <ListSkeleton rows={5} />
              ) : recentActivity.length === 0 ? (
                <div className="p-6">
                  <p className={`text-sm ${themeStyles.textSecondary}`}>
                    No drive applications recorded yet.
                  </p>
                </div>
              ) : (
                <div className="p-6 space-y-4">
                  {recentActivity.map((activity) => {
                    const outcome = activity.outcome;
                    const Icon =
                      outcome === "placement"
                        ? Award
                        : outcome === "internship"
                        ? TrendingUp
                        : outcome === "not_selected"
                        ? Shield
                        : Users;
                    const iconBg =
                      outcome === "placement"
                        ? themeStyles.statIcon5Bg
                        : outcome === "internship"
                        ? themeStyles.statIcon1Bg
                        : themeStyles.statIcon6Bg;
                    const iconText =
                      outcome === "placement"
                        ? themeStyles.statIcon5Text
                        : themeStyles.statIcon1Text;
                    return (
                      <div
                        key={activity.id}
                        className={`flex gap-3 p-3 rounded-xl ${themeStyles.tableRowHover} transition-all`}
                      >
                        <div
                          className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${iconBg}`}
                        >
                          <Icon className={`h-4 w-4 ${iconText}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-medium ${themeStyles.textPrimary} line-clamp-2`}
                          >
                            {activity.student_name || "A student"} registered
                            for {activity.company_name || "a drive"}
                          </p>
                          <p
                            className={`text-xs ${themeStyles.textTertiary} mt-1`}
                          >
                            {relativeTime(activity.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardShell>
          </div>
        )}

        {/* Quick Actions */}
        {!error && (
          <div
            className={`rounded-2xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} overflow-hidden ${themeStyles.cardBg}`}
          >
            <div className={`p-6 border-b ${themeStyles.dividerBorder}`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${themeStyles.statIcon6Bg}`}>
                  <FileText
                    className={`h-5 w-5 ${themeStyles.statIcon6Text}`}
                  />
                </div>
                <div>
                  <h2 className={`text-xl font-bold ${themeStyles.textPrimary}`}>
                    Quick Actions
                  </h2>
                  <p className={`text-sm ${themeStyles.textSecondary}`}>
                    Common management tasks
                  </p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {quickActions.map((action) => {
                  const colors = actionColorClasses(action.color);
                  return (
                    <button
                      key={action.label}
                      onClick={() => navigate(action.path)}
                      className={`flex flex-col items-center justify-center p-6 rounded-xl border ${themeStyles.cardBorder} ${themeStyles.buttonHover} transition-all group`}
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-all group-hover:scale-110 ${colors.circle}`}
                      >
                        <action.icon className={`h-6 w-6 ${colors.icon}`} />
                      </div>
                      <span
                        className={`text-sm font-medium ${themeStyles.textPrimary} text-center`}
                      >
                        {action.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlacementOverviewDashboard;
