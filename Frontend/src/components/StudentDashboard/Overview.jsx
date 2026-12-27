import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  Award,
  FolderGit2,
  Briefcase,
  TrendingUp,
  Calendar,
  Clock,
  BarChart3,
  Users,
  Building2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useTheme } from "../../Utils/context/ThemeContext";
import { fetchStudentOverviewStats } from "../../Utils/api/studentOverviewApi";
import { fetchOfferLetters } from "../../Utils/api/OfferletterApi";
import { fetchCertifications } from "../../Utils/api/certificationApi";
import { fetchInternships } from "../../Utils/api/internshipApi";
import { getProjects } from "../../Utils/api/projectApi";

const Overview = () => {
  const { theme } = useTheme();
  const isDarkTheme = theme === "dark";

  const [stats, setStats] = useState(null);
  const [offers, setOffers] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [projects, setProjects] = useState([]);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsData, offerList, certList, projectList, internshipList] =
        await Promise.all([
          fetchStudentOverviewStats(),
          fetchOfferLetters(),
          fetchCertifications(),
          getProjects(),
          fetchInternships(),
        ]);
      setStats(statsData);
      setOffers(offerList || []);
      setCertifications(certList || []);
      setProjects(projectList || []);
      setInternships(internshipList || []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Could not load your overview."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ─── theme maps (visual language unchanged) ───────────────────────────────

  const getLightTheme = () => ({
    background: "bg-gradient-to-br from-slate-50 to-slate-100",
    cardBg: "bg-white",
    cardBorder: "border-slate-200",
    cardShadow: "shadow-md",
    cardHoverShadow: "hover:shadow-xl",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-600",
    textTertiary: "text-slate-400",
    headerBg: "bg-white",
    headerBorder: "border-slate-300",
    headerHover: "hover:bg-slate-50",
    statCard1Gradient: "from-white to-blue-50",
    statCard2Gradient: "from-white to-green-50",
    statCard3Gradient: "from-white to-purple-50",
    statCard4Gradient: "from-white to-amber-50",
    statIcon1Bg: "bg-blue-100",
    statIcon1Text: "text-blue-600",
    statIcon2Bg: "bg-green-100",
    statIcon2Text: "text-green-600",
    statIcon3Bg: "bg-purple-100",
    statIcon3Text: "text-purple-600",
    statIcon4Bg: "bg-amber-100",
    statIcon4Text: "text-amber-600",
    sectionHeaderBg: "bg-white",
    offerCardBg: "bg-white",
    offerCardBorder: "border-slate-200",
    offerCardHover: "hover:border-blue-600",
    offerIconBg: "bg-blue-100",
    offerIconColor: "text-blue-600",
    statusFinalBg: "bg-green-500",
    statusPendingBg: "bg-gray-500",
    summaryDivider: "border-slate-200",
    projectCardBg: "bg-white",
    projectCardBorder: "border-slate-200",
    projectCardHover: "hover:border-purple-600",
    projectIconBg: "bg-slate-100",
    techBadgeBg: "bg-purple-100",
    techBadgeText: "text-purple-600",
    certCardBg: "bg-white",
    certCardBorder: "border-slate-200",
    certCardHover: "hover:border-green-600",
    internCardBg: "bg-white",
    internCardBorder: "border-slate-200",
    internCardHover: "hover:border-amber-600",
    activeBadgeBg: "bg-green-100",
    activeBadgeText: "text-green-600",
    activeBadgeBorder: "border-green-200",
    dividerBorder: "border-slate-200",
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
    headerBg: "bg-slate-950",
    headerBorder: "border-slate-700",
    headerHover: "hover:bg-slate-800",
    statCard1Gradient: "from-slate-800 to-blue-900/30",
    statCard2Gradient: "from-slate-800 to-green-900/30",
    statCard3Gradient: "from-slate-800 to-purple-900/30",
    statCard4Gradient: "from-slate-800 to-amber-900/30",
    statIcon1Bg: "bg-blue-900/30",
    statIcon1Text: "text-blue-400",
    statIcon2Bg: "bg-green-900/30",
    statIcon2Text: "text-green-400",
    statIcon3Bg: "bg-purple-900/30",
    statIcon3Text: "text-purple-400",
    statIcon4Bg: "bg-amber-900/30",
    statIcon4Text: "text-amber-400",
    sectionHeaderBg: "bg-slate-900",
    offerCardBg: "bg-slate-950",
    offerCardBorder: "border-slate-800",
    offerCardHover: "hover:border-blue-400",
    offerIconBg: "bg-blue-900/30",
    offerIconColor: "text-blue-400",
    statusFinalBg: "bg-green-600",
    statusPendingBg: "bg-gray-400",
    summaryDivider: "border-slate-800",
    projectCardBg: "bg-slate-950",
    projectCardBorder: "border-slate-800",
    projectCardHover: "hover:border-purple-400",
    projectIconBg: "bg-slate-800",
    techBadgeBg: "bg-purple-900/30",
    techBadgeText: "text-purple-400",
    certCardBg: "bg-slate-950",
    certCardBorder: "border-slate-800",
    certCardHover: "hover:border-green-400",
    internCardBg: "bg-slate-950",
    internCardBorder: "border-slate-700",
    internCardHover: "hover:border-amber-400",
    activeBadgeBg: "bg-green-900/30",
    activeBadgeText: "text-green-400",
    activeBadgeBorder: "border-green-900/20",
    dividerBorder: "border-slate-700",
    skeletonBlock: "bg-slate-700 animate-pulse",
  });

  const themeStyles = isDarkTheme ? getDarkTheme() : getLightTheme();

  // ─── derived datasets (all real API payloads) ─────────────────────────────

  const overallStats = useMemo(() => {
    const totalOffers = offers.length;
    const finalOffers = offers.filter((o) => o.status === "final").length;
    const totalCertifications = certifications.length;
    const totalProjects = projects.length;
    const totalInternships = internships.length;
    const avgPackage =
      stats && stats.offer_letters > 0
        ? stats.average_package_lpa
        : 0;
    const highestPackage =
      stats && stats.offer_letters > 0
        ? stats.highest_package_lpa
        : 0;
    const totalLearningWeeks = certifications.reduce(
      (sum, cert) => sum + Number(cert.duration || 0),
      0
    );
    const uniqueTechs = new Set(
      projects.flatMap((p) =>
        String(p.technologies || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      )
    ).size;
    const today = new Date();
    const activeInternships = internships.filter((i) => {
      const start = new Date(i.start_date);
      const end = new Date(i.end_date);
      return start <= today && end >= today;
    }).length;
    const totalStipend = internships.reduce(
      (sum, i) => sum + Number(i.stipend || 0),
      0
    );
    return {
      totalOffers,
      finalOffers,
      totalCertifications,
      totalProjects,
      totalInternships,
      avgPackage,
      highestPackage,
      totalLearningWeeks,
      activeInternships,
      uniqueTechs,
      totalStipend,
    };
  }, [offers, certifications, projects, internships, stats]);

  const statCards = [
    {
      icon: FileText,
      label: "Total Offers",
      value: overallStats.totalOffers,
      subtitle: `${overallStats.finalOffers} final offer${
        overallStats.finalOffers !== 1 ? "s" : ""
      }`,
      bgColor: themeStyles.statCard1Gradient,
      borderColor: themeStyles.dividerBorder,
      iconBg: themeStyles.statIcon1Bg,
      iconColor: themeStyles.statIcon1Text,
    },
    {
      icon: Award,
      label: "Certifications",
      value: overallStats.totalCertifications,
      subtitle: `${overallStats.totalLearningWeeks} weeks total`,
      bgColor: themeStyles.statCard2Gradient,
      borderColor: themeStyles.dividerBorder,
      iconBg: themeStyles.statIcon2Bg,
      iconColor: themeStyles.statIcon2Text,
    },
    {
      icon: FolderGit2,
      label: "Projects",
      value: overallStats.totalProjects,
      subtitle: `${overallStats.uniqueTechs} technologies`,
      bgColor: themeStyles.statCard3Gradient,
      borderColor: themeStyles.dividerBorder,
      iconBg: themeStyles.statIcon3Bg,
      iconColor: themeStyles.statIcon3Text,
    },
    {
      icon: Briefcase,
      label: "Internships",
      value: overallStats.totalInternships,
      subtitle: `${overallStats.activeInternships} active`,
      bgColor: themeStyles.statCard4Gradient,
      borderColor: themeStyles.dividerBorder,
      iconBg: themeStyles.statIcon4Bg,
      iconColor: themeStyles.statIcon4Text,
    },
  ];

  // ─── shared loading renderers ────────────────────────────────────────────

  const StatSkeleton = () => (
    <div
      className={`rounded-2xl border ${themeStyles.dividerBorder} p-6 shadow-lg bg-gradient-to-br ${themeStyles.statCard1Gradient}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 space-y-2">
          <div className={`h-3 w-24 rounded ${themeStyles.skeletonBlock}`} />
          <div className={`h-8 w-16 rounded ${themeStyles.skeletonBlock}`} />
          <div className={`h-3 w-20 rounded ${themeStyles.skeletonBlock}`} />
        </div>
        <div className={`h-12 w-12 rounded-full ${themeStyles.skeletonBlock}`} />
      </div>
    </div>
  );

  const ListSkeleton = ({ rows = 3 }) => (
    <div className="flex flex-col gap-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`h-16 rounded-xl ${themeStyles.skeletonBlock}`} />
      ))}
    </div>
  );

  const SectionCard = ({ icon: Icon, iconText, title, children }) => (
    <div
      className={`${themeStyles.sectionHeaderBg} border ${themeStyles.cardBorder} rounded-2xl p-6 ${themeStyles.cardShadow} ${themeStyles.cardHoverShadow} transition-shadow`}
    >
      <div className="flex items-center gap-2 mb-6">
        <Icon size={20} className={iconText} />
        <h2 className={`text-xl font-semibold ${themeStyles.textPrimary}`}>
          {title}
        </h2>
      </div>
      {children}
    </div>
  );

  return (
    <div className={`min-h-screen ${themeStyles.background} p-6`}>
      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10">
          <div>
            <h1 className={`text-3xl font-bold ${themeStyles.textPrimary}`}>
              Overview Dashboard
            </h1>
            <p className={`mt-2 ${themeStyles.textSecondary}`}>
              Track your offers, projects, certifications, and internships
            </p>
          </div>
          {!loading && !error && (
            <button
              onClick={loadData}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} ${themeStyles.headerHover} ${themeStyles.textSecondary} text-sm font-medium transition-colors`}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          )}
        </div>

        {/* Error state */}
        {error && (
          <div
            className={`${themeStyles.cardBg} border ${themeStyles.cardBorder} rounded-2xl p-6 mb-10 flex flex-col sm:flex-row items-start sm:items-center gap-4 ${themeStyles.cardShadow}`}
          >
            <AlertCircle className="h-6 w-6 text-red-500 shrink-0" />
            <div className="flex-1">
              <p className={`font-semibold ${themeStyles.textPrimary}`}>
                Could not load your overview
              </p>
              <p className={`text-sm ${themeStyles.textSecondary} mt-1`}>
                {error}
              </p>
            </div>
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        )}

        {/* Stats Grid */}
        {!error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
              : statCards.map((stat, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border ${stat.borderColor} p-6 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm bg-gradient-to-br ${stat.bgColor}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p
                          className={`text-sm font-medium ${themeStyles.textSecondary}`}
                        >
                          {stat.label}
                        </p>
                        <h3
                          className={`text-3xl font-bold ${themeStyles.textPrimary} mt-2`}
                        >
                          {stat.value}
                        </h3>
                        <p className={`text-sm ${themeStyles.textTertiary} mt-1`}>
                          {stat.subtitle}
                        </p>
                      </div>
                      <div
                        className={`h-12 w-12 ${stat.iconBg} rounded-full flex items-center justify-center flex-shrink-0`}
                      >
                        <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
                      </div>
                    </div>
                  </div>
                ))}
          </div>
        )}

        {/* Main Content */}
        {!error && (
          <div className="grid grid-cols-1 gap-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Offers */}
              <SectionCard icon={Building2} iconText={themeStyles.statIcon1Text} title="Job Offers">
                {loading ? (
                  <ListSkeleton />
                ) : offers.length === 0 ? (
                  <p className={`text-sm ${themeStyles.textSecondary}`}>
                    No offer letters recorded yet. Upload one from the Offer
                    Letter page.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {offers.map((offer) => (
                      <div
                        key={offer.id}
                        className={`flex items-center justify-between p-5 ${themeStyles.offerCardBg} rounded-xl border ${themeStyles.offerCardBorder} hover:shadow-md ${themeStyles.offerCardHover} transition-all`}
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`h-12 w-12 ${themeStyles.offerIconBg} rounded-lg flex items-center justify-center flex-shrink-0`}
                          >
                            <Building2
                              size={24}
                              className={themeStyles.offerIconColor}
                            />
                          </div>
                          <div>
                            <h3
                              className={`font-semibold ${themeStyles.textPrimary} text-base`}
                            >
                              {offer.company_name}
                            </h3>
                            <p className={`text-sm ${themeStyles.textSecondary}`}>
                              {offer.company_type}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`font-bold ${themeStyles.textPrimary} text-lg mb-1`}
                          >
                            ₹{offer.package_value} LPA
                          </p>
                          <span
                            className={`px-3 py-1 text-xs font-medium rounded-full ${
                              offer.status === "final"
                                ? themeStyles.statusFinalBg
                                : themeStyles.statusPendingBg
                            } text-white`}
                          >
                            {offer.status === "final" ? "✓ Final Offer" : "Pending"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>

              {/* Summary Stats */}
              <SectionCard icon={BarChart3} iconText={themeStyles.statIcon1Text} title="Summary">
                {loading ? (
                  <ListSkeleton rows={4} />
                ) : (
                  <div>
                    {[
                      {
                        label: "Highest Package",
                        value: highestPackageLabel(overallStats.highestPackage),
                      },
                      {
                        label: "Average Package",
                        value: `${Number(overallStats.avgPackage || 0).toFixed(1)} LPA`,
                      },
                      {
                        label: "Total Stipend",
                        value: `₹${overallStats.totalStipend.toLocaleString("en-IN")}`,
                      },
                      {
                        label: "Placement Status",
                        value: stats?.is_placed
                          ? "Placed"
                          : stats?.placements || stats?.internship_selections
                          ? "Internship selected"
                          : "Not placed yet",
                        icon: TrendingUp,
                      },
                      {
                        label: "Drive Applications",
                        value: String(stats?.applied_drives ?? 0),
                        subtitle:
                          stats?.eligible_open_drives != null
                            ? `${stats.eligible_open_drives} eligible drive${
                                stats.eligible_open_drives !== 1 ? "s" : ""
                              } open`
                            : undefined,
                      },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center justify-between py-4 ${
                          idx < 4 ? `border-b ${themeStyles.summaryDivider}` : ""
                        }`}
                      >
                        <span
                          className={`text-sm font-medium ${themeStyles.textSecondary}`}
                        >
                          {item.subtitle
                            ? `${item.label} — ${item.subtitle}`
                            : item.label}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-bold ${themeStyles.textPrimary} text-lg`}
                          >
                            {item.value}
                          </span>
                          {item.icon && (
                            <item.icon
                              size={16}
                              className={themeStyles.statIcon2Text}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            </div>

            {/* Projects */}
            <SectionCard icon={FolderGit2} iconText={themeStyles.statIcon3Text} title="Projects">
              {loading ? (
                <ListSkeleton />
              ) : projects.length === 0 ? (
                <p className={`text-sm ${themeStyles.textSecondary}`}>
                  No projects added yet. Add one from the Project Details page.
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      className={`p-5 ${themeStyles.projectCardBg} rounded-xl border ${themeStyles.projectCardBorder} hover:shadow-md ${themeStyles.projectCardHover} transition-all`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3
                            className={`font-semibold ${themeStyles.textPrimary} text-base mb-2`}
                          >
                            {project.project_title}
                          </h3>
                          <p
                            className={`text-sm ${themeStyles.textSecondary} leading-relaxed`}
                          >
                            {project.description}
                          </p>
                        </div>
                        <span
                          className={`flex items-center gap-1 px-3 py-1 text-xs border ${themeStyles.cardBorder} rounded-full ${themeStyles.textSecondary} ml-3 flex-shrink-0 ${themeStyles.projectIconBg}`}
                        >
                          <Users size={12} />
                          {project.group_members}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {String(project.technologies || "")
                          .split(",")
                          .map((tech, idx) => (
                            <span
                              key={idx}
                              className={`px-3 py-1 text-xs font-medium rounded-full ${themeStyles.techBadgeBg} ${themeStyles.techBadgeText}`}
                            >
                              {tech.trim()}
                            </span>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Certifications */}
              <SectionCard icon={Award} iconText={themeStyles.statIcon2Text} title="Certifications">
                {loading ? (
                  <ListSkeleton />
                ) : certifications.length === 0 ? (
                  <p className={`text-sm ${themeStyles.textSecondary}`}>
                    No certifications recorded yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {certifications.slice(0, 3).map((cert) => (
                      <div
                        key={cert.id}
                        className={`p-4 ${themeStyles.certCardBg} rounded-xl border ${themeStyles.certCardBorder} hover:shadow-md ${themeStyles.certCardHover} transition-all`}
                      >
                        <h4
                          className={`font-semibold ${themeStyles.textPrimary} text-sm mb-2`}
                        >
                          {cert.certification_name}
                        </h4>
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={`${themeStyles.textSecondary} font-medium`}
                          >
                            {cert.platform}
                          </span>
                          <div
                            className={`flex items-center gap-1 ${themeStyles.textSecondary}`}
                          >
                            <Clock size={12} />
                            <span>{cert.duration} weeks</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>

              {/* Internships */}
              <SectionCard icon={Briefcase} iconText={themeStyles.statIcon4Text} title="Internships">
                {loading ? (
                  <ListSkeleton />
                ) : internships.length === 0 ? (
                  <p className={`text-sm ${themeStyles.textSecondary}`}>
                    No internships recorded yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {internships.map((intern) => {
                      const start = new Date(intern.start_date);
                      const end = new Date(intern.end_date);
                      const today = new Date();
                      const isActive = start <= today && end >= today;
                      return (
                        <div
                          key={intern.id}
                          className={`p-4 ${themeStyles.internCardBg} rounded-xl border ${themeStyles.internCardBorder} hover:shadow-md ${themeStyles.internCardHover} transition-all`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <h4
                              className={`font-semibold ${themeStyles.textPrimary} text-sm`}
                            >
                              {intern.company_name}
                            </h4>
                            {isActive && (
                              <span
                                className={`px-2 py-0.5 text-xs ${themeStyles.activeBadgeBg} ${themeStyles.activeBadgeText} border ${themeStyles.activeBadgeBorder} rounded-full`}
                              >
                                ● Active
                              </span>
                            )}
                          </div>
                          <div
                            className={`flex items-center gap-2 text-xs ${themeStyles.textSecondary} mb-2`}
                          >
                            <Calendar size={12} />
                            <span>
                              {start.toLocaleDateString("en-US", {
                                month: "short",
                                year: "numeric",
                              })}{" "}
                              -{" "}
                              {end.toLocaleDateString("en-US", {
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                          <p
                            className={`text-sm font-medium ${themeStyles.textPrimary}`}
                          >
                            ₹{Number(intern.stipend || 0).toLocaleString(
                              "en-IN"
                            )}
                            /month
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </SectionCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const highestPackageLabel = (lpa) =>
  lpa ? `₹${Number(lpa).toFixed(1)} LPA` : "—";

export default Overview;
