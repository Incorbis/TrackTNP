/**
 * The same rules and messages as check_student_company_eligibility in the API,
 * reduced to the criteria the demo exposes.
 */
export const DEMO_DRIVE = { branches: ["Computer", "IT", "E&TC"], hsc: 60, cgpa: 7, noBacklogs: true };

export function checkEligibility(student, drive = DEMO_DRIVE) {
  const reasons = [];
  if (!drive.branches.includes(student.branch)) reasons.push("Student branch is not eligible.");
  if (student.hsc < drive.hsc) reasons.push("HSC percentage does not meet the criteria.");
  if (student.cgpa < drive.cgpa) reasons.push("CGPA does not meet the criteria.");
  if (drive.noBacklogs && student.backlogs > 0) reasons.push("Student has live backlogs.");
  return reasons;
}
