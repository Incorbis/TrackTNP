import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Bell,
  Send,
  Users,
  Megaphone,
  Trophy,
  AlertTriangle,
  AlertCircle,
  X,
  Search,
  Eye,
  Trash2,
  Clock,
  Loader2,
} from "lucide-react";
import { useTheme } from "../../../Utils/context/ThemeContext";
import { notificationsApi } from "../../../Utils/api/NotificationApi";
import { fetchColleges, fetchDepartments } from "../../../Utils/api/staffApi";
import { fetchStudentYears } from "../../../Utils/api/studentsApi";

// ── Badge ─────────────────────────────────────────────────────────────────────
const Badge = ({ children, variant = "default", className = "", ...props }) => {
  const baseStyles =
    "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold transition-colors shadow-sm";
  const variants = {
    default: "bg-gray-100 text-gray-700",
    success: "bg-green-100 text-green-700",
    error: "bg-red-100 text-red-700",
    warning: "bg-amber-100 text-amber-700",
    info: "bg-blue-100 text-blue-700",
    purple: "bg-purple-100 text-purple-700",
  };
  return (
    <span className={`${baseStyles} ${variants[variant]} ${className}`} {...props}>
      {children}
    </span>
  );
};

// ── Reusable Alert / Confirm Modal ────────────────────────────────────────────
const AppModal = ({ isOpen, type = "alert", title, message, onConfirm, onCancel, t }) => {
  if (!isOpen) return null;
  const isConfirm = type === "confirm";
  return (
    <div className={`fixed inset-0 ${t.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-[60]`}>
      <div className={`w-full max-w-md rounded-2xl shadow-2xl border ${t.modalBg} ${t.cardBorder} p-6`}>
        <div className="flex items-start gap-4 mb-4">
          <div className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center ${isConfirm ? "bg-red-100" : "bg-blue-100"}`}>
            {isConfirm
              ? <Trash2 className="h-5 w-5 text-red-600" />
              : <Bell className="h-5 w-5 text-blue-600" />}
          </div>
          <div className="flex-1">
            <h3 className={`text-lg font-bold ${t.textPrimary} mb-1`}>{title}</h3>
            <p className={`text-sm ${t.textSecondary}`}>{message}</p>
          </div>
          <button
            onClick={onCancel}
            className={`p-1 rounded-lg ${t.buttonHover} ${t.textSecondary} transition-colors`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex gap-3 justify-end mt-6">
          {isConfirm && (
            <button
              onClick={onCancel}
              className={`px-4 py-2 rounded-lg border ${t.buttonBorder} ${t.buttonBg} ${t.buttonHover} ${t.textPrimary} font-medium transition-all`}
            >
              Cancel
            </button>
          )}
          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg font-medium transition-all text-white ${isConfirm ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}`}
          >
            {isConfirm ? "Delete" : "OK"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Field Error ───────────────────────────────────────────────────────────────
const FieldError = ({ error, errorText }) =>
  error ? (
    <p className={`flex items-center gap-1.5 text-xs mt-1.5 ${errorText}`}>
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {error}
    </p>
  ) : null;

// ── Multi-select checkbox group (for target colleges / departments / years) ──
const CheckboxGroup = ({ label, name, options = [], selected, onChange, t, loading = false }) => {
  const toggle = (value) => {
    const next = selected.includes(value)
      ? selected.filter((o) => o !== value)
      : [...selected, value];
    onChange(name, next);
  };
  return (
    <div className="space-y-1.5">
      <label className={`block text-sm font-semibold ${t.textPrimary}`}>
        {label}
        <span className={`ml-1.5 text-xs font-normal ${t.textTertiary}`}>
          (leave empty for all {label.toLowerCase()})
        </span>
      </label>
      <div className={`flex flex-wrap gap-2 p-3 border ${t.inputBorder} rounded-xl ${t.inputBg}`}>
        {loading ? (
          <span className={`text-xs ${t.textTertiary}`}>Loading...</span>
        ) : options.length === 0 ? (
          <span className={`text-xs ${t.textTertiary}`}>No options available</span>
        ) : (
          options.map((option) => {
            const value = typeof option === "object" && option !== null ? option.value : option;
            const optionLabel = typeof option === "object" && option !== null ? option.label : option;
            const active = selected.includes(value);
            return (
              <button
                type="button"
                key={value}
                onClick={() => toggle(value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  active
                    ? "bg-blue-600 border-blue-600 text-white"
                    : `${t.buttonBg} ${t.buttonBorder} ${t.textSecondary} ${t.buttonHover}`
                }`}
              >
                {optionLabel}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

const NOTIFICATION_TYPES = [
  { value: "general", label: "General" },
  { value: "drive", label: "Drive" },
  { value: "result", label: "Result" },
  { value: "urgent", label: "Urgent" },
];

const TYPE_ICON_MAP = { general: Bell, drive: Megaphone, result: Trophy, urgent: AlertTriangle };
const TYPE_BADGE_VARIANT = { general: "default", drive: "info", result: "success", urgent: "error" };

// ── Main Component ────────────────────────────────────────────────────────────
const NotificationAdmin = () => {
  const { theme } = useTheme();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({ totalNotifications: 0, totalRecipients: 0, byType: {} });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [collegeOptions, setCollegeOptions] = useState([]);
  const [departmentOptions, setDepartmentOptions] = useState([]);
  const [yearOptions, setYearOptions] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");

  // App modal state (replaces all alert / confirm)
  const [appModal, setAppModal] = useState({
    isOpen: false, type: "alert", title: "", message: "", onConfirm: null,
  });

  const showAlert = (title, message) =>
    setAppModal({ isOpen: true, type: "alert", title, message, onConfirm: () => setAppModal(m => ({ ...m, isOpen: false })) });

  const showConfirm = (title, message, onConfirm) =>
    setAppModal({
      isOpen: true, type: "confirm", title, message,
      onConfirm: () => { setAppModal(m => ({ ...m, isOpen: false })); onConfirm(); },
    });

  // Notification Form State
  const emptyForm = { title: "", message: "", notificationType: "general", targetColleges: [], targetDepartments: [], targetYears: [], notifyStudents: true, notifyVolunteers: true, notifyCoordinators: true };
  const [notificationForm, setNotificationForm] = useState(emptyForm);

  // ── Themes ──────────────────────────────────────────────────────────────────
  const getLightTheme = () => ({
    background: "bg-gradient-to-br from-slate-50 to-slate-100",
    cardBg: "bg-white", cardBorder: "border-slate-200", cardShadow: "shadow-md", cardHoverShadow: "hover:shadow-xl",
    textPrimary: "text-slate-900", textSecondary: "text-slate-600", textTertiary: "text-slate-400",
    inputBg: "bg-white", inputBorder: "border-slate-300", inputErrorBorder: "border-red-400",
    inputText: "text-slate-900", inputPlaceholder: "placeholder:text-slate-400",
    modalOverlay: "bg-black/60", modalBg: "bg-white", modalHeader: "bg-slate-100", modalHeaderBorder: "border-slate-200",
    emptyStateBg: "bg-slate-100", emptyStateIcon: "text-slate-400",
    statCard1Gradient: "from-white to-blue-50", statCard2Gradient: "from-white to-green-50",
    statCard3Gradient: "from-white to-purple-50", statCard4Gradient: "from-white to-amber-50",
    statIcon1Bg: "bg-blue-100", statIcon1Text: "text-blue-600",
    statIcon2Bg: "bg-green-100", statIcon2Text: "text-green-600",
    statIcon3Bg: "bg-purple-100", statIcon3Text: "text-purple-600",
    statIcon4Bg: "bg-amber-100", statIcon4Text: "text-amber-600",
    dividerBorder: "border-slate-200", buttonBg: "bg-white", buttonBorder: "border-slate-300", buttonHover: "hover:bg-slate-50",
    notificationCardBg: "bg-white", notificationCardBorder: "border-gray-100", notificationCardHover: "hover:border-gray-200",
    iconGradient: "from-blue-50 to-blue-100",
    errorText: "text-red-500", errorBg: "bg-red-50", errorBorder: "border-red-200",
  });

  const getDarkTheme = () => ({
    background: "bg-gradient-to-br from-slate-950 to-slate-900",
    cardBg: "bg-slate-900", cardBorder: "border-slate-700", cardShadow: "shadow-lg shadow-black/20", cardHoverShadow: "hover:shadow-2xl hover:shadow-black/40",
    textPrimary: "text-slate-50", textSecondary: "text-slate-400", textTertiary: "text-slate-500",
    inputBg: "bg-slate-950", inputBorder: "border-slate-600", inputErrorBorder: "border-red-500",
    inputText: "text-slate-50", inputPlaceholder: "placeholder:text-slate-500",
    modalOverlay: "bg-black/80", modalBg: "bg-slate-900", modalHeader: "bg-slate-800", modalHeaderBorder: "border-slate-700",
    emptyStateBg: "bg-slate-800", emptyStateIcon: "text-slate-500",
    statCard1Gradient: "from-slate-800 to-blue-900/30", statCard2Gradient: "from-slate-800 to-green-900/30",
    statCard3Gradient: "from-slate-800 to-purple-900/30", statCard4Gradient: "from-slate-800 to-amber-900/30",
    statIcon1Bg: "bg-blue-900/30", statIcon1Text: "text-blue-400",
    statIcon2Bg: "bg-green-900/30", statIcon2Text: "text-green-400",
    statIcon3Bg: "bg-purple-900/30", statIcon3Text: "text-purple-400",
    statIcon4Bg: "bg-amber-900/30", statIcon4Text: "text-amber-400",
    dividerBorder: "border-slate-700", buttonBg: "bg-slate-700", buttonBorder: "border-slate-600", buttonHover: "hover:bg-slate-600",
    notificationCardBg: "bg-slate-800", notificationCardBorder: "border-slate-700", notificationCardHover: "hover:border-slate-600",
    iconGradient: "from-blue-900/30 to-blue-800/30",
    errorText: "text-red-400", errorBg: "bg-red-900/20", errorBorder: "border-red-700",
  });

  const t = theme === "dark" ? getDarkTheme() : getLightTheme();

  // ── Data loading ────────────────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [list, statsData] = await Promise.all([
        notificationsApi.list({ search: searchQuery, notificationType: filterType }),
        notificationsApi.stats(),
      ]);
      setNotifications(list);
      setStats(statsData);
    } catch (err) {
      setLoadError(err.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filterType]);

  useEffect(() => {
    const timeout = setTimeout(loadData, 300); // debounce search
    return () => clearTimeout(timeout);
  }, [loadData]);

  useEffect(() => {
    if (!showCreateModal) return undefined;
    let cancelled = false;

    setOptionsLoading(true);
    setOptionsError("");
    Promise.all([fetchColleges(), fetchStudentYears()])
      .then(([collegeList, yearList]) => {
        if (cancelled) return;
        setCollegeOptions(
          (collegeList || []).map((college) => ({
            value: String(college.id),
            label: college.code ? `${college.name} (${college.code})` : college.name,
          }))
        );
        setYearOptions(
          (yearList || [])
            .filter((year) => year !== null && String(year).trim() !== "")
            .map((year) => ({ value: String(year), label: String(year) }))
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setOptionsError(err.message || "Failed to load targeting options.");
        }
      })
      .finally(() => {
        if (!cancelled) setOptionsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showCreateModal]);

  useEffect(() => {
    if (!showCreateModal) return undefined;
    let cancelled = false;

    setDepartmentsLoading(true);
    const collegeIds = notificationForm.targetColleges;
    const request = collegeIds.length
      ? Promise.all(collegeIds.map((collegeId) => fetchDepartments(collegeId))).then((lists) => lists.flat())
      : fetchDepartments();

    request
      .then((departmentList) => {
        if (cancelled) return;
        const uniqueDepartments = Array.from(
          new Map((departmentList || []).map((department) => [String(department.id), department])).values()
        );
        const options = uniqueDepartments.map((department) => ({
          value: String(department.id),
          label: `${department.name}${department.code ? ` (${department.code})` : ""} — ${department.college_name}`,
        }));
        setDepartmentOptions(options);

        const validValues = new Set(options.map((option) => option.value));
        setNotificationForm((prev) => {
          const nextDepartments = prev.targetDepartments.filter((value) => validValues.has(value));
          if (nextDepartments.length === prev.targetDepartments.length) return prev;
          return { ...prev, targetDepartments: nextDepartments };
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setDepartmentOptions([]);
          setOptionsError(err.message || "Failed to load departments.");
        }
      })
      .finally(() => {
        if (!cancelled) setDepartmentsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showCreateModal, notificationForm.targetColleges]);

  // ── Filter (client-side safety net; server already filters) ─────────────────
  const filteredNotifications = useMemo(() => notifications, [notifications]);

  // ── Validation ──────────────────────────────────────────────────────────────
  const validate = () => {
    const errors = {};
    const title = notificationForm.title.trim();
    if (!title) errors.title = "Notification title is required.";
    else if (title.length < 5) errors.title = "Title must be at least 5 characters.";
    else if (title.length > 200) errors.title = "Title must not exceed 200 characters.";

    const message = notificationForm.message.trim();
    if (!message) errors.message = "Message is required.";
    else if (message.length < 10) errors.message = "Message must be at least 10 characters.";

    if (
      !notificationForm.notifyStudents &&
      !notificationForm.notifyVolunteers &&
      !notificationForm.notifyCoordinators
    ) {
      errors.audience = "Select at least one recipient group (students, volunteers, or coordinators).";
    }

    return errors;
  };

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const clearFieldError = (name) => {
    if (fieldErrors[name]) setFieldErrors(prev => ({ ...prev, [name]: "" }));
  };

  const setTargetField = (name, value) => setNotificationForm(prev => ({ ...prev, [name]: value }));

  const targetSummary = (n) => {
    const c = n.targetColleges?.length ? n.targetColleges.join(", ") : "All Colleges";
    const d = n.targetDepartments?.length ? n.targetDepartments.join(", ") : "All Departments";
    const y = n.targetYears?.length ? n.targetYears.join(", ") : "All Years";
    return `${c} - ${d} - ${y}`;
  };

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
    setFieldErrors({});
    setNotificationForm(emptyForm);
  };

  const handleCreateNotification = async () => {
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setSubmitting(true);
    try {
      const created = await notificationsApi.create({
        title: notificationForm.title.trim(),
        message: notificationForm.message.trim(),
        notificationType: notificationForm.notificationType,
        targetColleges: notificationForm.targetColleges,
        targetDepartments: notificationForm.targetDepartments,
        targetYears: notificationForm.targetYears,
        notifyStudents: notificationForm.notifyStudents,
        notifyVolunteers: notificationForm.notifyVolunteers,
        notifyCoordinators: notificationForm.notifyCoordinators,
      });
      setNotifications(prev => [created, ...prev]);
      handleCloseCreateModal();
      showAlert("Notification Sent!", "Your notification has been successfully sent to the selected recipients.");
      notificationsApi.stats().then(setStats).catch(() => {});
    } catch (err) {
      if (err.fieldErrors) {
        setFieldErrors({
          title: err.fieldErrors.title?.[0],
          message: err.fieldErrors.message?.[0],
        });
      } else {
        showAlert("Couldn't send notification", err.message || "Something went wrong.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNotification = (id) => {
    showConfirm(
      "Delete Notification",
      "Are you sure you want to delete this notification? This action cannot be undone.",
      async () => {
        try {
          await notificationsApi.remove(id);
          setNotifications(prev => prev.filter(n => n.id !== id));
          notificationsApi.stats().then(setStats).catch(() => {});
        } catch (err) {
          showAlert("Couldn't delete notification", err.message || "Something went wrong.");
        }
      }
    );
  };

  const formatDateTime = (dateString) =>
    dateString
      ? new Date(dateString).toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
      : "—";

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen ${t.background}`}>
      <div className="max-w-full mx-auto p-4 sm:p-6 space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className={`text-2xl sm:text-3xl font-bold ${t.textPrimary}`}>Notification Management</h1>
            <p className={`mt-2 text-sm sm:text-base ${t.textSecondary}`}>
              Send and manage notifications targeted by college, department, and year
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-all shadow-sm hover:shadow-md flex items-center gap-2"
          >
            <Send className="h-4 w-4" />
            Create Notification
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {[
            { label: "Total Notifications", value: stats.totalNotifications, gradient: t.statCard1Gradient, iconBg: t.statIcon1Bg, iconColor: t.statIcon1Text, Icon: Bell },
            { label: "Total Recipients", value: stats.totalRecipients, gradient: t.statCard2Gradient, iconBg: t.statIcon2Bg, iconColor: t.statIcon2Text, Icon: Users },
            { label: "Urgent Sent", value: stats.byType?.urgent ?? 0, gradient: t.statCard3Gradient, iconBg: t.statIcon3Bg, iconColor: t.statIcon3Text, Icon: AlertTriangle },
            { label: "Drives Announced", value: stats.byType?.drive ?? 0, gradient: t.statCard4Gradient, iconBg: t.statIcon4Bg, iconColor: t.statIcon4Text, Icon: Megaphone },
          ].map(({ label, value, gradient, iconBg, iconColor, Icon }) => (
            <div key={label} className={`rounded-xl border ${t.cardBorder} ${t.cardShadow} bg-gradient-to-br ${gradient} transition-all`}>
              <div className="p-4 sm:p-6 flex items-center justify-between">
                <div>
                  <p className={`text-xs sm:text-sm font-semibold ${t.textSecondary} uppercase tracking-wide`}>{label}</p>
                  <h3 className={`text-xl sm:text-3xl font-bold ${t.textPrimary} mt-1 sm:mt-2`}>{value}</h3>
                </div>
                <div className={`h-8 w-8 sm:h-12 sm:w-12 ${iconBg} rounded-xl flex items-center justify-center shrink-0`}>
                  <Icon className={`h-4 w-4 sm:h-6 sm:w-6 ${iconColor}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Search and Filter */}
        <div className={`rounded-2xl border ${t.cardBg} ${t.cardBorder} ${t.cardShadow}`}>
          <div className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${t.textTertiary} h-4 w-4`} />
                <input
                  type="text"
                  placeholder="Search notifications..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 border ${t.inputBorder} rounded-xl ${t.inputBg} ${t.inputText} ${t.inputPlaceholder} focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500`}
                />
              </div>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
                className={`px-4 py-2.5 border ${t.inputBorder} rounded-xl ${t.inputBg} ${t.inputText} focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500`}>
                <option value="all">All Types</option>
                {NOTIFICATION_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className={`rounded-2xl border ${t.cardBg} ${t.cardBorder} ${t.cardShadow}`}>
          <div className="p-4 sm:p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className={`text-lg sm:text-xl font-bold ${t.textPrimary}`}>Recent Notifications</h2>
              <span className={`text-sm ${t.textSecondary}`}>{filteredNotifications.length} notifications</span>
            </div>

            {loading && (
              <div className={`flex items-center justify-center gap-2 py-12 ${t.textSecondary}`}>
                <Loader2 className="h-5 w-5 animate-spin" /> Loading notifications...
              </div>
            )}

            {!loading && loadError && (
              <div className={`text-center py-12 rounded-2xl ${t.errorBg} border ${t.errorBorder}`}>
                <AlertCircle className={`h-8 w-8 mx-auto mb-2 ${t.errorText}`} />
                <p className={t.errorText}>{loadError}</p>
              </div>
            )}

            {!loading && !loadError && (
              <div className="space-y-4">
                {filteredNotifications.map((notification) => {
                  const TypeIcon = TYPE_ICON_MAP[notification.notificationType] || Bell;
                  const readPercentage = notification.recipientCount
                    ? Math.round((notification.readCount / notification.recipientCount) * 100) : 0;
                  return (
                    <div key={notification.id}
                      className={`border ${t.notificationCardBorder} rounded-2xl p-4 sm:p-6 ${t.cardHoverShadow} transition-all duration-200 ${t.notificationCardBg} ${t.notificationCardHover}`}>
                      <div className="flex items-start gap-4">
                        <div className={`h-12 w-12 bg-gradient-to-br ${t.iconGradient} rounded-xl flex items-center justify-center shadow-sm flex-shrink-0`}>
                          <TypeIcon className={`h-6 w-6 ${t.statIcon1Text}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                            <div className="flex-1 min-w-0">
                              <h3 className={`text-lg font-bold ${t.textPrimary} mb-1`}>{notification.title}</h3>
                              <p className={`${t.textSecondary} text-sm line-clamp-2`}>{notification.message}</p>
                            </div>
                            <button onClick={() => handleDeleteNotification(notification.id)}
                              className={`p-2 rounded-lg ${t.buttonBg} border ${t.buttonBorder} ${t.buttonHover} transition-colors`}>
                              <Trash2 className={`h-4 w-4 ${t.textSecondary}`} />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2 mb-4">
                            <Badge variant={TYPE_BADGE_VARIANT[notification.notificationType] || "default"} className="text-xs">
                              {NOTIFICATION_TYPES.find(nt => nt.value === notification.notificationType)?.label || notification.notificationType}
                            </Badge>
                            <Badge variant="info" className="text-xs">{targetSummary(notification)}</Badge>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-sm">
                            <div className="flex items-center gap-2">
                              <Clock className={`h-4 w-4 ${t.textTertiary}`} />
                              <span className={t.textSecondary}>{formatDateTime(notification.createdAt)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className={`h-4 w-4 ${t.textTertiary}`} />
                              <span className={t.textSecondary}>{notification.recipientCount} recipients</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Eye className={`h-4 w-4 ${t.textTertiary}`} />
                              <span className={t.textSecondary}>{notification.readCount} read ({readPercentage}%)</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && !loadError && filteredNotifications.length === 0 && (
              <div className={`text-center py-12 ${t.emptyStateBg} rounded-2xl`}>
                <Bell className={`h-12 w-12 ${t.emptyStateIcon} mx-auto mb-4`} />
                <h3 className={`text-lg font-semibold ${t.textPrimary} mb-2`}>No notifications found</h3>
                <p className={t.textSecondary}>Try adjusting your search or filter criteria</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Create Notification Modal ──────────────────────────────────────── */}
      {showCreateModal && (
        <div className={`fixed inset-0 ${t.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-50`}>
          <div className={`${t.modalBg} border ${t.cardBorder} rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden`}>

            {/* Header */}
            <div className={`sticky top-0 ${t.modalHeader} border-b ${t.modalHeaderBorder} px-6 py-4 flex items-center justify-between`}>
              <h2 className={`text-xl font-bold ${t.textPrimary}`}>Create New Notification</h2>
              <button onClick={handleCloseCreateModal} className={`p-2 rounded-lg ${t.buttonHover} transition-colors`}>
                <X className={`h-5 w-5 ${t.textPrimary}`} />
              </button>
            </div>

            {/* Validation Summary Banner */}
            {Object.keys(fieldErrors).some(k => fieldErrors[k]) && (
              <div className={`mx-6 mt-4 flex items-start gap-3 px-4 py-3 rounded-lg border ${t.errorBg} ${t.errorBorder}`}>
                <AlertCircle className={`h-5 w-5 shrink-0 mt-0.5 ${t.errorText}`} />
                <p className={`text-sm ${t.errorText}`}>Please fix the highlighted fields before submitting.</p>
              </div>
            )}

            <div className="p-6 space-y-5 overflow-y-auto max-h-[calc(90vh-140px)]">

              {/* Title */}
              <div className="space-y-1.5">
                <label className={`block text-sm font-semibold ${t.textPrimary}`}>
                  Notification Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={notificationForm.title}
                  onChange={(e) => { setNotificationForm({ ...notificationForm, title: e.target.value }); clearFieldError("title"); }}
                  placeholder="Enter notification title"
                  className={`w-full px-4 py-3 border ${fieldErrors.title ? t.inputErrorBorder : t.inputBorder} rounded-xl ${t.inputBg} ${t.inputText} ${t.inputPlaceholder} focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500`}
                />
                <div className="flex justify-between items-center">
                  <FieldError error={fieldErrors.title} errorText={t.errorText} />
                  <span className={`text-xs ml-auto ${notificationForm.title.length > 200 ? t.errorText : t.textTertiary}`}>
                    {notificationForm.title.length}/200
                  </span>
                </div>
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <label className={`block text-sm font-semibold ${t.textPrimary}`}>
                  Message <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={notificationForm.message}
                  onChange={(e) => { setNotificationForm({ ...notificationForm, message: e.target.value }); clearFieldError("message"); }}
                  placeholder="Enter notification message"
                  rows="4"
                  className={`w-full px-4 py-3 border ${fieldErrors.message ? t.inputErrorBorder : t.inputBorder} rounded-xl ${t.inputBg} ${t.inputText} ${t.inputPlaceholder} focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none`}
                />
                <FieldError error={fieldErrors.message} errorText={t.errorText} />
              </div>

              {/* Notification Type */}
              <div className="space-y-1.5">
                <label className={`block text-sm font-semibold ${t.textPrimary}`}>
                  Notification Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={notificationForm.notificationType}
                  onChange={(e) => setNotificationForm({ ...notificationForm, notificationType: e.target.value })}
                  className={`w-full px-4 py-3 border ${t.inputBorder} rounded-xl ${t.inputBg} ${t.inputText} focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500`}
                >
                  {NOTIFICATION_TYPES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>

              {/* Targeting — multi-select, empty = everyone in that dimension */}
              {optionsError && (
                <p className={`flex items-center gap-1.5 text-xs ${t.errorText}`}>
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {optionsError}
                </p>
              )}
              {/* Recipients — students and/or volunteers */}
              <div className="space-y-1.5">
                <label className={`block text-sm font-semibold ${t.textPrimary}`}>
                  Send To
                </label>
                <div className={`flex flex-wrap gap-4 p-3 border ${fieldErrors.audience ? t.inputErrorBorder : t.inputBorder} rounded-xl ${t.inputBg}`}>
                  {[
                    { key: "notifyStudents", label: "Students" },
                    { key: "notifyVolunteers", label: "Volunteers" },
                    { key: "notifyCoordinators", label: "Coordinators" },
                  ].map(({ key, label }) => (
                    <label
                      key={key}
                      className={`inline-flex items-center gap-2 cursor-pointer text-sm font-medium ${t.textPrimary}`}
                    >
                      <input
                        type="checkbox"
                        checked={notificationForm[key]}
                        onChange={(e) => {
                          setNotificationForm((prev) => ({ ...prev, [key]: e.target.checked }));
                          clearFieldError("audience");
                        }}
                        className="w-4 h-4 accent-blue-600 cursor-pointer"
                      />
                      {label}
                    </label>
                  ))}
                </div>
                <FieldError error={fieldErrors.audience} errorText={t.errorText} />
              </div>

              <CheckboxGroup label="Colleges" name="targetColleges" options={collegeOptions} selected={notificationForm.targetColleges} onChange={setTargetField} t={t} loading={optionsLoading} />
              <CheckboxGroup label="Departments" name="targetDepartments" options={departmentOptions} selected={notificationForm.targetDepartments} onChange={setTargetField} t={t} loading={departmentsLoading} />
              <CheckboxGroup label="Years" name="targetYears" options={yearOptions} selected={notificationForm.targetYears} onChange={setTargetField} t={t} loading={optionsLoading} />

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleCloseCreateModal}
                  className={`flex-1 px-6 py-3 rounded-xl border ${t.buttonBorder} ${t.buttonBg} ${t.textPrimary} font-semibold ${t.buttonHover} transition-all`}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateNotification}
                  disabled={submitting}
                  className="flex-1 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {submitting ? "Sending..." : "Send Notification"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── App Modal (Alert / Confirm) ────────────────────────────────────── */}
      <AppModal
        isOpen={appModal.isOpen}
        type={appModal.type}
        title={appModal.title}
        message={appModal.message}
        onConfirm={appModal.onConfirm}
        onCancel={() => setAppModal(m => ({ ...m, isOpen: false }))}
        t={t}
      />
    </div>
  );
};

export default NotificationAdmin;