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
      form.company_name ??
      form.companyName ??
      "",

    company_related_info:
      form.company_related_info ??
      form.companyRelatedInfo ??
      "",


    // --------------------------------------------------------
    // REGISTRATION
    // --------------------------------------------------------

    reg_end_date:
      form.reg_end_date ??
      form.regEndDate ??
      "",

    registration_time:
      form.registration_time ??
      form.registrationTime ??
      "",


    // --------------------------------------------------------
    // RECRUITMENT
    // --------------------------------------------------------

    recruitment_method:
      normalizeRecruitmentMethod(
        form.recruitment_method ??
        form.recruitmentMethod
      ),

    placed_below:
      form.placed_below ??
      form.placedBelow ??
      "",

    eligible_batch_years:
      form.eligible_batch_years ??
      form.eligibleBatchYears ??
      [],

    eligible_branches:
      form.eligible_branches ??
      form.eligibleBranches ??
      [],

    eligible_colleges:
      form.eligible_colleges ??
      form.eligibleColleges ??
      [],


    // --------------------------------------------------------
    // JOB DETAILS
    // --------------------------------------------------------

    job_openings:
      toNumber(
        form.job_openings ??
        form.jobOpenings
      ),

    company_type:
      normalizeCompanyType(
        form.company_type ??
        form.companyType
      ),

    drive_type:
      normalizeDriveType(
        form.drive_type ??
        form.driveType
      ),

    job_profile:
      form.job_profile ??
      form.jobProfile ??
      "",


    // --------------------------------------------------------
    // ELIGIBILITY
    // --------------------------------------------------------

    ssc_criteria:
      toNumber(
        form.ssc_criteria ??
        form.sscCriteria
      ),

    hsc_criteria:
      toNumber(
        form.hsc_criteria ??
        form.hscCriteria
      ),

    cgpa_criteria:
      toNumber(
        form.cgpa_criteria ??
        form.cgpaCriteria
      ),

    backlog_criteria:
      form.backlog_criteria ??
      form.backlogCriteria ??
      "",


    // --------------------------------------------------------
    // COMPENSATION
    // --------------------------------------------------------

    salary_offered:
      form.salary_offered ??
      form.salaryOffered ??
      "",

    internship_stipend:
      form.internship_stipend ??
      form.internshipStipend ??
      "",

    company_bond:
      form.company_bond ??
      form.companyBond ??
      "",

    venue:
      form.venue ??
      "",


    // --------------------------------------------------------
    // STATUS
    // --------------------------------------------------------

    resume_required:
      normalizeResumeRequired(
        form.resume_required ??
        form.resumeRequired
      ),

    registration_status:
      form.registration_status ??
      form.registrationStatus ??
      "open",

    drive_completed:
      form.drive_completed === true ||
      form.driveCompleted === true ||
      form.driveCompleted === "Yes",


    // --------------------------------------------------------
    // COUNTS
    // --------------------------------------------------------

    total_registered:
      toNumberOrZero(
        form.total_registered ??
        form.totalRegistered
      ),

    candidates_present:
      toNumberOrZero(
        form.candidates_present ??
        form.candidatesPresent
      ),

    pccoe_present:
      toNumberOrZero(
        form.pccoe_present ??
        form.pccoePresent
      ),

    pccoer_present:
      toNumberOrZero(
        form.pccoer_present ??
        form.pccoerPresent
      ),

    nmiet_present:
      toNumberOrZero(
        form.nmiet_present ??
        form.nmietPresent
      ),

    ncer_present:
      toNumberOrZero(
        form.ncer_present ??
        form.ncerPresent
      ),


    // --------------------------------------------------------
    // SELECTION
    // --------------------------------------------------------

    total_selected:
      toNumberOrZero(
        form.total_selected ??
        form.totalSelected
      ),

    total_selected_pccoe:
      toNumberOrZero(
        form.total_selected_pccoe ??
        form.totalSelectedPCCOE
      ),

    total_selected_pccoer:
      toNumberOrZero(
        form.total_selected_pccoer ??
        form.totalSelectedPCCOER
      ),

    total_selected_nmiet:
      toNumberOrZero(
        form.total_selected_nmiet ??
        form.totalSelectedNMIET
      ),

    total_selected_ncer:
      toNumberOrZero(
        form.total_selected_ncer ??
        form.totalSelectedNCER
      ),


    // --------------------------------------------------------
    // INTERNSHIP SELECTION
    // --------------------------------------------------------

    total_internship_selected:
      toNumberOrZero(
        form.total_internship_selected ??
        form.totalInternshipSelected
      ),

    total_internship_selected_pccoe:
      toNumberOrZero(
        form.total_internship_selected_pccoe ??
        form.totalInternshipSelectedPCCOE
      ),

    total_internship_selected_pccoer:
      toNumberOrZero(
        form.total_internship_selected_pccoer ??
        form.totalInternshipSelectedPCCOER
      ),

    total_internship_selected_nmiet:
      toNumberOrZero(
        form.total_internship_selected_nmiet ??
        form.totalInternshipSelectedNMIET
      ),

    total_internship_selected_ncer:
      toNumberOrZero(
        form.total_internship_selected_ncer ??
        form.totalInternshipSelectedNCER
      ),


    // --------------------------------------------------------
    // OTHER DATA
    // --------------------------------------------------------

    placed_student_prn:
      form.placed_student_prn ??
      form.placedStudentPRN ??
      "",

    internship_selected_prn:
      form.internship_selected_prn ??
      form.internshipSelectedPRN ??
      "",

    approved_expenditure:
      toNumber(
        form.approved_expenditure ??
        form.approvedExpenditure
      ),

    actual_expenditure:
      toNumber(
        form.actual_expenditure ??
        form.actualExpenditure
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
  async (companyId) => {

    const { data } =
      await client.post(
        `/student/company-drives/${companyId}/apply/`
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

  uploadCompanyFile,

  deleteFile,

  getStudentDrives,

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