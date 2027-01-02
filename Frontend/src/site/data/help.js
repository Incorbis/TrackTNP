export const FAQS = [
  { q: "How do I get an account?", a: "Your institution creates it. An administrator adds you individually or as part of an import, then shares your sign-in details. There is no public sign-up.", tag: "Getting started" },
  { q: "Why can't I apply to a drive I can see?", a: "Every drive carries its own criteria. If you do not meet one, the drive shows which: batch, branch, college, SSC, HSC, CGPA or live backlogs. If the detail is wrong, correct your profile or ask your placement cell.", tag: "Students" },
  { q: "How is my CGPA worked out for eligibility?", a: "TrackTNP averages the semester results saved in your profile and compares that figure with the drive's requirement. If no semester results are saved, the check cannot pass, so add them first.", tag: "Students" },
  { q: "I forgot my password. What now?", a: "Passwords cannot be reset from the sign-in page yet. Ask your placement cell or administrator to set a new one for you.", tag: "Getting started" },
  { q: "Can I apply to more than one company?", a: "Yes. You can apply to every open drive you are eligible for, once per drive. Your institution may still have its own policy on what happens after you accept an offer.", tag: "Students" },
  { q: "Who can see my information?", a: "Access follows roles. Administrators manage records, college coordinators see their own college, department coordinators see their own department, and volunteers only work with the drives assigned to them.", tag: "Getting started" },
  { q: "What do we need before importing students?", a: "A sheet with one row per student, including PRN, name, email, mobile, college, department and year. The college and department must already exist in TrackTNP. Rows that fail are listed with the reason, and the rest are still created.", tag: "Institutions" },
  { q: "Do recruiters sign in to TrackTNP?", a: "No. Companies are represented by the drives your placement cell creates. The five roles are admin, college coordinator, department coordinator, volunteer and student.", tag: "Institutions" },
];

export const GUIDES = [
  {
    slug: "first-sign-in", title: "Your first sign-in", audience: "Student", summary: "Complete the six-step profile that opens the rest of your dashboard.",
    steps: [
      ["Sign in with the details you were given", "Use the email and password from your placement cell. New student accounts go straight to profile setup."],
      ["Work through the six steps", "Profile, Personal, Details, Education, Academics and Achievements. Have your SSC and HSC or diploma marks and your semester SGPA figures ready."],
      ["Check your semester results twice", "Drives with a CGPA requirement use the average of these figures. A missing or mistyped semester can make you ineligible."],
      ["Finish and open your dashboard", "Once the profile is saved you land on your student dashboard, and later sign-ins take you there directly."],
    ],
  },
  {
    slug: "apply-to-a-drive", title: "Apply to a drive", audience: "Student", summary: "Read the criteria, attach a resume and get your application in before the deadline.",
    steps: [
      ["Open Company Registration", "Each drive shows its role, date, deadline and whether you are eligible."],
      ["Read the reasons if you are not eligible", "The drive names every criterion you miss. If your profile is out of date, fix it and check again."],
      ["Attach a resume when asked", "Some drives require one. PDF, DOC and DOCX files are accepted."],
      ["Apply before registration closes", "Registration closes automatically after the end date. You can apply to each drive once."],
    ],
  },
  {
    slug: "store-an-offer-letter", title: "Store an offer letter", audience: "Student", summary: "Keep the offer, the package and the joining letter in one place.",
    steps: [
      ["Open Offer Letter and add an entry", "Enter the company, company type, offer type and package in LPA."],
      ["Upload the document", "The entry starts with the status Offer."],
      ["Mark it final when you join", "A final offer also needs the joining letter. Your department coordinator can open both documents."],
    ],
  },
  {
    slug: "build-a-resume", title: "Build a resume", audience: "Student", summary: "Fill in your sections once and try them in nine templates.",
    steps: [
      ["Fill in the sections", "Personal information, education, skills, projects, experience, certifications and achievements."],
      ["Switch between templates", "There are three ATS, three modern and three creative layouts."],
      ["Export it before you leave", "Download a PDF or export LaTeX. Resume drafts are not saved to your account yet, so export before you close the page."],
    ],
  },
  {
    slug: "import-students", title: "Import students from a sheet", audience: "Institution", summary: "Create a whole batch at once and fix only the rows that fail.",
    steps: [
      ["Prepare one row per student", "Include PRN, name, email, mobile, college, department and year."],
      ["Match college and department names", "Use the code or name exactly as it exists in TrackTNP. A department must belong to the college on the same row."],
      ["Upload the .xlsx or .csv file", "Go to Students, then Add Students."],
      ["Correct the rows that were rejected", "Each error gives the row number and the field. Valid rows are created even when others fail."],
    ],
  },
  {
    slug: "open-a-drive", title: "Open a recruitment drive", audience: "Institution", summary: "Set the criteria, name the rounds and let registration run.",
    steps: [
      ["Add the company and role", "Choose placement, internship or internship with PPO, then add the profile, openings, salary or stipend, and venue."],
      ["Set who can apply", "Choose batches, branches and colleges, then any SSC, HSC, CGPA and backlog limits. Leave a criterion empty to skip it."],
      ["Name the rounds in order", "Candidates move through them in this sequence, so list them as they will happen on the day."],
      ["Set the dates", "Registration closes on its own once the end date has passed."],
    ],
  },
  {
    slug: "run-drive-day", title: "Run drive day with volunteers", audience: "Institution", summary: "Assign the room, take attendance and record rounds as they finish.",
    steps: [
      ["Assign volunteers to the drive", "A volunteer can hold several drives and only sees the ones assigned to them."],
      ["Mark attendance", "Set each applicant to present or absent. Only present students can move into rounds."],
      ["Record each round", "Mark passed or failed. A round opens for a student only after every earlier round is passed."],
      ["Record the outcome", "An administrator sets placement, internship or not selected once the rounds are complete."],
    ],
  },
  {
    slug: "send-a-notice", title: "Send a notice to the right people", audience: "Institution", summary: "Reach one department, one year or everyone, and see how many read it.",
    steps: [
      ["Pick a type", "General, drive, result or urgent."],
      ["Choose the audience", "Filter by college, department and year. Leave the filters empty to reach everyone."],
      ["Check the read count", "Each notice shows how many people received it and how many opened it. Notices appear inside TrackTNP and are not sent by email."],
    ],
  },
];
