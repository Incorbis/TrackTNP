import React, { useEffect, useMemo, useState } from "react";

import {
  Search,
  Building2,
  CalendarDays,
  MapPin,
  BriefcaseBusiness,
  IndianRupee,
  Users,
  Clock,
  FileText,
  X,
  CheckCircle2,
  ChevronRight,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { companyApi } from "../../Utils/api/companyAPI";


// ============================================================
// HELPERS
// ============================================================

const formatDate = (value) => {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};


const formatTime = (value) => {
  if (!value) return "Not specified";
  return value;
};


const displayValue = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not specified";
  }

  return value;
};


const getArrayText = (value) => {
  if (!Array.isArray(value) || value.length === 0) {
    return "Not specified";
  }

  return value.join(", ");
};


// ============================================================
// MAIN COMPONENT
// ============================================================

export default function StudentCompany() {
  const [companies, setCompanies] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [selectedCompany, setSelectedCompany] =
    useState(null);

  const [showDetails, setShowDetails] =
    useState(false);

  const [applyingId, setApplyingId] =
    useState(null);

  const [applyMessage, setApplyMessage] =
    useState("");

  const [eligibilityLoading, setEligibilityLoading] =
    useState(false);

  const [resumeFile, setResumeFile] = useState(null);


  // ==========================================================
  // FETCH COMPANY DRIVES
  // ==========================================================

  const loadCompanies = async () => {
    try {
      setLoading(true);
      setError("");

      const data =
        await companyApi.getStudentDrives();

      const companyList = Array.isArray(data)
        ? data
        : [];

      /*
       * The backend may already return:
       *
       * isEligible
       * hasApplied
       * eligibilityReasons
       *
       * If those fields are not present, we keep the
       * company as eligible by default so existing
       * backend responses continue to work.
       */

      const normalizedCompanies =
        companyList.map((company) => ({
          ...company,

          isEligible:
            company.isEligible !== undefined
              ? Boolean(company.isEligible)
              : company.is_eligible !== undefined
              ? Boolean(company.is_eligible)
              : true,

          hasApplied:
            company.hasApplied !== undefined
              ? Boolean(company.hasApplied)
              : company.has_applied !== undefined
              ? Boolean(company.has_applied)
              : false,

          eligibilityReasons:
            company.eligibilityReasons ||
            company.eligibility_reasons ||
            company.reasons ||
            [],
        }));

      setCompanies(normalizedCompanies);

    } catch (err) {
      console.error(
        "Failed to load student company drives:",
        err
      );

      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to load company drives."
      );
    } finally {
      setLoading(false);
    }
  };


  useEffect(() => {
    loadCompanies();
  }, []);


  // ==========================================================
  // FILTER
  // ==========================================================

  const filteredCompanies = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return companies.filter((company) => {
      const companyName =
        String(
          company.company_name || ""
        ).toLowerCase();

      const jobProfile =
        String(
          company.job_profile || ""
        ).toLowerCase();

      const companyType =
        String(
          company.company_type || ""
        ).toLowerCase();

      const driveType =
        String(
          company.drive_type || ""
        ).toLowerCase();

      const matchesSearch =
        !query ||
        companyName.includes(query) ||
        jobProfile.includes(query) ||
        companyType.includes(query) ||
        driveType.includes(query);

      const matchesFilter =
        filter === "all" ||
        driveType === filter.toLowerCase();

      return (
        matchesSearch &&
        matchesFilter
      );
    });
  }, [
    companies,
    search,
    filter,
  ]);


  // ==========================================================
  // GET ELIGIBILITY
  // ==========================================================

  const loadEligibility = async (company) => {
    try {
      setEligibilityLoading(true);

      const response =
        await companyApi.checkEligibility(
          company.id
        );

      const eligible =
        response?.eligible !== false;

      const reasons =
        response?.reasons || [];

      const updatedCompany = {
        ...company,
        isEligible: eligible,
        eligibilityReasons: reasons,
        hasApplied:
          response?.applied !== undefined
            ? Boolean(response.applied)
            : company.hasApplied,
      };

      setSelectedCompany(updatedCompany);

      setCompanies((prev) =>
        prev.map((item) =>
          item.id === company.id
            ? updatedCompany
            : item
        )
      );

    } catch (err) {
      console.error(
        "Eligibility check failed:",
        err
      );
    } finally {
      setEligibilityLoading(false);
    }
  };


  // ==========================================================
  // OPEN DETAILS
  // ==========================================================

  const handleViewDetails = async (company) => {
    setApplyMessage("");
    setResumeFile(null);

    setSelectedCompany(company);

    setShowDetails(true);

    /*
     * Ask backend for latest eligibility information.
     * This is useful when the company list does not already
     * contain isEligible / eligibilityReasons.
     */

    await loadEligibility(company);
  };


  // ==========================================================
  // APPLY
  // ==========================================================

  const handleApply = async (company, selectedResume = resumeFile) => {
    if (!company) return;

    if (!company.isEligible) {
      return;
    }

    if (company.hasApplied) {
      return;
    }

    const resumeRequired =
      company.resume_required === "required" ||
      company.resumeRequired === "required";

    if (resumeRequired && !selectedResume) {
      if (!showDetails) {
        await handleViewDetails(company);
      }
      setApplyMessage("Please attach your resume before applying.");
      return;
    }

    try {
      setApplyingId(company.id);

      setApplyMessage("");

      const response =
        await companyApi.applyForDrive(
          company.id,
          selectedResume
        );

      /*
       * Update card immediately.
       */

      setCompanies((prev) =>
        prev.map((item) =>
          item.id === company.id
            ? {
                ...item,
                hasApplied: true,
              }
            : item
        )
      );

      /*
       * Update modal as well.
       */

      setSelectedCompany((prev) =>
        prev && prev.id === company.id
          ? {
              ...prev,
              hasApplied: true,
            }
          : prev
      );

      setApplyMessage(
        response?.message ||
        "Application submitted successfully."
      );
      setResumeFile(null);

    } catch (err) {
      console.error(
        "Application failed:",
        err
      );

      /*
       * Backend eligibility error.
       */

      const responseData =
        err?.response?.data;

      if (
        responseData?.eligible === false
      ) {
        setCompanies((prev) =>
          prev.map((item) =>
            item.id === company.id
              ? {
                  ...item,
                  isEligible: false,
                  eligibilityReasons:
                    responseData.reasons || [],
                }
              : item
          )
        );

        setSelectedCompany((prev) =>
          prev && prev.id === company.id
            ? {
                ...prev,
                isEligible: false,
                eligibilityReasons:
                  responseData.reasons || [],
              }
            : prev
        );

        setApplyMessage(
          "You are not eligible for this drive."
        );
      } else {
        setApplyMessage(
          responseData?.detail ||
          err?.message ||
          "Unable to apply for this drive."
        );
      }

    } finally {
      setApplyingId(null);
    }
  };


  // ==========================================================
  // CLOSE MODAL
  // ==========================================================

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedCompany(null);
    setApplyMessage("");
  };


  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">

          <Loader2
            className="h-8 w-8 animate-spin text-blue-600"
          />

          <p className="text-sm text-gray-500">
            Loading company drives...
          </p>

        </div>
      </div>
    );
  }


  // ==========================================================
  // PAGE
  // ==========================================================

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="mb-6">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

          <div>

            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              Company Drives
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Explore placement and internship opportunities
              available for you.
            </p>

          </div>

          <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-xl text-sm font-medium">
            {companies.length} Opportunities
          </div>

        </div>

      </div>


      {/* ======================================================
          ERROR
      ====================================================== */}

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3">

          <AlertCircle
            className="h-5 w-5 text-red-600 mt-0.5"
          />

          <div>

            <p className="font-medium text-red-800">
              Unable to load company drives
            </p>

            <p className="text-sm text-red-700 mt-1">
              {error}
            </p>

            <button
              onClick={loadCompanies}
              className="mt-3 text-sm font-medium text-red-800 underline"
            >
              Try again
            </button>

          </div>

        </div>
      )}


      {/* ======================================================
          SEARCH + FILTER
      ====================================================== */}

      <div className="bg-white border border-gray-200 rounded-2xl p-4 mb-6 shadow-sm">

        <div className="flex flex-col md:flex-row gap-3">

          {/* Search */}

          <div className="relative flex-1">

            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={19}
            />

            <input
              type="text"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Search company, job profile..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />

          </div>


          {/* Filter */}

          <select
            value={filter}
            onChange={(e) =>
              setFilter(e.target.value)
            }
            className="md:w-52 px-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >

            <option value="all">
              All Drives
            </option>

            <option value="placement">
              Placement
            </option>

            <option value="internship">
              Internship
            </option>

          </select>

        </div>

      </div>


      {/* ======================================================
          EMPTY STATE
      ====================================================== */}

      {filteredCompanies.length === 0 && !error && (

        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">

          <Building2
            className="mx-auto h-12 w-12 text-gray-300"
          />

          <h3 className="mt-4 text-lg font-semibold text-gray-800">
            No company drives found
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            No company drives are currently available.
          </p>

        </div>

      )}


      {/* ======================================================
          COMPANY CARDS
      ====================================================== */}

      {filteredCompanies.length > 0 && (

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

          {filteredCompanies.map((company) => {

            const isEligible =
              company.isEligible !== false;

            const hasApplied =
              company.hasApplied === true;

            const isApplying =
              applyingId === company.id;


            return (

              <div
                key={company.id}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
              >

                {/* ==================================================
                    CARD HEADER
                ================================================== */}

                <div className="p-5 border-b border-gray-100">

                  <div className="flex items-start justify-between gap-3">

                    <div className="flex items-center gap-3 min-w-0">

                      <div className="h-12 w-12 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">

                        <Building2
                          className="h-6 w-6 text-blue-600"
                        />

                      </div>

                      <div className="min-w-0">

                        <h2 className="font-semibold text-gray-900 truncate">
                          {displayValue(
                            company.company_name
                          )}
                        </h2>

                        <p className="text-sm text-gray-500 truncate">
                          {displayValue(
                            company.job_profile
                          )}
                        </p>

                      </div>

                    </div>


                    {/* STATUS */}

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                        company.registration_status ===
                        "open"
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {company.registration_status ===
                      "open"
                        ? "Open"
                        : "Closed"}
                    </span>

                  </div>

                </div>


                {/* ==================================================
                    CARD BODY
                ================================================== */}

                <div className="p-5 space-y-3">

                  {/* Drive Date */}

                  <div className="flex items-center gap-3 text-sm">

                    <CalendarDays
                      className="h-4 w-4 text-gray-400"
                    />

                    <span className="text-gray-600">
                      Drive Date:
                    </span>

                    <span className="font-medium text-gray-800 ml-auto">
                      {formatDate(company.date)}
                    </span>

                  </div>


                  {/* Registration */}

                  <div className="flex items-center gap-3 text-sm">

                    <Clock
                      className="h-4 w-4 text-gray-400"
                    />

                    <span className="text-gray-600">
                      Registration:
                    </span>

                    <span className="font-medium text-gray-800 ml-auto">
                      {formatDate(
                        company.reg_end_date
                      )}
                    </span>

                  </div>


                  {/* Drive Type */}

                  <div className="flex items-center gap-3 text-sm">

                    <BriefcaseBusiness
                      className="h-4 w-4 text-gray-400"
                    />

                    <span className="text-gray-600">
                      Drive Type:
                    </span>

                    <span className="font-medium text-gray-800 ml-auto capitalize">
                      {displayValue(
                        company.drive_type
                      )}
                    </span>

                  </div>


                  {/* Openings */}

                  <div className="flex items-center gap-3 text-sm">

                    <Users
                      className="h-4 w-4 text-gray-400"
                    />

                    <span className="text-gray-600">
                      Openings:
                    </span>

                    <span className="font-medium text-gray-800 ml-auto">
                      {displayValue(
                        company.job_openings
                      )}
                    </span>

                  </div>


                  {/* Venue */}

                  <div className="flex items-center gap-3 text-sm">

                    <MapPin
                      className="h-4 w-4 text-gray-400"
                    />

                    <span className="text-gray-600">
                      Venue:
                    </span>

                    <span className="font-medium text-gray-800 ml-auto truncate max-w-[160px]">
                      {displayValue(
                        company.venue
                      )}
                    </span>

                  </div>


                  {/* Salary */}

                  <div className="flex items-center gap-3 text-sm">

                    <IndianRupee
                      className="h-4 w-4 text-gray-400"
                    />

                    <span className="text-gray-600">
                      Salary:
                    </span>

                    <span className="font-semibold text-green-600 ml-auto">
                      {displayValue(
                        company.salary_offered
                      )}
                    </span>

                  </div>

                </div>


                {/* ==================================================
                    CARD FOOTER
                ================================================== */}

                <div className="px-5 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">

                  {/* VIEW DETAILS */}

                  <button
                    onClick={() =>
                      handleViewDetails(company)
                    }
                    className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >

                    View Details

                    <ChevronRight size={16} />

                  </button>


                  {/* ==================================================
                      APPLY / APPLIED / NOT ELIGIBLE
                  ================================================== */}

                  {hasApplied ? (

                    <button
                      disabled
                      className="px-5 py-2 rounded-xl bg-gray-200 text-gray-500 text-sm font-medium cursor-not-allowed"
                    >
                      Applied
                    </button>

                  ) : !isEligible ? (

                    <button
                      disabled
                      className="px-5 py-2 rounded-xl bg-red-50 text-red-500 text-sm font-medium cursor-not-allowed border border-red-100"
                    >
                      Not Eligible
                    </button>

                  ) : (

                    <button
                      onClick={() =>
                        handleApply(company)
                      }
                      disabled={isApplying}
                      className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                    >

                      {isApplying ? (

                        <>
                          <Loader2
                            size={15}
                            className="animate-spin"
                          />

                          Applying...
                        </>

                      ) : (

                        <>
                          <CheckCircle2
                            size={15}
                          />

                          Apply Now
                        </>

                      )}

                    </button>

                  )}

                </div>

              </div>

            );

          })}

        </div>

      )}


      {/* ======================================================
          DETAILS MODAL
      ====================================================== */}

      {showDetails && selectedCompany && (

        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-xl">

            {/* ==================================================
                MODAL HEADER
            ================================================== */}

            <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between">

              <div className="flex items-center gap-3">

                <div className="h-11 w-11 rounded-xl bg-blue-50 flex items-center justify-center">

                  <Building2
                    className="h-6 w-6 text-blue-600"
                  />

                </div>

                <div>

                  <h2 className="text-xl font-bold text-gray-900">

                    {displayValue(
                      selectedCompany.company_name
                    )}

                  </h2>

                  <p className="text-sm text-gray-500">

                    {displayValue(
                      selectedCompany.job_profile
                    )}

                  </p>

                </div>

              </div>


              <button
                onClick={closeDetails}
                className="p-2 rounded-lg hover:bg-gray-100"
              >

                <X size={20} />

              </button>

            </div>


            {/* ==================================================
                MODAL CONTENT
            ================================================== */}

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-150px)]">

              {/* STATUS */}

              <div className="mb-6">

                {selectedCompany.hasApplied ? (

                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 text-gray-600 text-sm font-medium">

                    <CheckCircle2 size={17} />

                    Application Submitted

                  </div>

                ) : selectedCompany.isEligible === false ? (

                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-600 text-sm font-medium border border-red-100">

                    <AlertCircle size={17} />

                    Not Eligible

                  </div>

                ) : (

                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-50 text-green-700 text-sm font-medium">

                    <CheckCircle2 size={17} />

                    Eligible to Apply

                  </div>

                )}

              </div>


              {/* ==================================================
                  COMPANY INFORMATION
              ================================================== */}

              <section className="mb-6">

                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Company Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <InfoItem
                    icon={Building2}
                    label="Company Type"
                    value={
                      selectedCompany.company_type
                    }
                  />

                  <InfoItem
                    icon={BriefcaseBusiness}
                    label="Drive Type"
                    value={
                      selectedCompany.drive_type
                    }
                  />

                  <InfoItem
                    icon={BriefcaseBusiness}
                    label="Job Profile"
                    value={
                      selectedCompany.job_profile
                    }
                  />

                  <InfoItem
                    icon={Users}
                    label="Job Openings"
                    value={
                      selectedCompany.job_openings
                    }
                  />

                </div>

              </section>


              {/* ==================================================
                  DRIVE INFORMATION
              ================================================== */}

              <section className="mb-6">

                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Drive Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <InfoItem
                    icon={CalendarDays}
                    label="Drive Date"
                    value={formatDate(
                      selectedCompany.date
                    )}
                  />

                  <InfoItem
                    icon={CalendarDays}
                    label="Registration End"
                    value={formatDate(
                      selectedCompany.reg_end_date
                    )}
                  />

                  <InfoItem
                    icon={Clock}
                    label="Registration Time"
                    value={formatTime(
                      selectedCompany.registration_time
                    )}
                  />

                  <InfoItem
                    icon={MapPin}
                    label="Venue"
                    value={
                      selectedCompany.venue
                    }
                  />

                </div>

              </section>


              {/* ==================================================
                  ELIGIBILITY
              ================================================== */}

              <section className="mb-6">

                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Eligibility Criteria
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <InfoItem
                    label="Recruitment Method"
                    value={
                      selectedCompany.recruitment_method
                    }
                  />

                  <InfoItem
                    label="Eligible Years"
                    value={getArrayText(
                      selectedCompany.eligible_batch_years
                    )}
                  />

                  <InfoItem
                    label="Eligible Branches"
                    value={getArrayText(
                      selectedCompany.eligible_branches
                    )}
                  />

                  <InfoItem
                    label="Eligible Colleges"
                    value={getArrayText(
                      selectedCompany.eligible_colleges
                    )}
                  />

                  <InfoItem
                    label="SSC Criteria"
                    value={
                      selectedCompany.ssc_criteria
                    }
                  />

                  <InfoItem
                    label="HSC Criteria"
                    value={
                      selectedCompany.hsc_criteria
                    }
                  />

                  <InfoItem
                    label="CGPA Criteria"
                    value={
                      selectedCompany.cgpa_criteria
                    }
                  />

                  <InfoItem
                    label="Backlog Criteria"
                    value={
                      selectedCompany.backlog_criteria
                    }
                  />

                </div>

              </section>


              {/* ==================================================
                  NOT ELIGIBLE REASONS
                  ONLY INSIDE DETAILS
              ================================================== */}

              {selectedCompany.isEligible === false &&
                Array.isArray(
                  selectedCompany.eligibilityReasons
                ) &&
                selectedCompany.eligibilityReasons.length >
                  0 && (

                  <section className="mb-6">

                    <div className="rounded-xl border border-red-100 bg-red-50 p-4">

                      <div className="flex items-start gap-3">

                        <AlertCircle
                          className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0"
                        />

                        <div>

                          <h3 className="font-semibold text-red-700">
                            Eligibility requirements not met
                          </h3>

                          <ul className="mt-2 space-y-1">

                            {selectedCompany.eligibilityReasons.map(
                              (reason, index) => (

                                <li
                                  key={index}
                                  className="text-sm text-red-600"
                                >
                                  • {reason}
                                </li>

                              )
                            )}

                          </ul>

                        </div>

                      </div>

                    </div>

                  </section>

                )}


              {/* ==================================================
                  COMPENSATION
              ================================================== */}

              <section className="mb-6">

                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Compensation
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                  <InfoItem
                    icon={IndianRupee}
                    label="Salary Offered"
                    value={
                      selectedCompany.salary_offered
                    }
                  />

                  <InfoItem
                    icon={IndianRupee}
                    label="Internship Stipend"
                    value={
                      selectedCompany.internship_stipend
                    }
                  />

                  <InfoItem
                    label="Company Bond"
                    value={
                      selectedCompany.company_bond
                    }
                  />

                  <InfoItem
                    label="Resume Required"
                    value={
                      selectedCompany.resume_required
                    }
                  />

                </div>

              </section>


              {/* ==================================================
                  COMPANY DESCRIPTION
              ================================================== */}

              {selectedCompany.company_related_info && (

                <section className="mb-6">

                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    About the Company
                  </h3>

                  <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600 leading-6">

                    {
                      selectedCompany.company_related_info
                    }

                  </div>

                </section>

              )}


              {/* ==================================================
                  FILES
              ================================================== */}

              {Array.isArray(
                selectedCompany.files
              ) &&
                selectedCompany.files.length > 0 && (

                  <section className="mb-6">

                    <h3 className="text-lg font-semibold text-gray-900 mb-3">
                      Company Documents
                    </h3>

                    <div className="space-y-2">

                      {selectedCompany.files.map(
                        (file) => (

                          <a
                            key={file.id}
                            href={file.file}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50"
                          >

                            <FileText
                              className="h-5 w-5 text-blue-600"
                            />

                            <span className="text-sm font-medium text-gray-700">
                              View Document
                            </span>

                          </a>

                        )
                      )}

                    </div>

                  </section>

                )}


              {(selectedCompany.resume_required === "required" ||
                selectedCompany.resumeRequired === "required") &&
                !selectedCompany.hasApplied && (
                  <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
                    <label className="block text-sm font-medium text-blue-900">
                      Resume required to apply
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={(event) => setResumeFile(event.target.files?.[0] || null)}
                        className="mt-2 block w-full text-sm text-blue-900"
                      />
                    </label>
                    {resumeFile && (
                      <p className="mt-2 text-xs text-blue-700">Selected: {resumeFile.name}</p>
                    )}
                  </div>
                )}

              {/* ==================================================
                  APPLY MESSAGE
              ================================================== */}

              {applyMessage && (

                <div
                  className={`mb-4 p-3 rounded-xl text-sm ${
                    selectedCompany.isEligible === false
                      ? "bg-red-50 text-red-700"
                      : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {applyMessage}
                </div>

              )}

            </div>


            {/* ==================================================
                MODAL FOOTER
            ================================================== */}

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">

              <button
                onClick={closeDetails}
                className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50"
              >
                Close
              </button>


              {/* APPLIED */}

              {selectedCompany.hasApplied ? (

                <button
                  disabled
                  className="px-5 py-2.5 rounded-xl bg-gray-200 text-gray-500 font-medium cursor-not-allowed"
                >
                  Applied
                </button>

              ) : selectedCompany.isEligible === false ? (

                /* NOT ELIGIBLE */

                <button
                  disabled
                  className="px-5 py-2.5 rounded-xl bg-red-50 text-red-500 border border-red-100 font-medium cursor-not-allowed"
                >
                  Not Eligible
                </button>

              ) : (

                /* APPLY */

                <button
                  onClick={() =>
                    handleApply(
                      selectedCompany
                    )
                  }
                  disabled={
                    applyingId ===
                      selectedCompany.id ||
                    eligibilityLoading
                  }
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                >

                  {applyingId ===
                  selectedCompany.id ? (

                    <>
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />

                      Applying...
                    </>

                  ) : (

                    <>
                      <CheckCircle2
                        size={17}
                      />

                      Apply Now
                    </>

                  )}

                </button>

              )}

            </div>

          </div>

        </div>

      )}

    </div>
  );
}


// ============================================================
// INFO ITEM
// ============================================================

function InfoItem({
  icon: Icon,
  label,
  value,
}) {
  return (

    <div className="rounded-xl border border-gray-200 p-4">

      <div className="flex items-start gap-3">

        {Icon && (

          <Icon
            className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0"
          />

        )}

        <div className="min-w-0">

          <p className="text-xs text-gray-500 mb-1">
            {label}
          </p>

          <p className="text-sm font-medium text-gray-800 break-words">
            {displayValue(value)}
          </p>

        </div>

      </div>

    </div>

  );
}
