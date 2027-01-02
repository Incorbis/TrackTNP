import { useEffect, useState, useMemo, useCallback } from "react";
import {
  Plus,
  Eye,
  Edit2,
  Trash2,
  X,
  Users,
  Calendar,
  TrendingUp,
  Clock,
  Heart,
} from "lucide-react";
import { useTheme } from "../../../Utils/context/ThemeContext";
import {
  fetchVolunteers,
  createVolunteer,
  updateVolunteer,
  deleteVolunteer,
  fetchColleges,
} from "../../../Utils/api/staffApi";
import { fetchCompanies } from "../../../Utils/api/companyAPI";

const VolunteerManager = () => {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [viewMode, setViewMode] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const { theme } = useTheme();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    collegeId: "",
  });
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [colleges, setColleges] = useState([]);

  // Read-only drive context shown inside the View/Edit modal; assignment
  // itself happens through the Assign Drive action on the table row.
  const [modalDriveName, setModalDriveName] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  // ── Drive assignment flow ────────────────────────────────────────────────
  // Volunteers are created with account details only; drives are assigned
  // afterwards from the currently active (open, not completed) drives.
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignVolunteerId, setAssignVolunteerId] = useState(null);
  const [assignVolunteerName, setAssignVolunteerName] = useState("");
  const [activeDrives, setActiveDrives] = useState([]);
  const [activeDrivesLoading, setActiveDrivesLoading] = useState(false);
  const [activeDrivesError, setActiveDrivesError] = useState("");
  const [selectedDriveIds, setSelectedDriveIds] = useState([]);
  const [assignSaving, setAssignSaving] = useState(false);
  const [assignError, setAssignError] = useState("");

  // Map backend shape -> frontend shape
  const mapFromApi = (v) => {
    const drives = Array.isArray(v.drives) ? v.drives : [];
    const firstDrive = drives[0] || null;
    const driveNames = drives.map((d) => d.company_name).filter(Boolean);
    const [fallbackFirst = "", ...fallbackRest] = (v.volunteer_name || "")
      .trim()
      .split(/\s+/);
    return {
      id: v.id,
      volunteerName: v.volunteer_name || "",
      firstName:
        v.user_first_name !== undefined ? v.user_first_name : fallbackFirst,
      lastName:
        v.user_last_name !== undefined
          ? v.user_last_name
          : fallbackRest.join(" "),
      email: v.user_email || "",
      phone: v.user_phone_number || "",
      collegeId: v.college ?? "",
      collegeName: v.college_name || "",
      driveIds: drives.map((d) => d.id),
      driveName:
        v.drive_name || (driveNames.length ? driveNames.join(", ") : ""),
      driveRegistrationStatus: firstDrive?.registration_status || "",
      driveCompleted:
        drives.length > 0 &&
        drives.every(
          (d) => d.drive_completed === true || d.drive_completed === "true"
        ),
      createdDate: v.created_at ? v.created_at.split("T")[0] : "",
    };
  };

  // Map frontend form shape -> backend payload shape.
  // Account creation/update only — drive assignment goes through the
  // dedicated Assign Drive action so a drive is never implied by text.
  const mapToApi = (data) => {
    const payload = {
      first_name: data.firstName.trim(),
      last_name: data.lastName.trim(),
      email: data.email.trim(),
      phone_number: data.phone.trim(),
      college: data.collegeId ? Number(data.collegeId) : null,
    };
    if (data.password) payload.password = data.password;
    return payload;
  };

  const API_FIELD_MAP = {
    first_name: "firstName",
    last_name: "lastName",
    email: "email",
    phone_number: "phone",
    password: "password",
  };

  const validateField = (name, value) => {
    const trimmed = (value || "").trim();
    if (name === "firstName") {
      if (!trimmed) return "First name is required.";
      if (trimmed.length > 150) return "First name must be 150 characters or fewer.";
    }
    if (name === "lastName") {
      if (trimmed.length > 150) return "Last name must be 150 characters or fewer.";
    }
    if (name === "email") {
      if (!trimmed) return "Email is required.";
      if (trimmed.length > 254) return "Email must be 254 characters or fewer.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return "Enter a valid email address.";
      }
    }
    if (name === "phone") {
      if (!trimmed) return "Phone number is required.";
      const cleaned = trimmed.replace(/[\s().-]/g, "");
      if (!/^\+?\d+$/.test(cleaned)) {
        return "Enter a valid 10-digit mobile number (digits only, optional +91).";
      }
      const digits = cleaned.replace(/^\+/, "");
      if (!/^\d{10}$/.test(digits) && !/^91[6-9]\d{9}$/.test(digits)) {
        return "Enter a valid 10-digit mobile number starting with 6-9 (optional +91).";
      }
      if (/^\d{10}$/.test(digits) && !/^[6-9]/.test(digits)) {
        return "Enter a valid 10-digit mobile number starting with 6-9 (optional +91).";
      }
    }
    return "";
  };

  const validateForm = (data, { requirePassword = false } = {}) => {
    const errors = {};
    ["firstName", "lastName", "email", "phone"].forEach((name) => {
      const message = validateField(name, data[name]);
      if (message) errors[name] = message;
    });
    if (requirePassword && !data.password) {
      errors.password = "Password is required when creating a volunteer.";
    } else if (data.password && data.password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }
    return errors;
  };

  const mapApiFieldErrors = (data) => {
    const mapped = {};
    if (!data || typeof data !== "object") return mapped;
    Object.entries(API_FIELD_MAP).forEach(([apiKey, formKey]) => {
      const value = data[apiKey];
      const message = Array.isArray(value) ? value[0] : value;
      if (typeof message === "string" && message.trim()) {
        mapped[formKey] = message;
      }
    });
    return mapped;
  };

  const extractApiError = (err, fallback) => {
    const data = err?.response?.data;
    if (data && typeof data === "object") {
      const firstMessage = Object.values(data)
        .flat()
        .find((value) => typeof value === "string" && value.trim());
      if (firstMessage) return firstMessage;
    }
    return fallback;
  };

  const loadVolunteers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchVolunteers();
      setVolunteers(data.map(mapFromApi));
    } catch (err) {
      setError("Failed to load volunteers.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVolunteers();
  }, [loadVolunteers]);

  useEffect(() => {
    fetchColleges()
      .then((data) => setColleges(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Failed to load colleges:", err));
  }, []);

  const stats = useMemo(() => {
    const total = volunteers.length;
    const assigned = volunteers.filter(
      (v) => v.driveIds.length > 0
    ).length;
    const unassigned = total - assigned;
    const onActiveDrives = volunteers.filter(
      (v) => v.driveIds.length > 0 && !v.driveCompleted
    ).length;
    const totalDrives = new Set(
      volunteers.flatMap((v) => v.driveIds)
    ).size;

    return { total, assigned, unassigned, onActiveDrives, totalDrives };
  }, [volunteers]);

  const handleDelete = (id) => {
    setDeleteId(id);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await deleteVolunteer(deleteId);
      setVolunteers((prev) => prev.filter((v) => v.id !== deleteId));
    } catch (err) {
      console.error(err);
      setError("Failed to delete volunteer.");
    } finally {
      setShowDeleteConfirm(false);
      setDeleteId(null);
    }
  };

  const resetForm = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      collegeId: "",
    });
    setFormError("");
    setFieldErrors({});
    setEditingId(null);
    setViewMode(false);
    setModalDriveName("");
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleInputBlur = (e) => {
    const { name, value } = e.target;
    const message = validateField(name, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (message) next[name] = message;
      else delete next[name];
      return next;
    });
  };

  const handleSubmit = async () => {
    const errors = validateForm(formData, { requirePassword: editingId === null });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("");
      return;
    }
    setSaving(true);
    setFormError("");
    setFieldErrors({});
    setError(null);
    try {
      if (editingId !== null) {
        const updated = await updateVolunteer(editingId, mapToApi(formData));
        setVolunteers((prev) =>
          prev.map((v) => (v.id === editingId ? mapFromApi(updated) : v))
        );
      } else {
        const created = await createVolunteer(mapToApi(formData));
        setVolunteers((prev) => [...prev, mapFromApi(created)]);
      }
      setShowModal(false);
      resetForm();
    } catch (err) {
      console.error(err.response?.data || err);
      const mapped = mapApiFieldErrors(err.response?.data);
      setFieldErrors(mapped);
      setFormError(
        Object.keys(mapped).length > 0
          ? ""
          : extractApiError(
              err,
              "Failed to save volunteer. Check the form and try again."
            )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (volunteer) => {
    setFormData({
      firstName: volunteer.firstName || "",
      lastName: volunteer.lastName || "",
      email: volunteer.email,
      phone: volunteer.phone,
      password: "",
      collegeId: volunteer.collegeId ?? "",
    });
    setFormError("");
    setFieldErrors({});
    setModalDriveName(volunteer.driveName);
    setEditingId(volunteer.id);
    setViewMode(false);
    setShowModal(true);
  };

  const handleView = (volunteer) => {
    setFormData({
      firstName: volunteer.firstName || "",
      lastName: volunteer.lastName || "",
      email: volunteer.email,
      phone: volunteer.phone,
      password: "",
      collegeId: volunteer.collegeId ?? "",
    });
    setFormError("");
    setFieldErrors({});
    setModalDriveName(volunteer.driveName);
    setEditingId(null);
    setViewMode(true);
    setShowModal(true);
  };

  /* ============================================================
     ASSIGN DRIVE
     ============================================================ */

  const openAssignModal = async (volunteer) => {
    setAssignVolunteerId(volunteer.id);
    setAssignVolunteerName(volunteer.volunteerName);
    setSelectedDriveIds([...volunteer.driveIds]);
    setAssignError("");
    setActiveDrivesError("");
    setShowAssignModal(true);

    // Load the currently active drives (open registration, not completed)
    // so only assignable drives ever appear in the dropdown.
    setActiveDrivesLoading(true);
    try {
      const companies = await fetchCompanies();
      const open = (Array.isArray(companies) ? companies : []).filter(
        (company) =>
          company.registration_status === "open" &&
          company.drive_completed !== true
      );
      setActiveDrives(open);
      if (open.length === 0) {
        setActiveDrivesError(
          "No drives are currently open for registration. Add or reopen a drive first."
        );
      }
    } catch (err) {
      console.error("Failed to load active drives:", err);
      setActiveDrivesError("Couldn't load active drives. Please retry.");
    } finally {
      setActiveDrivesLoading(false);
    }
  };

  const closeAssignModal = () => {
    setShowAssignModal(false);
    setAssignVolunteerId(null);
    setAssignVolunteerName("");
    setSelectedDriveIds([]);
    setAssignError("");
  };

  const toggleDriveSelection = (driveId) => {
    setSelectedDriveIds((prev) =>
      prev.includes(driveId)
        ? prev.filter((id) => id !== driveId)
        : [...prev, driveId]
    );
  };

  const confirmAssign = async () => {
    if (!assignVolunteerId) return;

    setAssignSaving(true);
    setAssignError("");

    // Empty selection unassigns every drive; otherwise the ticked active
    // drives become the volunteer's full multi-drive assignment.
    const payload = { drive_ids: [...selectedDriveIds] };

    try {
      const updated = await updateVolunteer(assignVolunteerId, payload);
      setVolunteers((prev) =>
        prev.map((v) => (v.id === assignVolunteerId ? mapFromApi(updated) : v))
      );
      closeAssignModal();
    } catch (err) {
      console.error("Failed to assign drives:", err.response?.data || err);
      setAssignError(
        err.response?.data?.drive_ids?.[0] ||
          err.response?.data?.detail ||
          "Failed to assign the drives. Please try again."
      );
    } finally {
      setAssignSaving(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Status reflects the assigned drives' real state, not a date guess.
  const getStatus = (volunteer) => {
    if (volunteer.driveIds.length === 0) return "Unassigned";
    if (volunteer.driveCompleted) return "Completed";
    return "Active";
  };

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
    inputDisabled: "disabled:bg-slate-100",
    inputText: "text-slate-900",
    inputPlaceholder: "placeholder:text-slate-400",
    modalOverlay: "bg-black/60",
    modalHeader: "bg-slate-100",
    modalHeaderBorder: "border-slate-200",
    emptyStateBg: "bg-slate-100",
    emptyStateIcon: "text-slate-400",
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
    dividerBorder: "border-slate-200",
    buttonBg: "bg-white",
    buttonBorder: "border-slate-300",
    buttonHover: "hover:bg-slate-50",
    tableHeader: "bg-slate-50",
    tableRow: "hover:bg-slate-50",
    tableBorder: "border-slate-200",
    statusActiveBg: "bg-green-100",
    statusActiveText: "text-green-700",
    statusCompletedBg: "bg-slate-200",
    statusCompletedText: "text-slate-700",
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
    inputDisabled: "disabled:bg-slate-800",
    inputText: "text-slate-50",
    inputPlaceholder: "placeholder:text-slate-500",
    modalOverlay: "bg-black/80",
    modalHeader: "bg-slate-800",
    modalHeaderBorder: "border-slate-700",
    emptyStateBg: "bg-slate-800",
    emptyStateIcon: "text-slate-500",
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
    dividerBorder: "border-slate-700",
    buttonBg: "bg-slate-700",
    buttonBorder: "border-slate-600",
    buttonHover: "hover:bg-slate-600",
    tableHeader: "bg-slate-800",
    tableRow: "hover:bg-slate-800/50",
    tableBorder: "border-slate-700",
    statusActiveBg: "bg-green-900/30",
    statusActiveText: "text-green-400",
    statusCompletedBg: "bg-slate-700",
    statusCompletedText: "text-slate-300",
  });

  const themeStyles = theme === "dark" ? getDarkTheme() : getLightTheme();

  return (
    <div
      style={{ fontFamily: "Urbanist, sans-serif" }}
      className={`min-h-screen ${themeStyles.background}`}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Urbanist:wght@300;400;500;600;700&display=swap');
        * {
          font-family: 'Urbanist', sans-serif;
        }
      `}</style>

      <div className="max-w-full mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className={`text-3xl font-bold ${themeStyles.textPrimary}`}>
              Volunteer Management
            </h1>
            <p className={`mt-1 ${themeStyles.textSecondary}`}>
              Manage volunteers and their drive assignments
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-all shadow-lg"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Volunteer
            </button>
          </div>
        </div>
        {error && <p role="alert" className="text-red-600">{error}</p>}
        {loading && <p className="text-slate-500">Loading volunteers...</p>}

        {/* Summary Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            className={`rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} ${themeStyles.cardHoverShadow} bg-gradient-to-br ${themeStyles.statCard1Gradient} transition-all`}
          >
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className={`text-sm font-medium ${themeStyles.textSecondary}`}
                  >
                    Total Volunteers
                  </p>
                  <h3
                    className={`text-3xl font-bold ${themeStyles.textPrimary} mt-2`}
                  >
                    {stats.total}
                  </h3>
                </div>
                <div
                  className={`h-12 w-12 ${themeStyles.statIcon1Bg} rounded-full flex items-center justify-center`}
                >
                  <Users className={`h-6 w-6 ${themeStyles.statIcon1Text}`} />
                </div>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} ${themeStyles.cardHoverShadow} bg-gradient-to-br ${themeStyles.statCard2Gradient} transition-all`}
          >
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className={`text-sm font-medium ${themeStyles.textSecondary}`}
                  >
                    On Active Drives
                  </p>
                  <h3
                    className={`text-3xl font-bold ${themeStyles.textPrimary} mt-2`}
                  >
                    {stats.onActiveDrives}
                  </h3>
                </div>
                <div
                  className={`h-12 w-12 ${themeStyles.statIcon2Bg} rounded-full flex items-center justify-center`}
                >
                  <TrendingUp
                    className={`h-6 w-6 ${themeStyles.statIcon2Text}`}
                  />
                </div>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} ${themeStyles.cardHoverShadow} bg-gradient-to-br ${themeStyles.statCard3Gradient} transition-all`}
          >
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className={`text-sm font-medium ${themeStyles.textSecondary}`}
                  >
                    Total Drives
                  </p>
                  <h3
                    className={`text-3xl font-bold ${themeStyles.textPrimary} mt-2`}
                  >
                    {stats.totalDrives}
                  </h3>
                </div>
                <div
                  className={`h-12 w-12 ${themeStyles.statIcon3Bg} rounded-full flex items-center justify-center`}
                >
                  <Heart className={`h-6 w-6 ${themeStyles.statIcon3Text}`} />
                </div>
              </div>
            </div>
          </div>

          <div
            className={`rounded-xl border ${themeStyles.cardBorder} ${themeStyles.cardShadow} ${themeStyles.cardHoverShadow} bg-gradient-to-br ${themeStyles.statCard4Gradient} transition-all`}
          >
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className={`text-sm font-medium ${themeStyles.textSecondary}`}
                  >
                    Awaiting Assignment
                  </p>
                  <h3
                    className={`text-3xl font-bold ${themeStyles.textPrimary} mt-2`}
                  >
                    {stats.unassigned}
                  </h3>
                </div>
                <div
                  className={`h-12 w-12 ${themeStyles.statIcon4Bg} rounded-full flex items-center justify-center`}
                >
                  <Clock className={`h-6 w-6 ${themeStyles.statIcon4Text}`} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Volunteer Table */}
        <div>
          <h2
            className={`text-xl font-semibold ${themeStyles.textPrimary} mb-4`}
          >
            Your Volunteers
          </h2>
          {volunteers.length === 0 ? (
            <div
              className={`rounded-xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} shadow-sm`}
            >
              <div className="p-12 text-center">
                <div
                  className={`mx-auto w-24 h-24 ${themeStyles.emptyStateBg} rounded-full flex items-center justify-center mb-4`}
                >
                  <Users
                    className={`h-12 w-12 ${themeStyles.emptyStateIcon}`}
                  />
                </div>
                <h3
                  className={`text-xl font-semibold ${themeStyles.textPrimary} mb-2`}
                >
                  No Volunteers Yet
                </h3>
                <p className={`${themeStyles.textSecondary} mb-6`}>
                  Start by adding your first volunteer to manage drives
                </p>
                <button
                  onClick={() => {
                    resetForm();
                    setShowModal(true);
                  }}
                  className={`inline-flex items-center px-4 py-2 rounded-lg border ${themeStyles.buttonBorder} ${themeStyles.buttonBg} ${themeStyles.textPrimary} ${themeStyles.buttonHover} transition-colors`}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First Volunteer
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} ${themeStyles.cardShadow} overflow-hidden`}
            >
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={themeStyles.tableHeader}>
                    <tr>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Sr No
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Name
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Email
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Phone
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Drive Name
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Status
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Created Date
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Drive Status
                      </th>
                      <th
                        className={`px-6 py-4 text-left text-xs font-semibold ${themeStyles.textPrimary} uppercase tracking-wider`}
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${themeStyles.tableBorder}`}>
                    {volunteers.map((volunteer, index) => {
                      const status = getStatus(volunteer);
                      return (
                        <tr
                          key={volunteer.id}
                          className={`${themeStyles.tableRow} transition-colors`}
                        >
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${themeStyles.textPrimary}`}
                          >
                            {index + 1}
                          </td>
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${themeStyles.textPrimary}`}
                          >
                            {volunteer.volunteerName}
                          </td>
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}
                          >
                            {volunteer.email}
                          </td>
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}
                          >
                            {volunteer.phone}
                          </td>
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}
                          >
                            {volunteer.driveName}
                          </td>
                          <td className={`px-6 py-4 whitespace-nowrap`}>
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${status === "Active"
                                  ? `${themeStyles.statusActiveBg} ${themeStyles.statusActiveText}`
                                  : `${themeStyles.statusCompletedBg} ${themeStyles.statusCompletedText}`
                                }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}
                          >
                            {formatDate(volunteer.createdDate)}
                          </td>
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-sm ${themeStyles.textSecondary}`}
                          >
                            {volunteer.driveIds.length > 0
                              ? `${volunteer.driveIds.length} drive${
                                  volunteer.driveIds.length !== 1 ? "s" : ""
                                }`
                              : "—"}
                          </td>
                          <td
                            className={`px-6 py-4 whitespace-nowrap text-center`}
                          >
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleView(volunteer)}
                                className={`p-2 rounded-lg ${themeStyles.buttonHover} ${themeStyles.textPrimary} transition-colors`}
                                title="View"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleEdit(volunteer)}
                                className={`p-2 rounded-lg ${themeStyles.buttonHover} ${themeStyles.textPrimary} transition-colors`}
                                title="Edit"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => openAssignModal(volunteer)}
                                className={`p-2 rounded-lg ${themeStyles.buttonHover} ${themeStyles.textPrimary} transition-colors`}
                                title="Assign Drive"
                              >
                                <Calendar className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(volunteer.id)}
                                className={`p-2 rounded-lg hover:bg-red-100 text-red-600 transition-colors`}
                                title="Delete"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div
            className={`fixed inset-0 ${themeStyles.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-50`}
          >
            <div
              className={`w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}
            >
              <div
                className={`sticky top-0 ${themeStyles.modalHeader} ${themeStyles.modalHeaderBorder} border-b px-6 py-4 flex justify-between items-center`}
              >
                <h2 className={`text-2xl font-bold ${themeStyles.textPrimary}`}>
                  {viewMode
                    ? "Volunteer Details"
                    : editingId
                      ? "Edit Volunteer"
                      : "Add New Volunteer"}
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className={`p-2 rounded-lg ${themeStyles.buttonHover} transition-colors`}
                >
                  <X className={`h-5 w-5 ${themeStyles.textPrimary}`} />
                </button>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                    >
                      First Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., John"
                      disabled={viewMode}
                      aria-invalid={Boolean(fieldErrors.firstName)}
                      className={`w-full px-4 py-3 ${themeStyles.inputBg} border ${
                        fieldErrors.firstName
                          ? "border-red-500"
                          : themeStyles.inputBorder
                      } rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${themeStyles.inputDisabled} disabled:cursor-not-allowed ${themeStyles.inputText} ${themeStyles.inputPlaceholder} transition-all`}
                    />
                    {fieldErrors.firstName && (
                      <p role="alert" className="text-xs text-red-600">
                        {fieldErrors.firstName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                    >
                      Last Name
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., Doe"
                      disabled={viewMode}
                      aria-invalid={Boolean(fieldErrors.lastName)}
                      className={`w-full px-4 py-3 ${themeStyles.inputBg} border ${
                        fieldErrors.lastName
                          ? "border-red-500"
                          : themeStyles.inputBorder
                      } rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${themeStyles.inputDisabled} disabled:cursor-not-allowed ${themeStyles.inputText} ${themeStyles.inputPlaceholder} transition-all`}
                    />
                    {fieldErrors.lastName && (
                      <p role="alert" className="text-xs text-red-600">
                        {fieldErrors.lastName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                    >
                      Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., john@example.com"
                      disabled={viewMode}
                      aria-invalid={Boolean(fieldErrors.email)}
                      className={`w-full px-4 py-3 ${themeStyles.inputBg} border ${
                        fieldErrors.email
                          ? "border-red-500"
                          : themeStyles.inputBorder
                      } rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${themeStyles.inputDisabled} disabled:cursor-not-allowed ${themeStyles.inputText} ${themeStyles.inputPlaceholder} transition-all`}
                    />
                    {fieldErrors.email && (
                      <p role="alert" className="text-xs text-red-600">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                    >
                      Phone Number <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      placeholder="e.g., +91 98765 43210"
                      disabled={viewMode}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      className={`w-full px-4 py-3 ${themeStyles.inputBg} border ${
                        fieldErrors.phone
                          ? "border-red-500"
                          : themeStyles.inputBorder
                      } rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${themeStyles.inputDisabled} disabled:cursor-not-allowed ${themeStyles.inputText} ${themeStyles.inputPlaceholder} transition-all`}
                    />
                    {fieldErrors.phone && (
                      <p role="alert" className="text-xs text-red-600">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>
                </div>
                {!viewMode && (
                  <div className="space-y-2">
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                    >
                      {editingId !== null ? "New Password" : "Password"}{" "}
                      {editingId === null && (
                        <span className="text-red-600">*</span>
                      )}
                    </label>
                    <input
                      type="password"
                      name="password"
                      autoComplete="new-password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder={
                        editingId !== null
                          ? "Leave blank to keep current password"
                          : "At least 8 characters"
                      }
                      aria-invalid={Boolean(fieldErrors.password)}
                      className={`w-full px-4 py-3 ${themeStyles.inputBg} border ${
                        fieldErrors.password
                          ? "border-red-500"
                          : themeStyles.inputBorder
                      } rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${themeStyles.inputDisabled} disabled:cursor-not-allowed ${themeStyles.inputText} ${themeStyles.inputPlaceholder} transition-all`}
                    />
                    {fieldErrors.password && (
                      <p role="alert" className="text-xs text-red-600">
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <label
                    className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                  >
                    College
                  </label>
                  <select
                    name="collegeId"
                    value={formData.collegeId}
                    onChange={handleInputChange}
                    disabled={viewMode}
                    className={`w-full px-4 py-3 ${themeStyles.inputBg} border ${themeStyles.inputBorder} rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${themeStyles.inputDisabled} disabled:cursor-not-allowed ${themeStyles.inputText} transition-all`}
                  >
                    <option value="">No college</option>
                    {colleges.map((college) => (
                      <option key={college.id} value={college.id}>
                        {college.name}
                        {college.code ? ` (${college.code})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Assigned drive is read-only here — use the Assign Drive
                    action on the table row to change it, restricted to
                    drives that are currently active. */}
                <div className="space-y-2">
                  <label
                    className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                  >
                    Assigned Drive
                  </label>
                  <p
                    className={`w-full px-4 py-3 ${themeStyles.inputBg} border ${themeStyles.inputBorder} rounded-lg text-sm ${themeStyles.inputText} ${themeStyles.inputDisabled}`}
                  >
                    {modalDriveName ||
                      "Not assigned yet — use the Assign Drive action on the table row."}
                  </p>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-100 px-4 py-3 text-sm text-red-800"
                  >
                    {formError}
                  </p>
                )}

                {!viewMode && (
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => {
                        setShowModal(false);
                        resetForm();
                      }}
                      disabled={saving}
                      className={`flex-1 px-4 py-2 rounded-lg border ${themeStyles.buttonBorder} ${themeStyles.buttonBg} ${themeStyles.textPrimary} ${themeStyles.buttonHover} transition-colors disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSubmit}
                      disabled={saving}
                      className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {saving
                        ? "Saving..."
                        : editingId !== null
                          ? "Update Volunteer"
                          : "Add Volunteer"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Assign Drive Modal */}
        {showAssignModal && (
          <div
            className={`fixed inset-0 ${themeStyles.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-50`}
          >
            <div
              className={`w-full max-w-lg rounded-2xl shadow-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} p-6`}
            >
              <div className="flex justify-between items-center mb-2">
                <h2 className={`text-xl font-bold ${themeStyles.textPrimary}`}>
                  Assign Drive
                </h2>
                <button
                  onClick={closeAssignModal}
                  className={`inline-flex items-center justify-center p-2 rounded-lg ${themeStyles.buttonHover} ${themeStyles.textPrimary}`}
                >
                  <X className={`h-5 w-5`} />
                </button>
              </div>
              <p className={`${themeStyles.textSecondary} mb-6`}>
                Tick the active drives for{" "}
                <span className={`font-medium ${themeStyles.textPrimary}`}>
                  {assignVolunteerName}
                </span>
                . Untick everything to remove all assignments. Every saved
                drive appears on their dashboard immediately, and multiple
                volunteers can share the same drive.
              </p>

              {activeDrivesLoading && (
                <p className={`${themeStyles.textSecondary} mb-4`}>
                  Loading active drives…
                </p>
              )}

              {activeDrivesError && (
                <p className="text-red-600 mb-4" role="alert">
                  {activeDrivesError}
                </p>
              )}

              {!activeDrivesLoading && !activeDrivesError && (
                <div className="space-y-2 mb-6">
                  <label
                    className={`block text-sm font-medium ${themeStyles.textPrimary}`}
                  >
                    Active Drives (multi-select)
                  </label>
                  <div
                    className={`max-h-56 overflow-y-auto rounded-lg border ${themeStyles.inputBorder} ${themeStyles.inputBg} p-3 space-y-2`}
                  >
                    {activeDrives.map((drive) => {
                      const checked = selectedDriveIds.includes(drive.id);
                      return (
                        <label
                          key={drive.id}
                          className={`flex items-start gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                            checked ? "bg-blue-50 dark:bg-blue-900/20" : ""
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDriveSelection(drive.id)}
                            className="mt-1 w-4 h-4 cursor-pointer"
                          />
                          <span className="min-w-0">
                            <span
                              className={`block text-sm font-medium ${themeStyles.textPrimary} truncate`}
                            >
                              {drive.company_name}
                              {drive.job_profile ? ` — ${drive.job_profile}` : ""}
                            </span>
                            <span
                              className={`block text-xs ${themeStyles.textSecondary}`}
                            >
                              {drive.date ? `Drive date: ${drive.date}` : "No drive date set"}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className={`text-xs ${themeStyles.textSecondary}`}>
                    {selectedDriveIds.length} drive
                    {selectedDriveIds.length !== 1 ? "s" : ""} selected
                  </p>
                </div>
              )}

              {assignError && (
                <p className="text-red-600 mb-4" role="alert">
                  {assignError}
                </p>
              )}

              <div className="flex gap-3 justify-end">
                <button
                  onClick={closeAssignModal}
                  className={`px-4 py-2 rounded-lg border ${themeStyles.buttonBorder} ${themeStyles.buttonBg} ${themeStyles.buttonHover} ${themeStyles.textPrimary} font-medium transition-all`}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmAssign}
                  disabled={assignSaving || activeDrivesLoading || !!activeDrivesError}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {assignSaving ? "Saving…" : "Save Assignments"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div
            className={`fixed inset-0 ${themeStyles.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-50`}
          >
            <div
              className={`w-full max-w-md rounded-2xl shadow-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder} p-6`}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className={`text-xl font-bold ${themeStyles.textPrimary}`}>
                  Confirm Deletion
                </h2>
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteId(null);
                  }}
                  className={`inline-flex items-center justify-center p-2 rounded-lg ${themeStyles.buttonHover} ${themeStyles.textPrimary}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className={`${themeStyles.textSecondary} mb-6`}>
                Are you sure you want to delete this volunteer? This action
                cannot be undone.
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteId(null);
                  }}
                  className={`inline-flex items-center justify-center px-4 py-2 rounded-lg border-2 ${themeStyles.buttonBorder} ${themeStyles.buttonBg} ${themeStyles.buttonHover} ${themeStyles.textPrimary} font-medium transition-all`}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 font-medium transition-all"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VolunteerManager;
