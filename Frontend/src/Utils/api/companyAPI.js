import axios from "axios";

const API_BASE = "http://127.0.0.1:8000/api";

// ─── choice mappings: backend uses lowercase codes, UI shows labels ─────────
const RECRUITMENT_METHOD = [
  { value: "everyone", label: "Everyone" },
  { value: "unplaced", label: "Unplaced" },
  { value: "placed_below", label: "Placed Below XYZ Package" },
];
const COMPANY_TYPE = [
  { value: "product", label: "Product" },
  { value: "core", label: "Core" },
  { value: "it", label: "IT" },
  { value: "other", label: "Other" },
];
const DRIVE_TYPE = [
  { value: "internship", label: "Internship" },
  { value: "placement", label: "Placement" },
  { value: "internship_ppo", label: "Internship + PPO" },
];
const RESUME_REQUIRED = [
  { value: "required", label: "Required" },
  { value: "not_required", label: "Not Required" },
];
const REGISTRATION_STATUS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const labelFor = (opts, value) => opts.find((o) => o.value === value)?.label || "";
const valueFor = (opts, label) => opts.find((o) => o.label === label)?.value || "";

const num = (v) => (v === "" || v === null || v === undefined ? null : v);
const numToStr = (v) => (v === null || v === undefined ? "" : String(v));

// ─── backend (snake_case) -> frontend (camelCase) ────────────────────────────
export const companyFromApi = (c) => ({
  id: c.id,
  date: c.date || "",
  month: numToStr(c.month),
  year: numToStr(c.year),
  companyName: c.company_name || "",
  companyRelatedInfo: c.company_related_info || "",
  regEndDate: c.reg_end_date || "",
  registrationTime: c.registration_time ? c.registration_time.slice(0, 5) : "",
  recruitmentMethod: labelFor(RECRUITMENT_METHOD, c.recruitment_method),
  placedBelow: c.placed_below || "",
  eligibleBatchYears: c.eligible_batch_years || [],
  eligibleBranches: c.eligible_branches || [],
  eligibleColleges: c.eligible_colleges || [],
  jobOpenings: numToStr(c.job_openings),
  companyType: labelFor(COMPANY_TYPE, c.company_type),
  driveType: labelFor(DRIVE_TYPE, c.drive_type),
  jobProfile: c.job_profile || "",
  sscCriteria: numToStr(c.ssc_criteria),
  hscCriteria: numToStr(c.hsc_criteria),
  cgpaCriteria: numToStr(c.cgpa_criteria),
  backlogCriteria: c.backlog_criteria || "",
  venue: c.venue || "",
  internshipStipend: c.internship_stipend || "",
  salaryOffered: c.salary_offered || "",
  companyBond: c.company_bond || "",
  totalRegistered: numToStr(c.total_registered),
  candidatesPresent: numToStr(c.candidates_present),
  pccoePresent: numToStr(c.pccoe_present),
  pccoerPresent: numToStr(c.pccoer_present),
  nmietPresent: numToStr(c.nmiet_present),
  ncerPresent: numToStr(c.ncer_present),
  totalSelected: numToStr(c.total_selected),
  totalSelectedPCCOE: numToStr(c.total_selected_pccoe),
  totalSelectedPCCOER: numToStr(c.total_selected_pccoer),
  totalSelectedNMIET: numToStr(c.total_selected_nmiet),
  totalSelectedNCER: numToStr(c.total_selected_ncer),
  pccoeComputerSelected: numToStr(c.pccoe_computer_selected),
  pccoeAIMLSelected: numToStr(c.pccoe_aiml_selected),
  pccoeComputerRegionalSelected: numToStr(c.pccoe_computer_regional_selected),
  pccoeITSelected: numToStr(c.pccoe_it_selected),
  pccoeEnTCSelected: numToStr(c.pccoe_entc_selected),
  pccoeMechanicalSelected: numToStr(c.pccoe_mechanical_selected),
  pccoeCivilSelected: numToStr(c.pccoe_civil_selected),
  pccoerComputerSelected: numToStr(c.pccoer_computer_selected),
  pccoerITSelected: numToStr(c.pccoer_it_selected),
  pccoerEnTCSelected: numToStr(c.pccoer_entc_selected),
  pccoerMechanicalSelected: numToStr(c.pccoer_mechanical_selected),
  pccoerCivilSelected: numToStr(c.pccoer_civil_selected),
  nmietComputerSelected: numToStr(c.nmiet_computer_selected),
  nmietITSelected: numToStr(c.nmiet_it_selected),
  nmietEnTCSelected: numToStr(c.nmiet_entc_selected),
  nmietMechanicalSelected: numToStr(c.nmiet_mechanical_selected),
  ncerComputerSelected: numToStr(c.ncer_computer_selected),
  ncerAIMLSelected: numToStr(c.ncer_aiml_selected),
  ncerEnTCSelected: numToStr(c.ncer_entc_selected),
  ncerMechanicalSelected: numToStr(c.ncer_mechanical_selected),
  ncerAutomobileSelected: numToStr(c.ncer_automobile_selected),
  totalInternshipSelected: numToStr(c.total_internship_selected),
  totalInternshipSelectedPCCOE: numToStr(c.total_internship_selected_pccoe),
  totalInternshipSelectedPCCOER: numToStr(c.total_internship_selected_pccoer),
  totalInternshipSelectedNMIET: numToStr(c.total_internship_selected_nmiet),
  totalInternshipSelectedNCER: numToStr(c.total_internship_selected_ncer),
  placedStudentPRN: c.placed_student_prn || "",
  internshipSelectedPRN: c.internship_selected_prn || "",
  approvedExpenditure: numToStr(c.approved_expenditure),
  actualExpenditure: numToStr(c.actual_expenditure),
  resumeRequired: labelFor(RESUME_REQUIRED, c.resume_required),
  registrationStatus: labelFor(REGISTRATION_STATUS, c.registration_status),
  driveCompleted: c.drive_completed ? "Yes" : "No",
});

// ─── frontend (camelCase) -> backend (snake_case) ────────────────────────────
export const companyToApi = (f) => ({
  date: f.date,
  month: num(f.month),
  year: num(f.year),
  company_name: f.companyName,
  company_related_info: f.companyRelatedInfo,
  reg_end_date: f.regEndDate,
  registration_time: f.registrationTime,
  recruitment_method: valueFor(RECRUITMENT_METHOD, f.recruitmentMethod),
  placed_below: f.placedBelow,
  eligible_batch_years: f.eligibleBatchYears,
  eligible_branches: f.eligibleBranches,
  eligible_colleges: f.eligibleColleges,
  job_openings: num(f.jobOpenings),
  company_type: valueFor(COMPANY_TYPE, f.companyType),
  drive_type: valueFor(DRIVE_TYPE, f.driveType),
  job_profile: f.jobProfile,
  ssc_criteria: num(f.sscCriteria),
  hsc_criteria: num(f.hscCriteria),
  cgpa_criteria: num(f.cgpaCriteria),
  backlog_criteria: f.backlogCriteria,
  venue: f.venue,
  internship_stipend: f.internshipStipend,
  salary_offered: f.salaryOffered,
  company_bond: f.companyBond,
  total_registered: num(f.totalRegistered) ?? 0,
  candidates_present: num(f.candidatesPresent) ?? 0,
  pccoe_present: num(f.pccoePresent) ?? 0,
  pccoer_present: num(f.pccoerPresent) ?? 0,
  nmiet_present: num(f.nmietPresent) ?? 0,
  ncer_present: num(f.ncerPresent) ?? 0,
  total_selected: num(f.totalSelected) ?? 0,
  total_selected_pccoe: num(f.totalSelectedPCCOE) ?? 0,
  total_selected_pccoer: num(f.totalSelectedPCCOER) ?? 0,
  total_selected_nmiet: num(f.totalSelectedNMIET) ?? 0,
  total_selected_ncer: num(f.totalSelectedNCER) ?? 0,
  pccoe_computer_selected: num(f.pccoeComputerSelected) ?? 0,
  pccoe_aiml_selected: num(f.pccoeAIMLSelected) ?? 0,
  pccoe_computer_regional_selected: num(f.pccoeComputerRegionalSelected) ?? 0,
  pccoe_it_selected: num(f.pccoeITSelected) ?? 0,
  pccoe_entc_selected: num(f.pccoeEnTCSelected) ?? 0,
  pccoe_mechanical_selected: num(f.pccoeMechanicalSelected) ?? 0,
  pccoe_civil_selected: num(f.pccoeCivilSelected) ?? 0,
  pccoer_computer_selected: num(f.pccoerComputerSelected) ?? 0,
  pccoer_it_selected: num(f.pccoerITSelected) ?? 0,
  pccoer_entc_selected: num(f.pccoerEnTCSelected) ?? 0,
  pccoer_mechanical_selected: num(f.pccoerMechanicalSelected) ?? 0,
  pccoer_civil_selected: num(f.pccoerCivilSelected) ?? 0,
  nmiet_computer_selected: num(f.nmietComputerSelected) ?? 0,
  nmiet_it_selected: num(f.nmietITSelected) ?? 0,
  nmiet_entc_selected: num(f.nmietEnTCSelected) ?? 0,
  nmiet_mechanical_selected: num(f.nmietMechanicalSelected) ?? 0,
  ncer_computer_selected: num(f.ncerComputerSelected) ?? 0,
  ncer_aiml_selected: num(f.ncerAIMLSelected) ?? 0,
  ncer_entc_selected: num(f.ncerEnTCSelected) ?? 0,
  ncer_mechanical_selected: num(f.ncerMechanicalSelected) ?? 0,
  ncer_automobile_selected: num(f.ncerAutomobileSelected) ?? 0,
  total_internship_selected: num(f.totalInternshipSelected) ?? 0,
  total_internship_selected_pccoe: num(f.totalInternshipSelectedPCCOE) ?? 0,
  total_internship_selected_pccoer: num(f.totalInternshipSelectedPCCOER) ?? 0,
  total_internship_selected_nmiet: num(f.totalInternshipSelectedNMIET) ?? 0,
  total_internship_selected_ncer: num(f.totalInternshipSelectedNCER) ?? 0,
  placed_student_prn: f.placedStudentPRN,
  internship_selected_prn: f.internshipSelectedPRN,
  approved_expenditure: num(f.approvedExpenditure),
  actual_expenditure: num(f.actualExpenditure),
  resume_required: valueFor(RESUME_REQUIRED, f.resumeRequired) || "required",
  registration_status: valueFor(REGISTRATION_STATUS, f.registrationStatus) || "open",
  drive_completed: f.driveCompleted === "Yes",
});

// ─── Company CRUD ─────────────────────────────────────────────────────────────
export const fetchCompanies = () =>
  axios.get(`${API_BASE}/companies/`).then((res) => res.data);

export const createCompany = (formData) =>
  axios
    .post(`${API_BASE}/companies/`, companyToApi(formData), {
      headers: { "Content-Type": "application/json" },
    })
    .then((res) => res.data);

export const updateCompany = (id, formData) =>
  axios
    .patch(`${API_BASE}/companies/${id}/`, companyToApi(formData), {
      headers: { "Content-Type": "application/json" },
    })
    .then((res) => res.data);

export const deleteCompany = (id) =>
  axios.delete(`${API_BASE}/companies/${id}/`);

// ─── Company file uploads (separate model, uploaded after company exists) ────
export const uploadCompanyFile = (companyId, file) => {
  const payload = new FormData();
  payload.append("company", companyId);
  payload.append("file", file);
  return axios
    .post(`${API_BASE}/company-files/`, payload, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((res) => res.data);
};

export const fetchCompanyFiles = (companyId) =>
  axios
    .get(`${API_BASE}/company-files/`, { params: { company: companyId } })
    .then((res) => res.data);


export const fetchCompanyById = (id) =>
  axios.get(`${API_BASE}/companies/${id}/`).then((res) => res.data);
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000/api";

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});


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

    month:
      company.month !== null &&
      company.month !== undefined
        ? String(company.month)
        : "",

    year:
      company.year !== null &&
      company.year !== undefined
        ? String(company.year)
        : "",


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

    console.log(
      "CREATE COMPANY PAYLOAD:",
      payload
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

    console.log(
      "UPDATE COMPANY PAYLOAD:",
      payload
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
  const { data } = await client.get("/companies/");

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
        {
          params: {
            student_id: 1,
          },
        }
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
        `/student/company-drives/${companyId}/apply/`,
        {
          student_id: 1,
        }
      );

    return data;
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