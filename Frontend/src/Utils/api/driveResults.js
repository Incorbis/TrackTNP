const outcomeLabels = {
  pending: "Pending",
  internship: "Internship",
  placement: "Placement",
  not_selected: "Not Selected",
};

// Exported so the admin Overview page can format salary strings the same
// way the Results page does.
const parseLpaToRupees = (value) => {
  if (!value) return 0;
  const amount = Number(String(value).replace(/[^\d.]/g, ""));
  if (!Number.isFinite(amount)) return 0;
  return /lpa|lakh/i.test(String(value)) ? amount * 100000 : amount;
};

export { outcomeLabels, parseLpaToRupees };

export const mapDriveApplication = (application) => ({
  id: application.id,
  applicationId: application.id,
  name: application.student_name || "Student",
  prn: application.prn_number,
  college: application.college_name,
  collegeId: application.college_id,
  department: application.department_name,
  departmentId: application.department_id,
  company: application.company_name,
  package: application.outcome === "placement"
    ? parseLpaToRupees(application.salary_offered)
    : 0,
  outcome: application.outcome,
  outcomeLabel: outcomeLabels[application.outcome] || "Pending",
  rounds: application.rounds || [],
  readyForDecision: application.ready_for_decision,
  year: application.year,
  venue: application.venue,
  salaryOffered: application.salary_offered,
  internshipStipend: application.internship_stipend,
});
