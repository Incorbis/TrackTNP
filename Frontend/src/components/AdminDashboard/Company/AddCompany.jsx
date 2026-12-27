import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Eye,
  Edit2,
  Trash2,
  X,
  Building2,
  Users,
  Briefcase,
  TrendingUp,
  Calendar,
  ArrowLeft,
  AlertTriangle,
  BarChart3,
  MapPin,
  DollarSign,
  Award,
  UserCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { useTheme } from "../../../Utils/context/ThemeContext";

import {
  fetchCompanies,
  getCompany,
  createCompany,
  updateCompany,
  deleteCompany,
  uploadCompanyFile,
  companyFromApi,
  fetchColleges,
  fetchDepartments,
} from "../../../Utils/api/companyAPI";

/* ============================================================
   BACKEND CHOICE VALUES
   ============================================================ */

const RECRUITMENT_METHODS = [
  {
    value: "everyone",
    label: "Everyone - Everyone can apply",
  },
  {
    value: "unplaced",
    label: "Unplaced - Only unplaced students",
  },
  {
    value: "placed_below",
    label: "Placed Below Package",
  },
];

const COMPANY_TYPES = [
  {
    value: "product",
    label: "Product",
  },
  {
    value: "core",
    label: "Core",
  },
  {
    value: "it",
    label: "IT",
  },
  {
    value: "other",
    label: "Other",
  },
];

const DRIVE_TYPES = [
  {
    value: "internship",
    label: "Internship",
  },
  {
    value: "placement",
    label: "Placement",
  },
  {
    value: "internship_ppo",
    label: "Internship + PPO",
  },
];

const RESUME_OPTIONS = [
  {
    value: "required",
    label: "Required",
  },
  {
    value: "not_required",
    label: "Not Required",
  },
];

const REGISTRATION_STATUS = [
  {
    value: "open",
    label: "Open",
  },
  {
    value: "closed",
    label: "Closed",
  },
];

/* ============================================================
   HELPER FUNCTIONS
   ============================================================ */

const findValue = (options, valueOrLabel) => {
  if (!valueOrLabel) return "";

  const found = options.find(
    (option) =>
      option.value === valueOrLabel ||
      option.label === valueOrLabel
  );

  return found?.value || valueOrLabel;
};

const getLabel = (options, value) => {
  return (
    options.find((option) => option.value === value)?.label ||
    value ||
    ""
  );
};

const numberOrNull = (value) => {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isNaN(number) ? null : number;
};

/* ============================================================
   FORM DEFAULTS
   ============================================================ */

const getEmptyFormData = () => ({
  date: new Date().toISOString().split("T")[0],

  month: String(new Date().getMonth() + 1),

  year: String(new Date().getFullYear()),

  companyName: "",

  companyRelatedInfo: "",

  regEndDate: "",

  registrationTime: "",

  /*
   * IMPORTANT:
   * Backend value, NOT display label.
   */
  recruitmentMethod: "everyone",

  placedBelow: "",

  eligibleBatchYears: [],

  eligibleBranches: [],

  eligibleColleges: [],

  jobOpenings: "",

  /*
   * Backend value.
   */
  companyType: "",

  /*
   * Backend value.
   */
  driveType: "",

  jobProfile: "",

  sscCriteria: "",

  hscCriteria: "",

  cgpaCriteria: "",

  backlogCriteria: "",

  venue: "",

  internshipStipend: "",

  salaryOffered: "",

  companyBond: "",

  totalRegistered: "",

  candidatesPresent: "",

  pccoePresent: "",

  pccoerPresent: "",

  nmietPresent: "",

  ncerPresent: "",

  totalSelected: "",

  totalSelectedPCCOE: "",

  totalSelectedPCCOER: "",

  totalSelectedNMIET: "",

  totalSelectedNCER: "",

  pccoerComputerSelected: "",

  pccoerMechanicalSelected: "",

  pccoerITSelected: "",

  pccoerEnTCSelected: "",

  pccoerCivilSelected: "",

  pccoeComputerSelected: "",

  pccoeAIMLSelected: "",

  pccoeComputerRegionalSelected: "",

  pccoeITSelected: "",

  pccoeEnTCSelected: "",

  pccoeMechanicalSelected: "",

  pccoeCivilSelected: "",

  nmietComputerSelected: "",

  nmietITSelected: "",

  nmietEnTCSelected: "",

  nmietMechanicalSelected: "",

  ncerComputerSelected: "",

  ncerAIMLSelected: "",

  ncerEnTCSelected: "",

  ncerMechanicalSelected: "",

  ncerAutomobileSelected: "",

  totalInternshipSelected: "",

  totalInternshipSelectedPCCOE: "",

  totalInternshipSelectedPCCOER: "",

  totalInternshipSelectedNMIET: "",

  totalInternshipSelectedNCER: "",

  internshipSelectedPRN: "",

  placedStudentPRN: "",

  approvedExpenditure: "",

  actualExpenditure: "",

  /*
   * Backend value.
   */
  resumeRequired: "required",

  /*
   * Backend value.
   */
  registrationStatus: "open",

  driveCompleted: "No",
});

/* ============================================================
   NORMALIZE API DATA FOR EDIT FORM
   ============================================================ */

const normalizeCompanyForForm = (company, colleges = []) => {
  const eligibleColleges = (company.eligibleColleges || []).map((value) =>
    colleges.find(
      (college) =>
        college.name === value ||
        college.code === value ||
        String(college.id) === String(value)
    )?.name || value
  );

  return {
    ...company,
    eligibleColleges,

    recruitmentMethod: findValue(
      RECRUITMENT_METHODS,
      company.recruitmentMethod
    ),

    companyType: findValue(
      COMPANY_TYPES,
      company.companyType
    ),

    driveType: findValue(
      DRIVE_TYPES,
      company.driveType
    ),

    resumeRequired: findValue(
      RESUME_OPTIONS,
      company.resumeRequired
    ),

    registrationStatus: findValue(
      REGISTRATION_STATUS,
      company.registrationStatus
    ),

    driveCompleted:
      company.driveCompleted === true ||
      company.driveCompleted === "Yes"
        ? "Yes"
        : "No",
  };
};

/* ============================================================
   THEME
   ============================================================ */

const getLightTheme = () => ({
  background: "bg-gradient-to-br from-gray-50 to-white",

  cardBg: "bg-white",

  cardBorder: "border-slate-200",

  cardShadow: "shadow-md",

  cardHoverShadow: "hover:shadow-xl",

  textPrimary: "text-gray-900",

  textSecondary: "text-gray-600",

  textTertiary: "text-gray-400",

  inputBg: "bg-white",

  inputBorder: "border-gray-300",

  inputDisabled: "disabled:bg-gray-100",

  inputText: "text-gray-900",

  inputPlaceholder: "placeholder:text-gray-400",

  modalOverlay: "bg-black/60",

  modalHeader: "bg-slate-100",

  buttonBg: "bg-white",

  buttonBorder: "border-gray-300",

  buttonHover: "hover:bg-gray-50",

  sectionBg: "bg-gray-50",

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

  errorText: "text-red-500",

  errorBg: "bg-red-50",

  errorBorder: "border-red-200",
});

const getDarkTheme = () => ({
  background: "bg-gradient-to-br from-slate-950 to-slate-900",

  cardBg: "bg-gray-900",

  cardBorder: "border-slate-700",

  cardShadow: "shadow-lg shadow-black/20",

  cardHoverShadow:
    "hover:shadow-2xl hover:shadow-black/40",

  textPrimary: "text-gray-50",

  textSecondary: "text-gray-400",

  textTertiary: "text-gray-500",

  inputBg: "bg-gray-950",

  inputBorder: "border-gray-700",

  inputDisabled: "disabled:bg-gray-800",

  inputText: "text-gray-50",

  inputPlaceholder: "placeholder:text-gray-500",

  modalOverlay: "bg-black/80",

  modalHeader: "bg-gray-900",

  buttonBg: "bg-gray-800",

  buttonBorder: "border-gray-700",

  buttonHover: "hover:bg-gray-700",

  sectionBg: "bg-gray-800",

  statCard1Gradient:
    "from-gray-800 to-blue-900/30",

  statCard2Gradient:
    "from-gray-800 to-green-900/30",

  statCard3Gradient:
    "from-gray-800 to-purple-900/30",

  statCard4Gradient:
    "from-gray-800 to-amber-900/30",

  statIcon1Bg: "bg-blue-900/30",

  statIcon1Text: "text-blue-400",

  statIcon2Bg: "bg-green-900/30",

  statIcon2Text: "text-green-400",

  statIcon3Bg: "bg-purple-900/30",

  statIcon3Text: "text-purple-400",

  statIcon4Bg: "bg-amber-900/30",

  statIcon4Text: "text-amber-400",

  errorText: "text-red-400",

  errorBg: "bg-red-900/20",

  errorBorder: "border-red-700",
});

/* ============================================================
   FORM SECTION
   ============================================================ */

const FormSection = ({
  title,
  children,
  themeStyles,
}) => {
  return (
    <div
      className={`p-6 rounded-xl ${themeStyles.sectionBg} space-y-4`}
    >
      <h3
        className={`text-lg font-semibold ${themeStyles.textPrimary} mb-4`}
      >
        {title}
      </h3>

      {children}
    </div>
  );
};

/* ============================================================
   INPUT
   ============================================================ */

const InputField = ({
  label,
  name,
  type = "text",
  required = false,
  placeholder = "",
  formData,
  handleInputChange,
  viewMode,
  themeStyles,
  ...props
}) => {
  return (
    <div className="space-y-2">
      <label
        className={`block text-sm font-medium ${themeStyles.textPrimary}`}
      >
        {label}

        {required && (
          <span className="text-red-500 ml-1">
            *
          </span>
        )}
      </label>

      {type === "textarea" ? (
        <textarea
          name={name}
          value={formData[name] ?? ""}
          onChange={handleInputChange}
          placeholder={placeholder}
          disabled={viewMode}
          rows={4}
          className={`w-full px-4 py-3
            ${themeStyles.inputBg}
            border ${themeStyles.inputBorder}
            rounded-lg
            focus:ring-2 focus:ring-blue-500
            focus:border-transparent
            ${themeStyles.inputDisabled}
            ${themeStyles.inputText}
            ${themeStyles.inputPlaceholder}
            transition-all resize-none`}
          {...props}
        />
      ) : (
        <input
          type={type}
          name={name}
          value={formData[name] ?? ""}
          onChange={handleInputChange}
          placeholder={placeholder}
          disabled={viewMode}
          className={`w-full px-4 py-3
            ${themeStyles.inputBg}
            border ${themeStyles.inputBorder}
            rounded-lg
            focus:ring-2 focus:ring-blue-500
            focus:border-transparent
            ${themeStyles.inputDisabled}
            ${themeStyles.inputText}
            ${themeStyles.inputPlaceholder}
            transition-all`}
          {...props}
        />
      )}
    </div>
  );
};

/* ============================================================
   SELECT
   ============================================================ */

const SelectField = ({
  label,
  name,
  options,
  required = false,
  placeholder = "Select...",
  formData,
  handleInputChange,
  viewMode,
  themeStyles,
}) => {
  return (
    <div className="space-y-2">
      <label
        className={`block text-sm font-medium ${themeStyles.textPrimary}`}
      >
        {label}

        {required && (
          <span className="text-red-500 ml-1">
            *
          </span>
        )}
      </label>

      <select
        name={name}
        value={formData[name] ?? ""}
        onChange={handleInputChange}
        disabled={viewMode}
        className={`w-full px-4 py-3
          ${themeStyles.inputBg}
          border ${themeStyles.inputBorder}
          rounded-lg
          focus:ring-2 focus:ring-blue-500
          focus:border-transparent
          ${themeStyles.inputDisabled}
          ${themeStyles.inputText}
          transition-all`}
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

/* ============================================================
   MAIN COMPONENT
   ============================================================ */

const CompanyManager = () => {
  const { theme } = useTheme();

  const [companies, setCompanies] = useState([]);
  const [collegeOptions, setCollegeOptions] = useState([]);
  const [departmentOptions, setDepartmentOptions] = useState([]);
  const [organizationError, setOrganizationError] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState(false);

  const [loadError, setLoadError] = useState("");

  const [saveError, setSaveError] = useState("");

  const [showModal, setShowModal] = useState(false);

  const [showDeleteModal, setShowDeleteModal] =
    useState(false);

  const [showStatsModal, setShowStatsModal] =
    useState(false);

  const [selectedCompany, setSelectedCompany] =
    useState(null);

  const [deleteId, setDeleteId] = useState(null);

  const [viewMode, setViewMode] = useState(false);

  const [editingId, setEditingId] =
    useState(null);

  // Full-record fetch for the View/Edit/Stats modals. The list endpoint
  // returns only a lightweight row, so every other field (eligibility
  // lists, counts, PRNs, uploaded files) must come from GET
  // /companies/{id}/ — the detail serializer with fields="__all__".
  const [detailFetching, setDetailFetching] =
    useState(false);

  const [detailFetchError, setDetailFetchError] =
    useState("");

  const [statsFetching, setStatsFetching] =
    useState(false);

  const [statsFetchError, setStatsFetchError] =
    useState("");

  const [additionalFiles, setAdditionalFiles] =
    useState([
      {
        id: 1,
        file: null,
      },
    ]);

  const [formData, setFormData] =
    useState(getEmptyFormData());

  const currentYear = new Date().getFullYear();
  const batchYears = Array.from(
    { length: 5 },
    (_, index) => String(currentYear - 2 + index)
  );
  const branches = [...new Set(departmentOptions.map((department) => department.name))];
  const colleges = collegeOptions.map((college) => college.name);

  const themeStyles =
    theme === "dark"
      ? getDarkTheme()
      : getLightTheme();

  const fieldProps = {
    formData,
    handleInputChange,
    viewMode,
    themeStyles,
  };

  /* ============================================================
     LOAD COMPANIES
     ============================================================ */

  useEffect(() => {
    const loadCompanies = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const response = await fetchCompanies();

        const list =
          Array.isArray(response)
            ? response
            : response?.results || [];

        const mapped = list.map((company) =>
          companyFromApi(company)
        );

        setCompanies(mapped);
      } catch (error) {
        console.error(
          "Failed to load companies:",
          error
        );

        setLoadError(
          "Couldn't load company drives. Please refresh the page."
        );
      } finally {
        setLoading(false);
      }
    };

    loadCompanies();
  }, []);

  useEffect(() => {
    Promise.all([fetchColleges(), fetchDepartments()])
      .then(([collegeList, departmentList]) => {
        setCollegeOptions(collegeList);
        setDepartmentOptions(departmentList);
      })
      .catch((error) => {
        console.error("Failed to load college eligibility options:", error);
        setOrganizationError("Couldn't load your assigned colleges and departments.");
      });
  }, []);

  /* ============================================================
     STATISTICS
     ============================================================ */

  const stats = useMemo(() => {
    const total = companies.length;

    const openDrives = companies.filter(
      (company) =>
        company.registrationStatus === "Open"
    ).length;

    const completed = companies.filter(
      (company) =>
        company.driveCompleted === "Yes"
    ).length;

    const totalPlacements =
      companies.reduce(
        (sum, company) =>
          sum +
          (parseInt(
            company.totalSelected,
            10
          ) || 0),
        0
      );

    return {
      total,
      openDrives,
      completed,
      totalPlacements,
    };
  }, [companies]);

  /* ============================================================
     RESET
     ============================================================ */

  const resetForm = () => {
    setFormData(getEmptyFormData());

    setAdditionalFiles([
      {
        id: Date.now(),
        file: null,
      },
    ]);

    setEditingId(null);

    setViewMode(false);

    setSaveError("");
  };

  /* ============================================================
     INPUT CHANGE
     ============================================================ */

function handleInputChange(event) {
  const {
    name,
    value,
    type,
    checked,
  } = event.target;

  if (type === "checkbox") {
    setFormData((previous) => {
      const current =
        previous[name] || [];

      if (checked) {
        return {
          ...previous,
          [name]: [
            ...current,
            value,
          ],
        };
      }

      return {
        ...previous,
        [name]: current.filter(
          (item) => item !== value
        ),
      };
    });

    return;
  }

  setFormData((previous) => {
    const updated = { ...previous, [name]: value };
    // When the drive date changes, automatically keep month and year in
    // sync so the backend receives consistent values and the admin never
    // has to type the same information twice.
    if (name === "date" && value) {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) {
        updated.month = String(parsed.getMonth() + 1);
        updated.year = String(parsed.getFullYear());
      }
    }
    return updated;
  });
}

  /* ============================================================
     SUBMIT
     ============================================================ */

  const handleSubmit = async (
    action = "save"
  ) => {
    // On create, require at least one eligible college so the drive is
    // not invisible to every student. On edit, skip this check — the
    // existing record already has eligible colleges saved, and the admin
    // may legitimately open the edit form before the async college list
    // has resolved (or the non-superuser admin has no college assigned).
    if (editingId === null) {
      if (organizationError) {
        setSaveError(
          "College list failed to load. Refresh the page and try again."
        );
        return;
      }
      if (formData.eligibleColleges.length === 0) {
        setSaveError("Select at least one eligible college for this drive.");
        return;
      }
    }

    setSaving(true);
    setSaveError("");

    try {
      let savedCompany;

      if (editingId !== null) {
        const response =
          await updateCompany(
            editingId,
            formData
          );

        savedCompany =
          companyFromApi(response);

        setCompanies((previous) =>
          previous.map((company) =>
            company.id === editingId
              ? savedCompany
              : company
          )
        );
      } else {
        const response =
          await createCompany(formData);

        savedCompany =
          companyFromApi(response);

        setCompanies((previous) => [
          ...previous,
          savedCompany,
        ]);
      }

      /* ========================================================
         FILE UPLOAD
         ======================================================== */

      const filesToUpload =
        additionalFiles
          .map((item) => item.file)
          .filter(
            (file) =>
              file instanceof File
          );

      for (const file of filesToUpload) {
        await uploadCompanyFile(
          savedCompany.id,
          file
        );
      }

      /* ========================================================
         ACTION AFTER SAVE
         ======================================================== */

      if (action === "save") {
        setShowModal(false);
        resetForm();
      }

      if (action === "saveAndAdd") {
        resetForm();
      }

      if (action === "saveAndContinue") {
        setEditingId(
          savedCompany.id
        );

        setAdditionalFiles([
          {
            id: Date.now(),
            file: null,
          },
        ]);
      }
    } catch (error) {
      console.error(
        "Save failed:",
        error
      );

      /*
       * Show actual backend validation
       * errors whenever possible.
       */

      const backendErrors =
        error?.raw?.response?.data ||
        error?.response?.data ||
        error?.fieldErrors;

      if (
        backendErrors &&
        typeof backendErrors === "object"
      ) {
        const messages = Object.entries(
          backendErrors
        )
          .map(
            ([field, value]) =>
              `${field}: ${
                Array.isArray(value)
                  ? value.join(", ")
                  : String(value)
              }`
          )
          .join(" | ");

        setSaveError(
          messages ||
            "Something went wrong while saving."
        );
      } else {
        setSaveError(
          error?.message ||
            "Something went wrong while saving."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  /* ============================================================
     EDIT
     ============================================================ */

  // Fetch the full company record before opening the edit form. The
  // table row comes from the list serializer and only carries a handful
  // of fields, which is why the modal used to show empty inputs.
  const handleEdit = async (company) => {
    setDetailFetching(true);
    setDetailFetchError("");

    let fullCompany = company;

    try {
      const detail = await getCompany(company.id);
      fullCompany = companyFromApi(detail);
    } catch (error) {
      console.error("Failed to load company detail for edit:", error);
      setDetailFetchError(
        "Couldn't load the full company record — some fields may be blank. Please retry."
      );
    } finally {
      setDetailFetching(false);
    }

    setFormData(
      normalizeCompanyForForm(fullCompany, collegeOptions)
    );

    setAdditionalFiles([
      {
        id: Date.now(),
        file: null,
      },
    ]);

    setEditingId(fullCompany.id);

    setViewMode(false);

    setSaveError("");

    setShowModal(true);
  };

  /* ============================================================
     VIEW
     ============================================================ */

  const handleView = async (company) => {
    setDetailFetching(true);
    setDetailFetchError("");

    let fullCompany = company;

    try {
      const detail = await getCompany(company.id);
      fullCompany = companyFromApi(detail);
    } catch (error) {
      console.error("Failed to load company detail for view:", error);
      setDetailFetchError(
        "Couldn't load the full company record — some fields may be blank. Please retry."
      );
    } finally {
      setDetailFetching(false);
    }

    setFormData(
      normalizeCompanyForForm(fullCompany, collegeOptions)
    );

    setAdditionalFiles([]);

    setViewMode(true);

    setShowModal(true);
  };

  /* ============================================================
     DELETE
     ============================================================ */

  const handleDeleteClick = (id) => {
    setDeleteId(id);

    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;

    setDeleting(true);

    try {
      await deleteCompany(deleteId);

      setCompanies((previous) =>
        previous.filter(
          (company) =>
            company.id !== deleteId
        )
      );

      setShowDeleteModal(false);

      setDeleteId(null);
    } catch (error) {
      console.error(
        "Delete failed:",
        error
      );

      setSaveError(
        error?.message ||
          "Failed to delete company."
      );
    } finally {
      setDeleting(false);
    }
  };

  /* ============================================================
     STATISTICS
     ============================================================ */

  const handleStatsClick = async (company) => {
    setStatsFetching(true);
    setStatsFetchError("");

    let fullCompany = company;

    try {
      const detail = await getCompany(company.id);
      fullCompany = companyFromApi(detail);
    } catch (error) {
      console.error("Failed to load company detail for stats:", error);
      setStatsFetchError(
        "Couldn't load the full statistics record — some numbers may be missing. Please retry."
      );
    } finally {
      setStatsFetching(false);
    }

    setSelectedCompany(fullCompany);

    setShowStatsModal(true);
  };

  /* ============================================================
     FILES
     ============================================================ */

  const addFileInput = () => {
    setAdditionalFiles(
      (previous) => [
        ...previous,
        {
          id: Date.now(),
          file: null,
        },
      ]
    );
  };

  const removeFileInput = (id) => {
    setAdditionalFiles(
      (previous) =>
        previous.filter(
          (file) =>
            file.id !== id
        )
    );
  };

  /* ============================================================
     RENDER
     ============================================================ */

  return (
    <div
      className={`min-h-screen ${themeStyles.background} p-6`}
    >
      <div className="max-w-full mx-auto">

        {/* ======================================================
            PAGE HEADER
            ====================================================== */}

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
          <div>
            <h1
              className={`text-3xl font-bold ${themeStyles.textPrimary}`}
            >
              Company Recruitment Drives
            </h1>

            <p
              className={`${themeStyles.textSecondary} mt-1`}
            >
              Manage campus recruitment and
              placement drives
            </p>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium transition-all shadow-lg"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Company Drive
          </button>
        </div>

        {/* ======================================================
            LOAD ERROR
            ====================================================== */}

        {loadError && (
          <div
            className={`flex items-start gap-3 px-4 py-3 rounded-lg border ${themeStyles.errorBg} ${themeStyles.errorBorder} mb-6`}
          >
            <AlertCircle
              className={`h-5 w-5 shrink-0 mt-0.5 ${themeStyles.errorText}`}
            />

            <p
              className={`text-sm ${themeStyles.errorText}`}
            >
              {loadError}
            </p>
          </div>
        )}

        {/* ======================================================
            STAT CARDS
            ====================================================== */}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">

          {[
            {
              icon: Building2,
              label: "Total Companies",
              value: stats.total,
              subtitle:
                "recruitment drives",
              bgColor:
                themeStyles.statCard1Gradient,
              iconBg:
                themeStyles.statIcon1Bg,
              iconColor:
                themeStyles.statIcon1Text,
            },
            {
              icon: Calendar,
              label:
                "Open Registrations",
              value:
                stats.openDrives,
              subtitle:
                "currently active",
              bgColor:
                themeStyles.statCard2Gradient,
              iconBg:
                themeStyles.statIcon2Bg,
              iconColor:
                themeStyles.statIcon2Text,
            },
            {
              icon: Briefcase,
              label:
                "Completed Drives",
              value:
                stats.completed,
              subtitle: "finished",
              bgColor:
                themeStyles.statCard3Gradient,
              iconBg:
                themeStyles.statIcon3Bg,
              iconColor:
                themeStyles.statIcon3Text,
            },
            {
              icon: TrendingUp,
              label:
                "Total Placements",
              value:
                stats.totalPlacements,
              subtitle:
                "students placed",
              bgColor:
                themeStyles.statCard4Gradient,
              iconBg:
                themeStyles.statIcon4Bg,
              iconColor:
                themeStyles.statIcon4Text,
            },
          ].map((stat, index) => {
            const Icon = stat.icon;

            return (
              <div
                key={index}
                className={`rounded-2xl border ${themeStyles.cardBorder} p-6 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br ${stat.bgColor}`}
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

                    <p
                      className={`text-sm ${themeStyles.textTertiary} mt-1`}
                    >
                      {stat.subtitle}
                    </p>
                  </div>

                  <div
                    className={`h-12 w-12 ${stat.iconBg} rounded-full flex items-center justify-center`}
                  >
                    <Icon
                      className={`h-6 w-6 ${stat.iconColor}`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ======================================================
            RECENT DRIVES
            ====================================================== */}

        <div>
          <h2
            className={`text-xl font-semibold ${themeStyles.textPrimary} mb-4`}
          >
            Recent Drives
          </h2>

          {loading ? (
            <div
              className={`rounded-2xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} p-12 text-center flex flex-col items-center`}
            >
              <Loader2
                className={`h-8 w-8 animate-spin ${themeStyles.textTertiary} mb-3`}
              />

              <p
                className={
                  themeStyles.textSecondary
                }
              >
                Loading company drives...
              </p>
            </div>
          ) : companies.length === 0 ? (
            <div
              className={`rounded-2xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} p-12 text-center`}
            >
              <Building2
                className={`h-12 w-12 ${themeStyles.textTertiary} mx-auto mb-4`}
              />

              <h3
                className={`text-xl font-semibold ${themeStyles.textPrimary} mb-2`}
              >
                No Company Drives Yet
              </h3>

              <p
                className={`${themeStyles.textSecondary} mb-6`}
              >
                Add your first company
                recruitment drive
              </p>

              <button
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
                className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-all"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Company Drive
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

              {companies.map((company) => (
                <div
                  key={company.id}
                  className={`rounded-2xl border ${themeStyles.cardBorder} ${themeStyles.cardBg} ${themeStyles.cardShadow} ${themeStyles.cardHoverShadow} transition-all duration-300 overflow-hidden`}
                >
                  <div className="p-6">

                    <div className="flex items-start justify-between mb-4">

                      <div className="flex-1">
                        <h3
                          className={`text-xl font-bold ${themeStyles.textPrimary} mb-1`}
                        >
                          {company.companyName}
                        </h3>

                        <p
                          className={`text-sm ${themeStyles.textSecondary}`}
                        >
                          {company.jobProfile ||
                            "N/A"}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1 text-xs font-semibold rounded-full ${
                          company.registrationStatus ===
                          "Open"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {company.registrationStatus}
                      </span>
                    </div>

                    <div className="space-y-3 mb-6">

                      <div className="flex items-center gap-2">
                        <Calendar
                          className={`h-4 w-4 ${themeStyles.textSecondary}`}
                        />

                        <span
                          className={`text-sm ${themeStyles.textSecondary}`}
                        >
                          {company.date}
                        </span>
                      </div>

                      {company.salaryOffered && (
                        <div className="flex items-center gap-2">
                          <DollarSign
                            className={`h-4 w-4 ${themeStyles.textSecondary}`}
                          />

                          <span
                            className={`text-sm ${themeStyles.textSecondary}`}
                          >
                            {
                              company.salaryOffered
                            }
                          </span>
                        </div>
                      )}

                      {company.venue && (
                        <div className="flex items-center gap-2">
                          <MapPin
                            className={`h-4 w-4 ${themeStyles.textSecondary}`}
                          />

                          <span
                            className={`text-sm ${themeStyles.textSecondary}`}
                          >
                            {company.venue}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <UserCheck
                          className={`h-4 w-4 ${themeStyles.textSecondary}`}
                        />

                        <span
                          className={`text-sm font-semibold ${themeStyles.textPrimary}`}
                        >
                          {company.totalSelected ||
                            "0"}{" "}
                          Selected
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">

                      <button
                        onClick={() =>
                          handleView(company)
                        }
                        className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg ${themeStyles.buttonBg} ${themeStyles.buttonHover} border ${themeStyles.buttonBorder} transition-all`}
                      >
                        <Eye
                          className={`h-4 w-4 ${themeStyles.textPrimary}`}
                        />

                        <span
                          className={`text-sm font-medium ${themeStyles.textPrimary}`}
                        >
                          View
                        </span>
                      </button>

                      <button
                        onClick={() =>
                          handleEdit(company)
                        }
                        className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg ${themeStyles.buttonBg} ${themeStyles.buttonHover} border ${themeStyles.buttonBorder} transition-all`}
                      >
                        <Edit2
                          className={`h-4 w-4 ${themeStyles.textPrimary}`}
                        />

                        <span
                          className={`text-sm font-medium ${themeStyles.textPrimary}`}
                        >
                          Edit
                        </span>
                      </button>

                      <button
                        onClick={() =>
                          handleDeleteClick(
                            company.id
                          )
                        }
                        className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                      >
                        <Trash2 className="h-4 w-4" />

                        <span className="text-sm font-medium">
                          Delete
                        </span>
                      </button>

                      <button
                        onClick={() =>
                          handleStatsClick(
                            company
                          )
                        }
                        className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-all"
                      >
                        <BarChart3 className="h-4 w-4" />

                        <span className="text-sm font-medium">
                          Statistics
                        </span>
                      </button>

                    </div>
                  </div>
                </div>
              ))}

            </div>
          )}
        </div>

        {/* ======================================================
            STATISTICS MODAL
            ====================================================== */}

        {showStatsModal &&
          selectedCompany && (
            <div
              className={`fixed inset-0 ${themeStyles.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-50`}
            >
              <div
                className={`w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}
              >
                <div
                  className={`${themeStyles.modalHeader} border-b px-6 py-4 flex justify-between items-center`}
                >
                  <div className="flex items-center gap-3">
                    <BarChart3 className="h-6 w-6 text-blue-600" />

                    <h2
                      className={`text-2xl font-bold ${themeStyles.textPrimary}`}
                    >
                      Statistics -{" "}
                      {
                        selectedCompany.companyName
                      }
                    </h2>
                  </div>

                  <button
                    onClick={() => {
                      setShowStatsModal(
                        false
                      );
                      setSelectedCompany(
                        null
                      );
                    }}
                    className={`p-2 rounded-lg ${themeStyles.buttonHover}`}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-100px)]">

                  {/* STATS FETCH FEEDBACK */}

                  {statsFetching && (
                    <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                      <p className={`text-sm ${themeStyles.textSecondary}`}>
                        Loading full statistics record…
                      </p>
                    </div>
                  )}

                  {statsFetchError && (
                    <div
                      className={`flex items-start gap-3 px-4 py-3 rounded-lg border ${themeStyles.errorBg} ${themeStyles.errorBorder}`}
                    >
                      <AlertCircle
                        className={`h-5 w-5 shrink-0 ${themeStyles.errorText}`}
                      />
                      <p className={`text-sm ${themeStyles.errorText}`}>
                        {statsFetchError}
                      </p>
                    </div>
                  )}

                  <div>
                    <h3
                      className={`text-lg font-semibold ${themeStyles.textPrimary} mb-4`}
                    >
                      Overall Statistics
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                      {[
                        {
                          icon: Users,
                          bg: "bg-blue-100",
                          iconCls:
                            "text-blue-600",
                          label:
                            "Registered",
                          val:
                            selectedCompany.totalRegistered,
                        },
                        {
                          icon: UserCheck,
                          bg: "bg-green-100",
                          iconCls:
                            "text-green-600",
                          label: "Present",
                          val:
                            selectedCompany.candidatesPresent,
                        },
                        {
                          icon: Award,
                          bg: "bg-purple-100",
                          iconCls:
                            "text-purple-600",
                          label: "Selected",
                          val:
                            selectedCompany.totalSelected,
                        },
                      ].map(
                        ({
                          icon: Icon,
                          bg,
                          iconCls,
                          label,
                          val,
                        }) => (
                          <div
                            key={label}
                            className={`p-4 rounded-xl ${themeStyles.sectionBg} border ${themeStyles.cardBorder}`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`p-3 ${bg} rounded-lg`}
                              >
                                <Icon
                                  className={`h-6 w-6 ${iconCls}`}
                                />
                              </div>

                              <div>
                                <p
                                  className={`text-sm ${themeStyles.textSecondary}`}
                                >
                                  {label}
                                </p>

                                <p
                                  className={`text-2xl font-bold ${themeStyles.textPrimary}`}
                                >
                                  {val || "0"}
                                </p>
                              </div>
                            </div>
                          </div>
                        )
                      )}

                    </div>
                  </div>

                  <div>
                    <h3
                      className={`text-lg font-semibold ${themeStyles.textPrimary} mb-4`}
                    >
                      College-wise Selection
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                      {[
                        {
                          name: "PCCOE",
                          present:
                            selectedCompany.pccoePresent,
                          selected:
                            selectedCompany.totalSelectedPCCOE,
                        },
                        {
                          name: "PCCOER",
                          present:
                            selectedCompany.pccoerPresent,
                          selected:
                            selectedCompany.totalSelectedPCCOER,
                        },
                        {
                          name: "NMIET",
                          present:
                            selectedCompany.nmietPresent,
                          selected:
                            selectedCompany.totalSelectedNMIET,
                        },
                        {
                          name: "NCER",
                          present:
                            selectedCompany.ncerPresent,
                          selected:
                            selectedCompany.totalSelectedNCER,
                        },
                      ].map(
                        ({
                          name,
                          present,
                          selected,
                        }) => (
                          <div
                            key={name}
                            className={`p-4 rounded-xl ${themeStyles.sectionBg} border ${themeStyles.cardBorder}`}
                          >
                            <h4
                              className={`font-semibold ${themeStyles.textPrimary} mb-3`}
                            >
                              {name}
                            </h4>

                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span
                                  className={
                                    themeStyles.textSecondary
                                  }
                                >
                                  Present:
                                </span>

                                <span
                                  className={`font-semibold ${themeStyles.textPrimary}`}
                                >
                                  {present || "0"}
                                </span>
                              </div>

                              <div className="flex justify-between">
                                <span
                                  className={
                                    themeStyles.textSecondary
                                  }
                                >
                                  Selected:
                                </span>

                                <span
                                  className={`font-semibold ${themeStyles.textPrimary}`}
                                >
                                  {selected ||
                                    "0"}
                                </span>
                              </div>
                            </div>
                          </div>
                        )
                      )}

                    </div>
                  </div>

                  <div>
                    <h3
                      className={`text-lg font-semibold ${themeStyles.textPrimary} mb-4`}
                    >
                      Selected Students PRN
                    </h3>

                    <div
                      className={`p-4 rounded-xl ${themeStyles.sectionBg} border ${themeStyles.cardBorder}`}
                    >
                      {selectedCompany.placedStudentPRN ? (
                        <div className="space-y-2">
                          {selectedCompany.placedStudentPRN
                            .split(",")
                            .map(
                              (
                                prn,
                                index
                              ) => (
                                <div
                                  key={
                                    index
                                  }
                                  className={`p-3 rounded-lg ${themeStyles.cardBg} border ${themeStyles.cardBorder}`}
                                >
                                  <span
                                    className={`font-mono ${themeStyles.textPrimary}`}
                                  >
                                    {prn.trim()}
                                  </span>
                                </div>
                              )
                            )}
                        </div>
                      ) : (
                        <p
                          className={`text-center ${themeStyles.textSecondary}`}
                        >
                          No PRNs available
                        </p>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

        {/* ======================================================
            DELETE MODAL
            ====================================================== */}

        {showDeleteModal && (
          <div
            className={`fixed inset-0 ${themeStyles.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-50`}
          >
            <div
              className={`w-full max-w-md rounded-2xl shadow-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}
            >
              <div className="p-6">

                <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-red-100">
                  <AlertTriangle className="h-6 w-6 text-red-600" />
                </div>

                <h3
                  className={`text-xl font-bold text-center ${themeStyles.textPrimary} mb-2`}
                >
                  Delete Company Drive
                </h3>

                <p
                  className={`text-center ${themeStyles.textSecondary} mb-6`}
                >
                  Are you sure you want to
                  delete this company drive?
                  This action cannot be
                  undone.
                </p>

                <div className="flex gap-3">

                  <button
                    onClick={() => {
                      setShowDeleteModal(
                        false
                      );
                      setDeleteId(null);
                    }}
                    disabled={deleting}
                    className={`flex-1 px-4 py-3 rounded-lg border ${themeStyles.buttonBorder} ${themeStyles.buttonBg} ${themeStyles.buttonHover} ${themeStyles.textPrimary} font-medium`}
                  >
                    Cancel
                  </button>

                  <button
                    onClick={confirmDelete}
                    disabled={deleting}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-red-600 text-white hover:bg-red-700 font-medium disabled:opacity-60"
                  >
                    {deleting && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}

                    {deleting
                      ? "Deleting..."
                      : "Delete"}
                  </button>

                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================
            COMPANY FORM MODAL
            ====================================================== */}

        {showModal && (
          <div
            className={`fixed inset-0 ${themeStyles.modalOverlay} backdrop-blur-sm flex items-center justify-center p-4 z-50`}
          >
            <div
              className={`w-full max-w-5xl max-h-[95vh] overflow-hidden rounded-2xl shadow-2xl border ${themeStyles.cardBg} ${themeStyles.cardBorder}`}
            >

              {/* HEADER */}

              <div
                className={`${themeStyles.modalHeader} border-b px-6 py-4 flex justify-between items-center sticky top-0 z-10`}
              >
                <div className="flex items-center gap-3">

                  {viewMode && (
                    <button
                      onClick={() => {
                        setShowModal(
                          false
                        );
                        resetForm();
                      }}
                      className={`p-2 rounded-lg ${themeStyles.buttonHover}`}
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                  )}

                  <h2
                    className={`text-2xl font-bold ${themeStyles.textPrimary}`}
                  >
                    {viewMode
                      ? "Company Drive Details"
                      : editingId !== null
                      ? "Edit Company Drive"
                      : "Add Company Drive"}
                  </h2>
                </div>

                <button
                  onClick={() => {
                    setShowModal(
                      false
                    );
                    resetForm();
                  }}
                  className={`p-2 rounded-lg ${themeStyles.buttonHover}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* FORM BODY */}

              <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(95vh-90px)]">

                {/* DETAIL FETCH FEEDBACK (View/Edit) */}

                {detailFetching && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                    <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                    <p className={`text-sm ${themeStyles.textSecondary}`}>
                      Loading full company record…
                    </p>
                  </div>
                )}

                {detailFetchError && (
                  <div
                    className={`flex items-start gap-3 px-4 py-3 rounded-lg border ${themeStyles.errorBg} ${themeStyles.errorBorder}`}
                  >
                    <AlertCircle
                      className={`h-5 w-5 shrink-0 ${themeStyles.errorText}`}
                    />
                    <p className={`text-sm ${themeStyles.errorText}`}>
                      {detailFetchError}
                    </p>
                  </div>
                )}

                {/* ERROR */}

                {!viewMode &&
                  saveError && (
                    <div
                      className={`flex items-start gap-3 px-4 py-3 rounded-lg border ${themeStyles.errorBg} ${themeStyles.errorBorder}`}
                    >
                      <AlertCircle
                        className={`h-5 w-5 shrink-0 ${themeStyles.errorText}`}
                      />

                      <p
                        className={`text-sm ${themeStyles.errorText}`}
                      >
                        {saveError}
                      </p>
                    </div>
                  )}

                {/* ==================================================
                    BASIC INFORMATION
                    ================================================== */}

                <FormSection
                  title="Basic Information"
                  themeStyles={
                    themeStyles
                  }
                >

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    <InputField
                      label="Date"
                      name="date"
                      type="date"
                      required
                      {...fieldProps}
                    />

                  </div>

                  <InputField
                    label="Company Name"
                    name="companyName"
                    required
                    placeholder="Enter company name"
                    {...fieldProps}
                  />

                  <InputField
                    label="Company Related Info"
                    name="companyRelatedInfo"
                    type="textarea"
                    placeholder="Additional company information"
                    {...fieldProps}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <InputField
                      label="Registration End Date"
                      name="regEndDate"
                      type="date"
                      required
                      {...fieldProps}
                    />

                    <InputField
                      label="Registration Time"
                      name="registrationTime"
                      type="time"
                      required
                      {...fieldProps}
                    />

                  </div>

                </FormSection>

                {/* ==================================================
                    RECRUITMENT DETAILS
                    ================================================== */}

                <FormSection
                  title="Recruitment Details"
                  themeStyles={
                    themeStyles
                  }
                >

                  <SelectField
                    label="Recruitment Method"
                    name="recruitmentMethod"
                    required
                    options={
                      RECRUITMENT_METHODS
                    }
                    {...fieldProps}
                  />

                  {formData.recruitmentMethod ===
                    "placed_below" && (
                    <InputField
                      label="Placed Below Package"
                      name="placedBelow"
                      placeholder="e.g., 5.0 LPA"
                      {...fieldProps}
                    />
                  )}

                  {/* BATCH YEARS */}

                  <div>
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary} mb-2`}
                    >
                      Eligible Batch Years
                    </label>
                    <p className={`mb-2 text-sm ${themeStyles.textSecondary}`}>
                      Defaults span {currentYear - 2} through {currentYear + 2}.
                    </p>

                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">

                      {batchYears.map(
                        (year) => (
                          <label
                            key={year}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              name="eligibleBatchYears"
                              value={year}
                              checked={formData.eligibleBatchYears.includes(
                                year
                              )}
                              onChange={
                                handleInputChange
                              }
                              disabled={
                                viewMode
                              }
                              className="w-4 h-4 text-blue-600 rounded"
                            />

                            <span
                              className={`text-sm ${themeStyles.textPrimary}`}
                            >
                              {year}
                            </span>
                          </label>
                        )
                      )}

                    </div>
                  </div>

                  {/* BRANCHES */}

                  <div>
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary} mb-2`}
                    >
                      Eligible Branches
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                      {branches.map(
                        (branch) => (
                          <label
                            key={branch}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              name="eligibleBranches"
                              value={branch}
                              checked={formData.eligibleBranches.includes(
                                branch
                              )}
                              onChange={
                                handleInputChange
                              }
                              disabled={
                                viewMode
                              }
                              className="w-4 h-4 text-blue-600 rounded"
                            />

                            <span
                              className={`text-sm ${themeStyles.textPrimary}`}
                            >
                              {branch}
                            </span>
                          </label>
                        )
                      )}

                    </div>
                  </div>

                  {/* COLLEGES */}

                  <div>
                    <label
                      className={`block text-sm font-medium ${themeStyles.textPrimary} mb-2`}
                    >
                      Eligible Colleges
                    </label>
                    {organizationError && (
                      <p role="alert" className={`mb-2 text-sm ${themeStyles.errorText}`}>
                        {organizationError}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                      {colleges.map(
                        (college) => (
                          <label
                            key={college}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              name="eligibleColleges"
                              value={college}
                              checked={formData.eligibleColleges.includes(
                                college
                              )}
                              onChange={
                                handleInputChange
                              }
                              disabled={
                                viewMode
                              }
                              className="w-4 h-4 text-blue-600 rounded"
                            />

                            <span
                              className={`text-sm ${themeStyles.textPrimary}`}
                            >
                              {college}
                            </span>
                          </label>
                        )
                      )}

                    </div>
                    {!organizationError && colleges.length === 0 && (
                      <p className="text-sm text-amber-600">
                        No colleges are assigned to this admin yet. Ask the platform superuser to assign them.
                      </p>
                    )}
                  </div>

                </FormSection>

                {/* ==================================================
                    JOB DETAILS
                    ================================================== */}

                <FormSection
                  title="Job Details"
                  themeStyles={
                    themeStyles
                  }
                >

                  <InputField
                    label="Job Openings"
                    name="jobOpenings"
                    type="number"
                    min="0"
                    placeholder="Number of openings"
                    {...fieldProps}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <SelectField
                      label="Company Type"
                      name="companyType"
                      options={
                        COMPANY_TYPES
                      }
                      {...fieldProps}
                    />

                    <SelectField
                      label="Drive Type"
                      name="driveType"
                      options={
                        DRIVE_TYPES
                      }
                      {...fieldProps}
                    />

                  </div>

                  <InputField
                    label="Job Profile"
                    name="jobProfile"
                    placeholder="e.g., Software Engineer"
                    {...fieldProps}
                  />

                </FormSection>

                {/* ==================================================
                    ELIGIBILITY
                    ================================================== */}

                <FormSection
                  title="Eligibility Criteria"
                  themeStyles={
                    themeStyles
                  }
                >

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <InputField
                      label="SSC Criteria (%)"
                      name="sscCriteria"
                      type="number"
                      min="0"
                      placeholder="e.g., 60"
                      {...fieldProps}
                    />

                    <InputField
                      label="HSC Criteria (%)"
                      name="hscCriteria"
                      type="number"
                      min="0"
                      placeholder="e.g., 60"
                      {...fieldProps}
                    />

                    <InputField
                      label="CGPA Criteria"
                      name="cgpaCriteria"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="e.g., 7.0"
                      {...fieldProps}
                    />

                    <InputField
                      label="Backlog Criteria"
                      name="backlogCriteria"
                      placeholder="e.g., No active backlogs"
                      {...fieldProps}
                    />

                  </div>

                  <InputField
                    label="Venue"
                    name="venue"
                    placeholder="Interview venue"
                    {...fieldProps}
                  />

                </FormSection>

                {/* ==================================================
                    COMPENSATION
                    ================================================== */}

                <FormSection
                  title="Compensation"
                  themeStyles={
                    themeStyles
                  }
                >

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <InputField
                      label="Expected Salary"
                      name="salaryOffered"
                      placeholder="e.g., 6.0 LPA"
                      {...fieldProps}
                    />

                    <InputField
                      label="Internship Stipend"
                      name="internshipStipend"
                      placeholder="e.g., 15000/month"
                      {...fieldProps}
                    />

                  </div>

                  <InputField
                    label="Company Bond"
                    name="companyBond"
                    placeholder="Bond details if any"
                    {...fieldProps}
                  />

                </FormSection>

                {/* ==================================================
                    DRIVE STATUS
                    ================================================== */}

                <FormSection
                  title="Drive Status"
                  themeStyles={
                    themeStyles
                  }
                >

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                    <SelectField
                      label="Resume Required"
                      name="resumeRequired"
                      required
                      options={
                        RESUME_OPTIONS
                      }
                      {...fieldProps}
                    />

                    <SelectField
                      label="Registration Status"
                      name="registrationStatus"
                      options={
                        REGISTRATION_STATUS
                      }
                      {...fieldProps}
                    />

                    <SelectField
                      label="Drive Completed"
                      name="driveCompleted"
                      options={[
                        {
                          value: "Yes",
                          label: "Yes",
                        },
                        {
                          value: "No",
                          label: "No",
                        },
                      ]}
                      {...fieldProps}
                    />

                  </div>

                </FormSection>

                {/* ==================================================
                    FILES
                    ================================================== */}

                {!viewMode && (
                  <FormSection
                    title="Additional Files"
                    themeStyles={
                      themeStyles
                    }
                  >
                    <div className="space-y-3">

                      {additionalFiles.map(
                        (item, index) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3"
                          >
                            <input
                              type="file"
                              onChange={(event) => {
                                const file =
                                  event.target
                                    .files?.[0] ||
                                  null;

                                setAdditionalFiles(
                                  (previous) =>
                                    previous.map(
                                      (
                                        current,
                                        currentIndex
                                      ) =>
                                        currentIndex ===
                                        index
                                          ? {
                                              ...current,
                                              file,
                                            }
                                          : current
                                    )
                                );
                              }}
                              className={`flex-1 px-4 py-2 ${themeStyles.inputBg} border ${themeStyles.inputBorder} rounded-lg ${themeStyles.inputText}`}
                            />

                            {additionalFiles.length >
                              1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeFileInput(
                                    item.id
                                  )
                                }
                                className="px-3 py-2 rounded-lg border-2 border-red-500 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        )
                      )}

                      <button
                        type="button"
                        onClick={
                          addFileInput
                        }
                        className={`inline-flex items-center px-4 py-2 rounded-lg border ${themeStyles.buttonBorder} ${themeStyles.buttonBg} ${themeStyles.buttonHover} ${themeStyles.textPrimary}`}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Another File
                      </button>

                      <p
                        className={`text-xs ${themeStyles.textTertiary}`}
                      >
                        Files are uploaded after
                        the company drive is
                        successfully saved.
                      </p>

                    </div>
                  </FormSection>
                )}

                {/* ==================================================
                    SAVE BUTTONS
                    ================================================== */}

                {!viewMode && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-4">

                    <button
                      onClick={() =>
                        handleSubmit(
                          "save"
                        )
                      }
                      disabled={saving}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium transition-all disabled:opacity-60"
                    >
                      {saving && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}

                      Save
                    </button>

                    <button
                      onClick={() =>
                        handleSubmit(
                          "saveAndAdd"
                        )
                      }
                      disabled={saving}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-lg bg-green-600 text-white hover:bg-green-700 font-medium transition-all disabled:opacity-60"
                    >
                      {saving && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}

                      Save and Add Another
                    </button>

                    <button
                      onClick={() =>
                        handleSubmit(
                          "saveAndContinue"
                        )
                      }
                      disabled={saving}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm rounded-lg bg-purple-600 text-white hover:bg-purple-700 font-medium transition-all disabled:opacity-60"
                    >
                      {saving && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}

                      Save and Continue Editing
                    </button>

                  </div>
                )}

              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CompanyManager;