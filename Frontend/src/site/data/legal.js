/** Legal text carried over unchanged from the previous site, apart from its placeholder phone number. */
export const LEGAL_UPDATED = "November 21, 2025";

export const LEGAL = [
  { id: "privacy-policy", title: "Privacy Policy", blocks: [
    { p: ["Track TNP system is committed to protecting your privacy and ensuring the confidentiality of the personal information you provide. This Privacy Policy describes how we collect, use, store, share, and protect your data when you access or use the Track TNP Training & Placement Management System.", "By using Track TNP, you agree to the practices described in this Privacy Policy."] },
    { h: "1. Information We Collect" },
    { minor: true, h: "Personal Information", list: ["Full name, email address, phone number", "Date of birth, gender, address (if provided by institution)", "ID numbers (Roll No., Registration ID, Institution ID)", "Profile picture (optional)"] },
    { minor: true, h: "Academic Information", list: ["Course, department, semester, batch", "Attendance records, marks, grades", "Skill sets, certifications, project records", "Resume details uploaded by students"] },
    { minor: true, h: "Placement-Related Data", list: ["Eligibility criteria status", "Application history, shortlisted status", "Company assessments, interview results", "Uploaded documents (resumes, cover letters, certificates)"] },
    { minor: true, h: "System Usage & Log Data", list: ["Login history, browser type, device type", "User interactions and navigation patterns", "IP address for security monitoring"] },
    { p: "We do NOT collect biometric data, payment information, or unnecessary personal identifiers." },
    { h: "2. How We Use Your Information", p: "Your data is used strictly for improving Training & Placement operations:" },
    { minor: true, h: "Platform Functionality", list: ["Creating personalized dashboards", "Displaying placement opportunities based on eligibility", "Automating workflows and notifications"] },
    { minor: true, h: "Academic & Placement Analysis", list: ["Generating performance analytics", "Identifying skill gaps", "Providing career readiness insights"] },
    { p: "We do NOT sell your data, share with advertisers, or use for non-educational purposes." },
    { h: "3. Data Storage & Security", p: "Track TNP uses enterprise-level security standards:", list: ["Encrypted database storage and HTTPS/SSL transmission", "Hashed and salted passwords (bcrypt/argon2)", "Role-Based Access Control (RBAC)", "Daily automated backups", "Firewall and network security filtering", "Continuous activity logging and threat detection"] },
    { h: "4. Data Sharing & Disclosure", p: "We only share data when absolutely necessary:", list: ["With recruiters: Only for students who opt-in or apply", "With institution authorities: For academic evaluation and auditing", "Legal requirements: Government requests, court orders", "We never sell or trade personal information to third parties"] },
  ] },
  { id: "terms-conditions", title: "Terms & Conditions", blocks: [
    { p: "By accessing Track TNP, you agree to comply with these terms and conditions. These terms govern your use of the platform and outline the responsibilities of all users." },
    { h: "User Responsibilities", list: ["Provide accurate and up-to-date information", "Maintain confidentiality of login credentials", "Use the platform only for legitimate educational and placement purposes", "Respect intellectual property rights", "Comply with all applicable laws and institutional policies"] },
    { h: "Prohibited Activities", list: ["Attempting unauthorized access to system resources", "Sharing account credentials with others", "Uploading malicious content or files", "Misrepresenting information for placement purposes", "Interfering with system operations or other users' access"] },
  ] },
  { id: "data-usage", title: "Data Usage Policy", blocks: [
    { p: "This policy outlines how your data is used within the Track TNP platform and the measures we take to ensure responsible data handling." },
    { h: "Data Retention", list: ["Student records: Until graduation + institutional retention period", "Placement records: As required by institutional guidelines", "Login logs: 6-12 months", "Assessment data: Duration of academic year unless extended"] },
    { h: "User Roles & Access" },
    { minor: true, h: "Students", p: "View and update profiles, access placement opportunities, upload documents, track applications" },
    { minor: true, h: "Staff/TPO", p: "Manage student profiles, upload notices, evaluate performance, track company interactions, generate reports" },
    { minor: true, h: "Admin", p: "Full system control, manage users and roles, access complete institutional data, archive records" },
  ] },
  { id: "cookies", title: "Cookies Policy", blocks: [
    { p: "Track TNP uses cookies and similar tracking technologies to enhance user experience and maintain platform functionality." },
    { h: "Types of Cookies We Use", list: ["Session cookies: Maintain login state and user sessions", "Preference cookies: Store UI/theme preferences and settings", "Analytics cookies: Measure system performance and usage patterns"], },
    { p: "Cookies do not store sensitive personal information like passwords or payment details." },
    { h: "Managing Cookies", p: "You can control cookies through your browser settings. However, disabling certain cookies may affect platform functionality and user experience." },
  ] },
  { id: "user-rights", title: "User Rights & Controls", blocks: [
    { p: "Every user has specific rights regarding their personal data:", list: ["Right to Access: Request full details of stored information", "Right to Correction: Update incorrect or outdated data", "Right to Deletion: Request removal of personal data (subject to institutional policies)", "Right to Restrict Use: Limit specific data operations", "Right to Withdraw Consent: Remove permission for optional data collection", "Right to Raise Concerns: Report privacy violations"] },
    { p: "Requests can be made through institutional authorities or Track TNP support. We respond to all validated requests within a reasonable timeframe." },
  ] },
  { id: "contact-support", title: "Contact & Support", blocks: [
    { p: ["You may also contact your institution's TNP Department for internal data-related concerns.", "Note: This privacy policy may be updated periodically to reflect new features, legal requirements, or security improvements. Major changes will be communicated to all users.", "For privacy concerns, data requests, or general queries, reach out to us:"] },
  ] },
];
