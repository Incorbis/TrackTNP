/**
 * What the product does, checked against the Django API and dashboard routes.
 * Copy on the site is built from this file, so a claim only needs correcting once.
 */
export const ROLES = [
  { id: "admin", name: "Admin", color: "var(--role-admin)", line: "Runs the season. Adds students and staff, opens drives, sends notices and records the final outcome for every candidate." },
  { id: "college", name: "College coordinator", color: "var(--role-college)", line: "Follows one college. Sees its students, the drives open to them, their results and the shared calendar." },
  { id: "department", name: "Department coordinator", color: "var(--role-department)", line: "Follows one department. Sees its students, drives and results, and opens the offer letters they upload." },
  { id: "volunteer", name: "Volunteer", color: "var(--role-volunteer)", line: "Runs the room on drive day. Marks who turned up and records each round for the drives assigned to them." },
  { id: "student", name: "Student", color: "var(--role-student)", line: "Keeps one profile, sees which drives they qualify for, applies, and stores the offer letters that follow." },
];

/** act = can change it, see = can read it */
export const STOPS = [
  { id: "records", name: "Student records", access: { admin: "act", college: "see", department: "see", student: "act" } },
  { id: "drives", name: "Drives", access: { admin: "act", college: "see", department: "see", volunteer: "see", student: "act" } },
  { id: "attendance", name: "Attendance", access: { volunteer: "act" } },
  { id: "rounds", name: "Rounds", access: { admin: "act", college: "see", department: "see", volunteer: "act" } },
  { id: "outcome", name: "Final outcome", access: { admin: "act", college: "see", department: "see" } },
  { id: "offers", name: "Offer letters", access: { department: "see", student: "act" } },
  { id: "calendar", name: "Calendar", access: { admin: "act", college: "see", department: "see", volunteer: "see", student: "see" } },
  { id: "notices", name: "Notices", access: { admin: "act", college: "see", department: "see", volunteer: "see", student: "see" } },
];

export const JOURNEY = [
  { name: "Account", who: "Admin", text: "Students are added one at a time or imported from an Excel or CSV sheet. Rows with problems are reported back by row number." },
  { name: "Profile", who: "Student", text: "The first sign-in opens a six-step profile: personal details, education, semester results and achievements." },
  { name: "Drive opens", who: "Admin", text: "The drive goes live with its criteria, venue, deadline and named rounds. Registration closes itself after the end date." },
  { name: "Application", who: "Student", text: "TrackTNP checks batch, branch, college, marks and backlogs before an application goes through." },
  { name: "Drive day", who: "Volunteer", text: "Assigned volunteers mark each applicant present or absent. Only students marked present move on." },
  { name: "Rounds", who: "Volunteer or admin", text: "Each round is passed or failed in order. Nobody reaches round three without clearing round two." },
  { name: "Outcome", who: "Admin", text: "Placement, internship or not selected. Students then upload the offer letter, and the joining letter once it is final." },
];

export const CAPABILITIES = [
  { name: "Student records", text: "Profiles, semester results, past qualifications and backlogs", roles: ["admin", "college", "department", "student"] },
  { name: "Bulk import", text: "Excel or CSV, with row-by-row error reports", roles: ["admin"] },
  { name: "Recruitment drives", text: "Placement, internship and internship with PPO", roles: ["admin", "college", "department", "volunteer", "student"] },
  { name: "Eligibility checks", text: "Seven criteria, with the reason shown when one fails", roles: ["admin", "student"] },
  { name: "Drive-day attendance", text: "Present, absent or pending for every applicant", roles: ["volunteer"] },
  { name: "Round tracking", text: "Named rounds, cleared strictly in sequence", roles: ["admin", "volunteer", "college", "department"] },
  { name: "Offer letters", text: "Offer and joining documents with package and status", roles: ["student", "department"] },
  { name: "Resume builder", text: "Nine templates, exported as PDF or LaTeX", roles: ["student"] },
  { name: "Targeted notices", text: "By college, department and year, with read counts", roles: ["admin", "college", "department", "volunteer", "student"] },
  { name: "Shared calendar", text: "Drives, interviews, meetings, deadlines and exams", roles: ["admin", "college", "department", "volunteer", "student"] },
];

/** Gaps listed in the project's implementation roadmap that are still open. */
export const PLANNED = [
  { name: "Self-service passwords", text: "Resetting or changing a password without asking an administrator." },
  { name: "College and department setup", text: "Adding and editing colleges and departments from the admin dashboard." },
  { name: "Saved resumes", text: "Keeping resume drafts on the server so they follow you between devices." },
];
