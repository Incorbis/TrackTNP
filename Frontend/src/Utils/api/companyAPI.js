import { apiClient } from "./client";

const client = apiClient;


// ============================================================
// HELPERS
// ============================================================

const toNumber = (value) => {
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


const toNumberOrZero = (value) => {
  if (
    value === "" ||
    value === null ||
    value === undefined
  ) {
    return 0;
  }

  const number = Number(value);

  return Number.isNaN(number) ? 0 : number;
};


// ============================================================
// CHOICE NORMALIZATION
// ============================================================

// Admin UI may send:
// "Product" / "product"
// "Internship" / "internship"
// "Everyone" / "everyone"
// etc.
//
// Django expects the lowercase choice values.

const normalizeCompanyType = (value) => {
  if (!value) return "";

  const text = String(value)
    .trim()
    .toLowerCase();

  const choices = {
    product: "product",
    core: "core",
    it: "it",
    other: "other",
    service: "other",
  };

  return choices[text] || text;
};


const normalizeDriveType = (value) => {
  if (!value) return "";

  const text = String(value)
    .trim()
    .toLowerCase();

  const choices = {
    internship: "internship",
    placement: "placement",
    "internship ppo": "internship_ppo",
    internship_ppo: "internship_ppo",
    "internship + ppo": "internship_ppo",
    ppo: "internship_ppo",
  };

  return choices[text] || text;
};


const normalizeRecruitmentMethod = (value) => {
  if (!value) return "";

  const text = String(value)
    .trim()
    .toLowerCase();

  const choices = {
    everyone: "everyone",
    "everyone - everyone can apply": "everyone",

    unplaced: "unplaced",
    "unplaced - students not placed": "unplaced",

    placed_below: "placed_below",
    "placed below": "placed_below",
    "placed below ₹6 lpa": "placed_below",
    "placed below 6 lpa": "placed_below",
  };

  return choices[text] || text;
};


const normalizeResumeRequired = (value) => {
  if (!value) return "required";

  const text = String(value)
    .trim()
    .toLowerCase();

  if (
    text === "required" ||
    text === "yes" ||
    text === "true"
  ) {
    return "required";
  }

  if (
    text === "not_required" ||
    text === "not required" ||
    text === "no" ||
    text === "false"
  ) {
    return "not_required";
  }

  return text;
};


// ============================================================
// FRONTEND FORM -> DJANGO API
// ============================================================

export const companyToApi = (form = {}) => {
  // Edit records contain both the API's snake_case keys and the form's
  // camelCase keys. The form value must win because it contains the user's
  // latest change; the API value is only a compatibility fallback.
  const value = (camelCase, snakeCase, fallback = undefined) =>
    form[camelCase] ?? form[snakeCase] ?? fallback;

  const payload = {

    // --------------------------------------------------------
    // BASIC INFORMATION
    // --------------------------------------------------------

    date:
      form.date ||
      null,

    month:
      toNumber(
        form.month
      ),

    year:
      toNumber(
        form.year
      ),

    company_name:
      value("companyName", "company_name", ""),

    company_related_info:
      value("companyRelatedInfo", "company_related_info", ""),


    // --------------------------------------------------------
    // REGISTRATION
    // --------------------------------------------------------

    reg_end_date:
      value("regEndDate", "reg_end_date", ""),

    registration_time:
      value("registrationTime", "registration_time", ""),


    // --------------------------------------------------------
    // RECRUITMENT
    // --------------------------------------------------------

    recruitment_method:
      normalizeRecruitmentMethod(
        value("recruitmentMethod", "recruitment_method")
      ),

    placed_below:
      value("placedBelow", "placed_below", ""),

    eligible_batch_years:
      value("eligibleBatchYears", "eligible_batch_years", []),

    eligible_branches:
      value("eligibleBranches", "eligible_branches", []),

    eligible_colleges:
      value("eligibleColleges", "eligible_colleges", []),


    // --------------------------------------------------------
    // JOB DETAILS
    // --------------------------------------------------------

    job_openings:
      toNumber(
        value("jobOpenings", "job_openings")
      ),

    company_type:
      normalizeCompanyType(
        value("companyType", "company_type")
      ),

    drive_type:
      normalizeDriveType(
        value("driveType", "drive_type")
      ),

    job_profile:
      value("jobProfile", "job_profile", ""),


    // --------------------------------------------------------
    // ELIGIBILITY
    // --------------------------------------------------------

    ssc_criteria:
      toNumber(
        value("sscCriteria", "ssc_criteria")
      ),

    hsc_criteria:
      toNumber(
        value("hscCriteria", "hsc_criteria")
      ),

    cgpa_criteria:
      toNumber(
        value("cgpaCriteria", "cgpa_criteria")
      ),

    backlog_criteria:
      value("backlogCriteria", "backlog_criteria", ""),


    // --------------------------------------------------------
    // COMPENSATION
    // --------------------------------------------------------

    salary_offered:
      value("salaryOffered", "salary_offered", ""),

    internship_stipend:
      value("internshipStipend", "internship_stipend", ""),

    company_bond:
      value("companyBond", "company_bond", ""),

    venue:
      value("venue", "venue_name", ""),


    // --------------------------------------------------------
    // STATUS
    // --------------------------------------------------------

    resume_required:
      normalizeResumeRequired(
        value("resumeRequired", "resume_required")
      ),

    round_count: toNumber(value("roundCount", "round_count", 1)),

    round_names: value("roundNames", "round_names", ["Round 1"]),


    // --------------------------------------------------------
    // COUNTS
    // --------------------------------------------------------

    total_registered:
      toNumberOrZero(
        value("totalRegistered", "total_registered")
      ),

    candidates_present:
      toNumberOrZero(
        value("candidatesPresent", "candidates_present")
      ),

    pccoe_present:
      toNumberOrZero(
        value("pccoePresent", "pccoe_present")
      ),

    pccoer_present:
      toNumberOrZero(
        value("pccoerPresent", "pccoer_present")
      ),

    nmiet_present:
      toNumberOrZero(
        value("nmietPresent", "nmiet_present")
      ),

    ncer_present:
      toNumberOrZero(
        value("ncerPresent", "ncer_present")
      ),


    // --------------------------------------------------------
    // SELECTION
    // --------------------------------------------------------

    total_selected:
      toNumberOrZero(
        value("totalSelected", "total_selected")
      ),

    total_selected_pccoe:
      toNumberOrZero(
        value("totalSelectedPCCOE", "total_selected_pccoe")
      ),

    total_selected_pccoer:
      toNumberOrZero(
        value("totalSelectedPCCOER", "total_selected_pccoer")
      ),

    total_selected_nmiet:
      toNumberOrZero(
        value("totalSelectedNMIET", "total_selected_nmiet")
      ),

    total_selected_ncer:
      toNumberOrZero(
        value("totalSelectedNCER", "total_selected_ncer")
      ),


    // --------------------------------------------------------
    // INTERNSHIP SELECTION
    // --------------------------------------------------------

    total_internship_selected:
      toNumberOrZero(
        value("totalInternshipSelected", "total_internship_selected")
      ),

    total_internship_selected_pccoe:
      toNumberOrZero(
        value("totalInternshipSelectedPCCOE", "total_internship_selected_pccoe")
      ),

    total_internship_selected_pccoer:
      toNumberOrZero(
        value("totalInternshipSelectedPCCOER", "total_internship_selected_pccoer")
      ),

    total_internship_selected_nmiet:
      toNumberOrZero(
        value("totalInternshipSelectedNMIET", "total_internship_selected_nmiet")
      ),

    total_internship_selected_ncer:
      toNumberOrZero(
        value("totalInternshipSelectedNCER", "total_internship_selected_ncer")
      ),


    // --------------------------------------------------------
    // OTHER DATA
    // --------------------------------------------------------

    placed_student_prn:
      value("placedStudentPRN", "placed_student_prn", ""),

    internship_selected_prn:
      value("internshipSelectedPRN", "internship_selected_prn", ""),

    approved_expenditure:
      toNumber(
        value("approvedExpenditure", "approved_expenditure")
      ),

    actual_expenditure:
      toNumber(
        value("actualExpenditure", "actual_expenditure")
      ),

    // Branch-wise selection fields are editable in AddCompany.jsx and must
    // also be sent back on PATCH.  These were previously omitted, so edits
    // appeared to save in the form but never reached the database.
    ...Object.fromEntries(
      [
        "pccoer_computer_selected",
        "pccoer_mechanical_selected",
        "pccoer_it_selected",
        "pccoer_entc_selected",
        "pccoer_civil_selected",
        "pccoe_computer_selected",
        "pccoe_aiml_selected",
        "pccoe_computer_regional_selected",
        "pccoe_it_selected",
        "pccoe_entc_selected",
        "pccoe_mechanical_selected",
        "pccoe_civil_selected",
        "nmiet_computer_selected",
        "nmiet_it_selected",
        "nmiet_entc_selected",
        "nmiet_mechanical_selected",
        "ncer_computer_selected",
        "ncer_aiml_selected",
        "ncer_entc_selected",
        "ncer_mechanical_selected",
        "ncer_automobile_selected",
      ].map((field) => {
        const camel = field.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
        const aliases = {
          pccoer_entc_selected: "pccoerEnTCSelected",
          pccoe_entc_selected: "pccoeEnTCSelected",
          nmiet_entc_selected: "nmietEnTCSelected",
          ncer_entc_selected: "ncerEnTCSelected",
        };
        return [field, toNumberOrZero(form[camel] ?? form[aliases[field]] ?? form[field])];
      })
    ),
  };

  return payload;
};


// ============================================================
// BACKEND API -> FRONTEND
// ============================================================

export const companyFromApi = (company) => {
  if (!company) {
    return null;
  }

  return {
    ...company,

    id: company.id,

    // --------------------------------------------------------
    // BASIC
    // --------------------------------------------------------

    companyName:
      company.company_name || "",

    companyRelatedInfo:
      company.company_related_info || "",

    date:
      company.date || "",

    // month and year are always derived from date — never independently
    // stored on the frontend — so they stay consistent on edit/view.
    month: (() => {
      const d = company.date ? new Date(company.date) : null;
      if (d && !Number.isNaN(d.getTime())) return String(d.getMonth() + 1);
      return company.month !== null && company.month !== undefined
        ? String(company.month)
        : "";
    })(),

    year: (() => {
      const d = company.date ? new Date(company.date) : null;
      if (d && !Number.isNaN(d.getTime())) return String(d.getFullYear());
      return company.year !== null && company.year !== undefined
        ? String(company.year)
        : "";
    })(),


    // --------------------------------------------------------
    // REGISTRATION
    // --------------------------------------------------------

    regEndDate:
      company.reg_end_date || "",

    registrationTime:
      company.registration_time
        ? String(
            company.registration_time
          ).slice(0, 5)
        : "",


    // --------------------------------------------------------
    // RECRUITMENT
    // --------------------------------------------------------

    recruitmentMethod:
      company.recruitment_method || "",

    placedBelow:
      company.placed_below || "",

    eligibleBatchYears:
      company.eligible_batch_years || [],

    eligibleBranches:
      company.eligible_branches || [],

    eligibleColleges:
      company.eligible_colleges || [],


    // --------------------------------------------------------
    // JOB
    // --------------------------------------------------------

    jobOpenings:
      company.job_openings !== null &&
      company.job_openings !== undefined
        ? String(company.job_openings)
        : "",

    companyType:
      company.company_type || "",

    driveType:
      company.drive_type || "",

    jobProfile:
      company.job_profile || "",


    // --------------------------------------------------------
    // ELIGIBILITY
    // --------------------------------------------------------

    sscCriteria:
      company.ssc_criteria !== null &&
      company.ssc_criteria !== undefined
        ? String(company.ssc_criteria)
        : "",

    hscCriteria:
      company.hsc_criteria !== null &&
      company.hsc_criteria !== undefined
        ? String(company.hsc_criteria)
        : "",

    cgpaCriteria:
      company.cgpa_criteria !== null &&
      company.cgpa_criteria !== undefined
        ? String(company.cgpa_criteria)
        : "",

    backlogCriteria:
      company.backlog_criteria || "",


    // --------------------------------------------------------
    // COMPENSATION
    // --------------------------------------------------------

    salaryOffered:
      company.salary_offered || "",

    internshipStipend:
      company.internship_stipend || "",

    companyBond:
      company.company_bond || "",

    venue:
      company.venue || "",


    // --------------------------------------------------------
    // STATUS
    // --------------------------------------------------------

    resumeRequired:
      company.resume_required || "required",

    roundCount: String(
      company.configured_rounds?.length || company.round_count || 1
    ),

    roundNames: (company.configured_rounds || [])
      .sort((a, b) => a.sequence - b.sequence)
      .map((round) => round.name),

    registrationStatus:
      company.registration_status || "open",

    driveCompleted:
      company.drive_completed
        ? "Yes"
        : "No",


    // --------------------------------------------------------
    // COUNTS
    // --------------------------------------------------------

    totalRegistered:
      String(
        company.total_registered ?? 0
      ),

    candidatesPresent:
      String(
        company.candidates_present ?? 0
      ),

    pccoePresent:
      String(
        company.pccoe_present ?? 0
      ),

    pccoerPresent:
      String(
        company.pccoer_present ?? 0
      ),

    nmietPresent:
      String(
        company.nmiet_present ?? 0
      ),

    ncerPresent:
      String(
        company.ncer_present ?? 0
      ),

    totalSelected:
      String(
        company.total_selected ?? 0
      ),

    totalSelectedPCCOE:
      String(
        company.total_selected_pccoe ?? 0
      ),

    totalSelectedPCCOER:
      String(
        company.total_selected_pccoer ?? 0
      ),

    totalSelectedNMIET:
      String(
        company.total_selected_nmiet ?? 0
      ),

    totalSelectedNCER:
      String(
        company.total_selected_ncer ?? 0
      ),


    // --------------------------------------------------------
    // INTERNSHIP
    // --------------------------------------------------------

    totalInternshipSelected:
      String(
        company.total_internship_selected ?? 0
      ),

    totalInternshipSelectedPCCOE:
      String(
        company.total_internship_selected_pccoe ?? 0
      ),

    totalInternshipSelectedPCCOER:
      String(
        company.total_internship_selected_pccoer ?? 0
      ),

    totalInternshipSelectedNMIET:
      String(
        company.total_internship_selected_nmiet ?? 0
      ),

    totalInternshipSelectedNCER:
      String(
        company.total_internship_selected_ncer ?? 0
      ),


    // --------------------------------------------------------
    // OTHER
    // --------------------------------------------------------

    placedStudentPRN:
      company.placed_student_prn || "",

    internshipSelectedPRN:
      company.internship_selected_prn || "",

    approvedExpenditure:
      company.approved_expenditure !== null &&
      company.approved_expenditure !== undefined
        ? String(
            company.approved_expenditure
          )
        : "",

    actualExpenditure:
      company.actual_expenditure !== null &&
      company.actual_expenditure !== undefined
        ? String(
            company.actual_expenditure
          )
        : "",

    // Keep the form's camelCase field names in sync with the full API
    // response so branch-wise values can be edited and round-tripped.
    ...Object.fromEntries(
      [
        "pccoer_computer_selected",
        "pccoer_mechanical_selected",
        "pccoer_it_selected",
        "pccoer_entc_selected",
        "pccoer_civil_selected",
        "pccoe_computer_selected",
        "pccoe_aiml_selected",
        "pccoe_computer_regional_selected",
        "pccoe_it_selected",
        "pccoe_entc_selected",
        "pccoe_mechanical_selected",
        "pccoe_civil_selected",
        "nmiet_computer_selected",
        "nmiet_it_selected",
        "nmiet_entc_selected",
        "nmiet_mechanical_selected",
        "ncer_computer_selected",
        "ncer_aiml_selected",
        "ncer_entc_selected",
        "ncer_mechanical_selected",
        "ncer_automobile_selected",
      ].map((field) => [
        field.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
        String(company[field] ?? 0),
      ])
    ),


    // --------------------------------------------------------
    // FILES
    // --------------------------------------------------------

    files:
      company.files || [],
  };
};


// ============================================================
// GET ALL COMPANIES
// ============================================================

export const fetchCompanies = async () => {
  const { data } =
    await client.get(
      "/companies/"
    );

  return data.results ?? data;
};


// ============================================================
// GET SINGLE COMPANY
// ============================================================

export const getCompany = async (
  companyId
) => {
  const { data } =
    await client.get(
      `/companies/${companyId}/`
    );

  return data;
};


// ============================================================
// GET OPEN DRIVES
// ============================================================

export const getOpenDrives = async () => {
  const { data } =
    await client.get(
      "/companies/",
      {
        params: {
          registration_status: "open",
        },
      }
    );

  return data.results ?? data;
};


// ============================================================
// DASHBOARD STATS
// ============================================================

export const getDashboardStats =
  async () => {
    const { data } =
      await client.get(
        "/companies/dashboard-stats/"
      );

    return data;
  };


// ============================================================
// CREATE COMPANY
// ============================================================

export const createCompany =
  async (companyData) => {

    const payload =
      companyToApi(
        companyData
      );

    try {
      const { data } =
        await client.post(
          "/companies/",
          payload
        );

      return data;

    } catch (error) {

      console.error(
        "CREATE COMPANY ERROR:",
        error.response?.data ||
        error
      );

      throw error;
    }
  };


// ============================================================
// UPDATE COMPANY
// ============================================================

export const updateCompany =
  async (
    companyId,
    companyData
  ) => {

    const payload =
      companyToApi(
        companyData
      );

    try {
      const { data } =
        await client.patch(
          `/companies/${companyId}/`,
          payload
        );

      return data;

    } catch (error) {

      console.error(
        "UPDATE COMPANY ERROR:",
        error.response?.data ||
        error
      );

      throw error;
    }
  };


// ============================================================
// DELETE COMPANY
// ============================================================

export const deleteCompany =
  async (companyId) => {

    await client.delete(
      `/companies/${companyId}/`
    );

    return true;
  };

export const finishCompany = async (companyId) => {
  const { data } = await client.post(`/companies/${companyId}/finish/`);
  return data;
};

export const markVolunteerAttendance = async (applicationId, attendanceStatus) => {
  const { data } = await client.patch(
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
  const { data } = await client.patch(
    `/volunteer/applications/${applicationId}/round-result/`,
    { round_id: roundId, result }
  );
  return data;
};


// ============================================================
// UPLOAD COMPANY FILE
// ============================================================

export const uploadCompanyFile =
  async (
    companyId,
    files
  ) => {

    const formData =
      new FormData();

    const fileArray =
      Array.isArray(files)
        ? files
        : [files];

    fileArray
      .filter(Boolean)
      .forEach((file) => {
        formData.append(
          "files",
          file
        );
      });

    const { data } =
      await client.post(
        `/companies/${companyId}/upload-file/`,
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );

    return data;
  };


// ============================================================
// DELETE COMPANY FILE
// ============================================================

export const deleteFile =
  async (
    companyId,
    fileId
  ) => {

    const { data } =
      await client.delete(
        `/companies/${companyId}/delete-file/${fileId}/`
      );

    return data;
  };


// ============================================================
// STUDENT COMPANY DRIVES
// STATIC STUDENT ID = 1
// NO JWT
// ============================================================

export const getStudentDrives = async () => {
  const { data } = await client.get("/student/company-drives/");

  return data.results ?? data;
};

export const getStudentFeedbackDrives = async () => {
  const { data } = await client.get("/student/company-drives/feedback/");
  return data.results ?? data;
};

export const submitStudentDriveFeedback = async (feedback) => {
  const { data } = await client.post(
    "/student/company-drives/feedback/",
    feedback
  );
  return data;
};

// ============================================================
// STUDENT ELIGIBILITY
// ============================================================

export const checkEligibility =
  async (companyId) => {

    const { data } =
      await client.get(
        `/student/company-drives/${companyId}/eligibility/`,
      );

    return data;
  };


// ============================================================
// STUDENT APPLY
// ============================================================

export const applyForDrive =
  async (companyId, resumeFile = null) => {
    const payload = new FormData();
    if (resumeFile) {
      payload.append("resume", resumeFile);
    }

    const { data } =
      await client.post(
        `/student/company-drives/${companyId}/apply/`,
        payload,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

    return data;
  };

export const fetchColleges = async () => {
  const { data } = await client.get("/colleges/");
  return data.results ?? data;
};

export const fetchDepartments = async () => {
  const { data } = await client.get("/departments/");
  return data.results ?? data;
};


// ============================================================
// COMPANY API OBJECT
// ============================================================

export const companyApi = {

  fetchCompanies,

  getCompany,

  getOpenDrives,

  getDashboardStats,

  createCompany,

  updateCompany,

  deleteCompany,

  finishCompany,

  markVolunteerAttendance,
  recordVolunteerRoundResult,

  uploadCompanyFile,

  deleteFile,

  getStudentDrives,
  getStudentFeedbackDrives,
  submitStudentDriveFeedback,

  checkEligibility,

  applyForDrive,

  fetchDriveApplications: async (params = {}) => {
    const { data } = await client.get("/drive-applications/", { params });
    return data.results ?? data;
  },

  fetchDriveRounds: async (companyId) => {
    const { data } = await client.get("/drive-rounds/", {
      params: { company: companyId },
    });
    return data.results ?? data;
  },

  createDriveRound: async (round) => {
    const { data } = await client.post("/drive-rounds/", round);
    return data;
  },

  recordRoundResult: async (applicationId, roundId, result) => {
    const { data } = await client.patch(
      `/drive-applications/${applicationId}/round-result/`,
      { round_id: roundId, result }
    );
    return data;
  },

  setDriveDecision: async (applicationId, outcome) => {
    const { data } = await client.patch(
      `/drive-applications/${applicationId}/decision/`,
      { outcome }
    );
    return data;
  },
};


// ============================================================
// DEFAULT EXPORT
// ============================================================
// ============================================================
// FEEDBACK COMPANIES
// Completed drives + eligible for student ID 1
// ============================================================

export const getFeedbackCompanies = async () => {
  try {
    // Get all companies
    const { data } = await client.get("/companies/");

    const companies = data.results ?? data ?? [];

    // Only completed drives
    const completedCompanies = companies.filter(
      (company) =>
        company.drive_completed === true ||
        company.drive_completed === "true" ||
        company.drive_completed === "Yes"
    );

    // Check eligibility for student 1
    const eligibleCompanies = [];

    for (const company of completedCompanies) {
      try {
        const { data: eligibility } = await client.get(
          `/student/company-drives/${company.id}/eligibility/`,
          {
            params: {
              student_id: 1,
            },
          }
        );

        if (eligibility?.eligible === true) {
          eligibleCompanies.push(company);
        }
      } catch (error) {
        console.error(
          `Eligibility check failed for company ${company.id}:`,
          error
        );
      }
    }

    return eligibleCompanies;
  } catch (error) {
    console.error("Failed to fetch feedback companies:", error);
    throw error;
  }
};

export default companyApi;

// These were previously raw axios calls with a hardcoded base URL and no
// auth token — they always failed with 401. They now go through apiClient.
export const fetchCompanyFiles = (companyId) =>
  client
    .get("/companies/", { params: { company: companyId } })
    .then((res) => res.data);

export const fetchCompanyById = (id) =>
  client.get(`/companies/${id}/`).then((res) => res.data);
