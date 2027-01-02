export const NAV = [
  { to: "/platform", label: "Platform" },
  { to: "/students", label: "Students" },
  { to: "/institutions", label: "Institutions" },
  { to: "/about", label: "About" },
  { to: "/resources", label: "Resources" },
];

// The only official contact address. Every page reads it from here.
export const EMAIL = "incorbis7@gmail.com";
export const HOURS = "Monday to Friday, 9:00 AM to 5:00 PM";

export const SOCIAL = [
  { id: "linkedin", label: "Incorbis on LinkedIn", href: "https://www.linkedin.com/company/incorbis" },
  { id: "instagram", label: "Incorbis on Instagram", href: "https://www.instagram.com/incorbis.official" },
  { id: "x", label: "Incorbis on X", href: "https://x.com/incorbis" },
  { id: "facebook", label: "Incorbis on Facebook", href: "https://www.facebook.com/profile.php?id=61570261174985" },
  { id: "youtube", label: "Incorbis on YouTube", href: "https://youtube.com/@incorbis" },
];

export const DASHBOARD_BY_ROLE = {
  student: "/studentdashboard",
  volunteer: "/volunteerdashboard",
  department_coordinator: "/departmentcoordinatordashboard",
  college_coordinator: "/collegecoordinatordashboard",
  admin: "/admindashboard",
};

/** Where a signed-in user belongs. Students finish their profile before they reach the dashboard. */
export function homeFor(user) {
  if (user.role === "student" && !user.is_verified) return "/firstlogin";
  return DASHBOARD_BY_ROLE[user.role] || "/";
}
