import React, { useState, useEffect, useCallback, useRef } from "react";
import { X, Edit2, Upload, User, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { useTheme } from "../../Utils/context/ThemeContext";
import { apiClient } from "../../Utils/api/client";
import { uploadStudentProfileImage } from "../../Utils/api/studentOverviewApi";

const style = document.createElement("style");
style.textContent = `@import url('https://fonts.googleapis.com/css2?family=Urbanist:wght@300;400;500;600;700&display=swap'); * { font-family: 'Urbanist', sans-serif; }`;
document.head.appendChild(style);

// ─── small reusable pieces ────────────────────────────────────────────────────

const FieldDisplay = ({ label, value, isDark }) => (
  <div className="mb-4">
    <label className={`text-sm block mb-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>{label}</label>
    <p className={`text-base font-medium ${isDark ? "text-slate-50" : "text-slate-900"}`}>{value || "Not provided"}</p>
  </div>
);

const Modal = ({ isOpen, onClose, title, children, isDark, onSave, saving, saveError, saveSuccess }) => {
  if (!isOpen) return null;
  return (
    <div className={`fixed inset-0 ${isDark ? "bg-black/80" : "bg-black/60"} backdrop-blur-sm flex items-center justify-center z-50 p-4`}>
      <div className={`${isDark ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200"} border rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden`}>
        <div className={`sticky top-0 ${isDark ? "bg-slate-800 border-slate-700" : "bg-slate-100 border-slate-200"} border-b px-6 py-4 flex items-center justify-between`}>
          <h2 className={`text-2xl font-bold ${isDark ? "text-slate-50" : "text-slate-900"}`}>{title}</h2>
          <button onClick={onClose} className={`p-2 rounded-lg transition-colors ${isDark ? "hover:bg-slate-700 text-slate-400" : "hover:bg-slate-50 text-slate-600"}`}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">{children}</div>
        <div className={`sticky bottom-0 ${isDark ? "bg-slate-800 border-slate-700" : "bg-slate-100 border-slate-200"} border-t px-6 py-4 flex items-center justify-between gap-4`}>
          <div className="flex items-center gap-2 text-sm">
            {saving && <><Loader2 className="w-4 h-4 animate-spin text-blue-500" /><span className={isDark ? "text-slate-400" : "text-slate-600"}>Saving…</span></>}
            {saveError && <><AlertCircle className="w-4 h-4 text-red-500" /><span className="text-red-500">{saveError}</span></>}
            {saveSuccess && <><CheckCircle2 className="w-4 h-4 text-green-500" /><span className="text-green-500">Saved successfully</span></>}
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className={`px-4 py-2 rounded-lg border text-sm font-medium ${isDark ? "border-slate-600 text-slate-300 hover:bg-slate-700" : "border-slate-300 text-slate-600 hover:bg-slate-50"}`}>
              Cancel
            </button>
            <button onClick={onSave} disabled={saving} className={`px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors ${saving ? "opacity-60 cursor-not-allowed" : ""}`}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SectionCard = ({ title, onEdit, children, isDark }) => (
  <div className={`${isDark ? "bg-slate-900 border-slate-700 shadow-lg shadow-black/20" : "bg-white border-slate-200 shadow-md"} rounded-xl border transition-all hover:shadow-xl`}>
    <div className={`px-6 py-4 ${isDark ? "border-slate-700" : "border-slate-200"} border-b flex items-center justify-between`}>
      <h2 className={`text-lg font-semibold ${isDark ? "text-slate-50" : "text-slate-900"}`}>{title}</h2>
      <button onClick={onEdit} className={`flex items-center gap-2 px-4 py-2 text-sm border rounded-lg transition-colors ${isDark ? "border-slate-600 bg-slate-700 hover:bg-slate-600 text-slate-50" : "border-slate-300 bg-white hover:bg-slate-50 text-slate-900"}`}>
        <Edit2 className="w-4 h-4" /> Edit
      </button>
    </div>
    <div className="p-6">{children}</div>
  </div>
);

const InputField = ({ label, type = "text", value, onChange, isDark, placeholder = "" }) => (
  <div>
    <label className={`block text-sm font-medium mb-2 ${isDark ? "text-slate-200" : "text-slate-700"}`}>{label}</label>
    <input type={type} value={value ?? ""} onChange={onChange} placeholder={placeholder}
      className={`w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? "bg-slate-950 border border-slate-600 text-slate-50 placeholder:text-slate-500" : "bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400"}`} />
  </div>
);

const TextareaField = ({ label, value, onChange, isDark, rows = 3 }) => (
  <div>
    <label className={`block text-sm font-medium mb-2 ${isDark ? "text-slate-200" : "text-slate-700"}`}>{label}</label>
    <textarea value={value ?? ""} onChange={onChange} rows={rows}
      className={`w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? "bg-slate-950 border border-slate-600 text-slate-50" : "bg-white border border-slate-300 text-slate-900"}`} />
  </div>
);

// ─── helpers to map API response → component state ───────────────────────────

const semKeyToApi = { feSem1: "fe_sem1", feSem2: "fe_sem2", seSem1: "se_sem1", seSem2: "se_sem2", teSem1: "te_sem1", teSem2: "te_sem2", beSem1: "be_sem1", beSem2: "be_sem2" };
const apiSemToKey = Object.fromEntries(Object.entries(semKeyToApi).map(([k, v]) => [v, k]));

const platformDisplayNames = {
  codebes: "CodeBes", github: "GitHub", leetcode: "LeetCode",
  codechef: "CodeChef", hackerrank: "HackerRank", gfg: "GeeksforGeeks",
  codeforces: "Codeforces", hackerearth: "HackerEarth",
};
const platformApiNames = Object.fromEntries(Object.entries(platformDisplayNames).map(([k, v]) => [v.toLowerCase(), k]));

function apiToState(data) {
  // ── qualifications ──
  const qualMap = {};
  (data.qualifications || []).forEach((q) => { qualMap[q.qualification_type] = q; });

  const sscQ = qualMap.ssc || {};
  const hscQ = qualMap.hsc || {};
  const diplomaQ = qualMap.diploma || {};

  // ── semester results ──
  const semResults = {};
  (data.semester_results || []).forEach((r) => {
    const key = apiSemToKey[r.semester];
    if (key) semResults[key] = { sgpa: r.sgpa ?? "" };
  });

  // ── coding platforms ──
  const codingPlatforms = {
    codebes: { profile: "", rating: "" }, github: { profile: "", rating: "" },
    leetcode: { profile: "", rating: "" }, codechef: { profile: "", rating: "" },
    hackerrank: { profile: "", rating: "" }, gfg: { profile: "", rating: "" },
    codeforces: { profile: "", rating: "" }, hackerearth: { profile: "", rating: "" },
  };
  const customPlatforms = [{ name: "", link: "" }, { name: "", link: "" }, { name: "", link: "" }];
  let customIdx = 0;

  (data.coding_platforms || []).forEach((cp) => {
    const key = platformApiNames[cp.platform_name.toLowerCase()];
    if (key) {
      codingPlatforms[key] = { profile: cp.profile_url || "", rating: cp.rating || "" };
    } else if (customIdx < 3) {
      customPlatforms[customIdx++] = { name: cp.platform_name, link: cp.profile_url || "" };
    }
  });

  // ── achievements ──
  let techAch = "", nonTechAch = "";
  (data.achievements || []).forEach((a) => {
    if (a.achievement_type === "technical") techAch = a.description;
    if (a.achievement_type === "non_technical") nonTechAch = a.description;
  });

  return {
    personalDetails: {
      firstName: data.first_name || "",
      middleName: data.middle_name || "",
      lastName: data.last_name || "",
      gender: data.gender ? (data.gender.charAt(0).toUpperCase() + data.gender.slice(1)) : "",
      dateOfBirth: data.date_of_birth || "",
      studentMobNo: data.student_mobile || "",
      parentMobNo: data.parent_mobile || "",
      studentEmail: data.student_email || "",
      personalEmail: data.personal_email || "",
      parentEmail: data.parent_email || "",
      linkedin: data.linkedin || "",
      aadharNo: data.aadhar_no || "",
      homeTown: data.home_town || "",
      homeState: data.home_state || "",
    },
    pastQualifications: {
      ssc: {
        board: sscQ.board || "",
        passingYear: sscQ.passing_year || "",
        schoolName: sscQ.institution_name || "",
        percentage: sscQ.percentage || "",
      },
      hsc: {
        board: hscQ.board || "",
        passingYear: hscQ.passing_year || "",
        collegeName: hscQ.institution_name || "",
        percentage: hscQ.percentage || "",
      },
      diploma: {
        board: diplomaQ.board || "",
        passingYear: diplomaQ.passing_year || "",
        collegeName: diplomaQ.institution_name || "",
        percentage: diplomaQ.percentage || "",
      },
    },
    academicDetails: {
      universityRegNo: data.university_reg_no || "",
      rollNo: data.roll_no || "",
      division: data.division || "",
      honours: data.honours || "",
      liveBacklogs: data.live_backlogs ?? "",
      deadBacklogs: data.dead_backlogs ?? "",
      yearsDown: data.years_down ?? "",
      feSem1: semResults.feSem1 || { sgpa: "" },
      feSem2: semResults.feSem2 || { sgpa: "" },
      seSem1: semResults.seSem1 || { sgpa: "" },
      seSem2: semResults.seSem2 || { sgpa: "" },
      teSem1: semResults.teSem1 || { sgpa: "" },
      teSem2: semResults.teSem2 || { sgpa: "" },
      beSem1: semResults.beSem1 || { sgpa: "" },
      beSem2: semResults.beSem2 || { sgpa: "" },
    },
    otherInfo: {
      technicalAchievements: techAch,
      nonTechnicalAchievements: nonTechAch,
      codingPlatforms,
      customPlatforms,
    },
  };
}

// ─── build PATCH payload per section ─────────────────────────────────────────

function buildPayload(section, profileData, qualificationType) {
  const { personalDetails: pd, pastQualifications: pq, academicDetails: ac, otherInfo: oi } = profileData;

  if (section === "personalDetails") {
    return {
      first_name: pd.firstName,
      middle_name: pd.middleName,
      last_name: pd.lastName,
      gender: pd.gender.toLowerCase(),
      date_of_birth: pd.dateOfBirth || null,
      student_mobile: pd.studentMobNo,
      parent_mobile: pd.parentMobNo,
      student_email: pd.studentEmail,
      personal_email: pd.personalEmail,
      parent_email: pd.parentEmail,
      linkedin: pd.linkedin,
      aadhar_no: pd.aadharNo,
      home_town: pd.homeTown,
      home_state: pd.homeState,
    };
  }

  if (section === "pastQualifications") {
    const qualifications = [];
    const ssc = pq.ssc;
    if (ssc.schoolName || ssc.passingYear || ssc.percentage) {
      qualifications.push({ qualification_type: "ssc", board: ssc.board || "", passing_year: ssc.passingYear || "", institution_name: ssc.schoolName || "", percentage: ssc.percentage || "0", city: "", district: "", state: "" });
    }
    const active = pq[qualificationType];
    if (active && (active.collegeName || active.passingYear || active.percentage)) {
      qualifications.push({ qualification_type: qualificationType, board: active.board || "", passing_year: active.passingYear || "", institution_name: active.collegeName || "", percentage: active.percentage || "0", city: "", district: "", state: "" });
    }
    return { qualifications };
  }

  if (section === "academicDetails") {
    const semester_results = Object.entries(semKeyToApi)
      .filter(([key]) => ac[key]?.sgpa)
      .map(([key, sem]) => ({ semester: sem, sgpa: ac[key].sgpa }));
    return {
      university_reg_no: ac.universityRegNo,
      roll_no: ac.rollNo,
      division: ac.division,
      honours: ac.honours,
      live_backlogs: parseInt(ac.liveBacklogs, 10) || 0,
      dead_backlogs: parseInt(ac.deadBacklogs, 10) || 0,
      years_down: parseInt(ac.yearsDown, 10) || 0,
      semester_results,
    };
  }

  if (section === "otherInfo") {
    const achievements = [];
    if (oi.technicalAchievements?.trim()) achievements.push({ achievement_type: "technical", description: oi.technicalAchievements.trim() });
    if (oi.nonTechnicalAchievements?.trim()) achievements.push({ achievement_type: "non_technical", description: oi.nonTechnicalAchievements.trim() });

    const coding_platforms = Object.entries(oi.codingPlatforms)
      .filter(([, v]) => v.profile?.trim())
      .map(([key, v]) => ({ platform_name: platformDisplayNames[key] || key, profile_url: v.profile.trim() }));
    oi.customPlatforms.forEach((p) => {
      if (p.name && p.link?.trim()) coding_platforms.push({ platform_name: p.name, profile_url: p.link.trim() });
    });

    return { achievements, coding_platforms };
  }

  return {};
}

// ─── main component ───────────────────────────────────────────────────────────

const Profile = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeModal, setActiveModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [qualificationType, setQualificationType] = useState("hsc");

  // Avatar state — persisted to User.profile_image on the backend
  const [profileImage, setProfileImage] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  const [imageSuccess, setImageSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const [profileData, setProfileData] = useState({
    personalDetails: {
      firstName: "", middleName: "", lastName: "", gender: "",
      dateOfBirth: "", studentMobNo: "", parentMobNo: "",
      studentEmail: "", personalEmail: "", parentEmail: "",
      linkedin: "", aadharNo: "", homeTown: "", homeState: "",
    },
    pastQualifications: {
      ssc: { board: "", passingYear: "", schoolName: "", percentage: "" },
      hsc: { board: "", passingYear: "", collegeName: "", percentage: "" },
      diploma: { board: "", passingYear: "", collegeName: "", percentage: "" },
    },
    academicDetails: {
      universityRegNo: "", rollNo: "", division: "", honours: "",
      liveBacklogs: "", deadBacklogs: "", yearsDown: "",
      feSem1: { sgpa: "" }, feSem2: { sgpa: "" },
      seSem1: { sgpa: "" }, seSem2: { sgpa: "" },
      teSem1: { sgpa: "" }, teSem2: { sgpa: "" },
      beSem1: { sgpa: "" }, beSem2: { sgpa: "" },
    },
    otherInfo: {
      technicalAchievements: "", nonTechnicalAchievements: "",
      codingPlatforms: {
        codebes: { profile: "", rating: "" }, github: { profile: "", rating: "" },
        leetcode: { profile: "", rating: "" }, codechef: { profile: "", rating: "" },
        hackerrank: { profile: "", rating: "" }, gfg: { profile: "", rating: "" },
        codeforces: { profile: "", rating: "" }, hackerearth: { profile: "", rating: "" },
      },
      customPlatforms: [{ name: "", link: "" }, { name: "", link: "" }, { name: "", link: "" }],
    },
  });

  // ── load profile on mount ──────────────────────────────────────────────────
  useEffect(() => {
    apiClient.get("/students/complete-profile/")
      .then(({ data }) => {
        setProfileData((prev) => ({ ...prev, ...apiToState(data) }));
        setProfileImage(data.profile_image || null);
        // detect which higher-secondary type the student has
        const quals = data.qualifications || [];
        if (quals.some((q) => q.qualification_type === "diploma")) setQualificationType("diploma");
      })
      .catch(() => setLoadError("Failed to load your profile. Please refresh."))
      .finally(() => setLoading(false));
  }, []);

  // ── persist a new avatar ──────────────────────────────────────────────────
  const handleImageUpload = useCallback(async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("Choose a valid image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image must be 5 MB or smaller.");
      return;
    }
    setImageUploading(true);
    setImageError("");
    setImageSuccess(false);
    try {
      const data = await uploadStudentProfileImage(file);
      // Prefer the canonical URL returned by the backend; fall back to a
      // local preview if the storage backend did not echo one.
      setProfileImage(data.profile_image || URL.createObjectURL(file));
      setImageSuccess(true);
      setTimeout(() => setImageSuccess(false), 3000);
    } catch (err) {
      setImageError(
        err.response?.data?.profile_image?.[0] ||
          err.response?.data?.detail ||
          "Could not upload the image. Please try again."
      );
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, []);

  // ── save a section ─────────────────────────────────────────────────────────
  const handleSave = useCallback(async () => {
    setSaving(true);
    setSaveError("");
    setSaveSuccess(false);
    try {
      const payload = buildPayload(activeModal, profileData, qualificationType);
      await apiClient.patch("/students/complete-profile/", payload);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const data = err.response?.data;
      if (data?.detail) {
        setSaveError(data.detail);
      } else if (data && typeof data === "object") {
        const first = Object.values(data).flat()[0];
        setSaveError(typeof first === "string" ? first : "Save failed. Check your inputs.");
      } else {
        setSaveError("Something went wrong. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }, [activeModal, profileData, qualificationType]);

  const openModal = (key) => {
    setActiveModal(key);
    setSaveError("");
    setSaveSuccess(false);
  };

  const closeModal = () => { setActiveModal(null); setSaveError(""); setSaveSuccess(false); };

  // ── loading / error states ─────────────────────────────────────────────────
  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? "bg-slate-950" : "bg-slate-50"}`}>
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? "bg-slate-950" : "bg-slate-50"}`}>
        <div className="flex items-center gap-3 text-red-500">
          <AlertCircle className="w-6 h-6" />
          <p>{loadError}</p>
        </div>
      </div>
    );
  }

  const { personalDetails: pd, pastQualifications: pq, academicDetails: ac, otherInfo: oi } = profileData;

  // ── modal content ──────────────────────────────────────────────────────────
  const renderModalContent = () => {
    switch (activeModal) {

      case "personalDetails":
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { field: "firstName", label: "First Name" },
              { field: "middleName", label: "Middle Name" },
              { field: "lastName", label: "Last Name" },
              { field: "dateOfBirth", label: "Date of Birth", type: "date" },
              { field: "studentMobNo", label: "Student Mobile" },
              { field: "parentMobNo", label: "Parent Mobile" },
              { field: "studentEmail", label: "Student Email", type: "email" },
              { field: "personalEmail", label: "Personal Email", type: "email" },
              { field: "parentEmail", label: "Parent Email", type: "email" },
              { field: "linkedin", label: "LinkedIn URL", placeholder: "https://linkedin.com/in/yourprofile" },
              { field: "aadharNo", label: "Aadhar No" },
              { field: "homeTown", label: "Home Town" },
              { field: "homeState", label: "Home State" },
            ].map(({ field, label, type, placeholder }) =>
              field === "gender" ? null : (
                <InputField key={field} label={label} type={type || "text"} placeholder={placeholder || ""}
                  value={pd[field]}
                  onChange={(e) => setProfileData((prev) => ({ ...prev, personalDetails: { ...prev.personalDetails, [field]: e.target.value } }))}
                  isDark={isDark} />
              )
            )}
            {/* Gender as a select */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDark ? "text-slate-200" : "text-slate-700"}`}>Gender</label>
              <select value={pd.gender}
                onChange={(e) => setProfileData((prev) => ({ ...prev, personalDetails: { ...prev.personalDetails, gender: e.target.value } }))}
                className={`w-full px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? "bg-slate-950 border border-slate-600 text-slate-50" : "bg-white border border-slate-300 text-slate-900"}`}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
        );

      case "pastQualifications":
        return (
          <div className="space-y-6">
            <div>
              <h3 className={`font-semibold mb-4 ${isDark ? "text-slate-50" : "text-slate-900"}`}>SSC (10th) Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { field: "board", label: "Board", placeholder: "e.g., Maharashtra State Board" },
                  { field: "passingYear", label: "Passing Year", placeholder: "e.g., 2020" },
                  { field: "schoolName", label: "School Name" },
                  { field: "percentage", label: "Percentage", placeholder: "e.g., 85.5" },
                ].map(({ field, label, placeholder }) => (
                  <InputField key={field} label={label} placeholder={placeholder || ""}
                    value={pq.ssc[field]}
                    onChange={(e) => setProfileData((prev) => ({ ...prev, pastQualifications: { ...prev.pastQualifications, ssc: { ...prev.pastQualifications.ssc, [field]: e.target.value } } }))}
                    isDark={isDark} />
                ))}
              </div>
            </div>
            <div>
              <h3 className={`font-semibold mb-4 ${isDark ? "text-slate-50" : "text-slate-900"}`}>Higher Secondary</h3>
              <div className="flex gap-4 mb-4">
                {["hsc", "diploma"].map((type) => (
                  <label key={type} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" value={type} checked={qualificationType === type} onChange={(e) => setQualificationType(e.target.value)} className="w-4 h-4" />
                    <span className={isDark ? "text-slate-200" : "text-slate-900"}>{type.toUpperCase()}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { field: "board", label: "Board" },
                  { field: "passingYear", label: "Passing Year" },
                  { field: "collegeName", label: "College / School Name" },
                  { field: "percentage", label: "Percentage" },
                ].map(({ field, label }) => (
                  <InputField key={field} label={label}
                    value={pq[qualificationType][field]}
                    onChange={(e) => setProfileData((prev) => ({ ...prev, pastQualifications: { ...prev.pastQualifications, [qualificationType]: { ...prev.pastQualifications[qualificationType], [field]: e.target.value } } }))}
                    isDark={isDark} />
                ))}
              </div>
            </div>
          </div>
        );

      case "academicDetails":
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { field: "universityRegNo", label: "University Reg No" },
                { field: "rollNo", label: "Roll No" },
                { field: "division", label: "Division" },
                { field: "honours", label: "Honours" },
                { field: "liveBacklogs", label: "Live Backlogs" },
                { field: "deadBacklogs", label: "Dead Backlogs" },
                { field: "yearsDown", label: "Years Down" },
              ].map(({ field, label }) => (
                <InputField key={field} label={label}
                  value={ac[field]}
                  onChange={(e) => setProfileData((prev) => ({ ...prev, academicDetails: { ...prev.academicDetails, [field]: e.target.value } }))}
                  isDark={isDark} />
              ))}
            </div>
            <div>
              <h3 className={`font-semibold mb-4 ${isDark ? "text-slate-50" : "text-slate-900"}`}>Semester SGPA</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { key: "feSem1", label: "FE Sem 1" }, { key: "feSem2", label: "FE Sem 2" },
                  { key: "seSem1", label: "SE Sem 1" }, { key: "seSem2", label: "SE Sem 2" },
                  { key: "teSem1", label: "TE Sem 1" }, { key: "teSem2", label: "TE Sem 2" },
                  { key: "beSem1", label: "BE Sem 1" }, { key: "beSem2", label: "BE Sem 2" },
                ].map(({ key, label }) => (
                  <InputField key={key} label={label} placeholder="0.00"
                    value={ac[key].sgpa}
                    onChange={(e) => setProfileData((prev) => ({ ...prev, academicDetails: { ...prev.academicDetails, [key]: { sgpa: e.target.value } } }))}
                    isDark={isDark} />
                ))}
              </div>
            </div>
          </div>
        );

      case "otherInfo":
        return (
          <div className="space-y-6">
            <TextareaField label="Technical Achievements" value={oi.technicalAchievements}
              onChange={(e) => setProfileData((prev) => ({ ...prev, otherInfo: { ...prev.otherInfo, technicalAchievements: e.target.value } }))}
              isDark={isDark} rows={4} />
            <TextareaField label="Non-Technical Achievements" value={oi.nonTechnicalAchievements}
              onChange={(e) => setProfileData((prev) => ({ ...prev, otherInfo: { ...prev.otherInfo, nonTechnicalAchievements: e.target.value } }))}
              isDark={isDark} rows={4} />
            <div>
              <h3 className={`font-semibold mb-4 ${isDark ? "text-slate-50" : "text-slate-900"}`}>Coding Platforms</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(oi.codingPlatforms).map(([key, platform]) => (
                  <InputField key={key}
                    label={platformDisplayNames[key] || key}
                    placeholder={`https://platform.com/username`}
                    value={platform.profile}
                    onChange={(e) => setProfileData((prev) => ({ ...prev, otherInfo: { ...prev.otherInfo, codingPlatforms: { ...prev.otherInfo.codingPlatforms, [key]: { ...platform, profile: e.target.value } } } }))}
                    isDark={isDark} />
                ))}
              </div>
            </div>
            <div>
              <h3 className={`font-semibold mb-4 ${isDark ? "text-slate-50" : "text-slate-900"}`}>Additional Platforms</h3>
              {oi.customPlatforms.map((platform, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <InputField label="Platform Name" value={platform.name}
                    onChange={(e) => { const p = [...oi.customPlatforms]; p[index] = { ...p[index], name: e.target.value }; setProfileData((prev) => ({ ...prev, otherInfo: { ...prev.otherInfo, customPlatforms: p } })); }}
                    isDark={isDark} />
                  <InputField label="Profile URL" value={platform.link} placeholder="https://platform.com/username"
                    onChange={(e) => { const p = [...oi.customPlatforms]; p[index] = { ...p[index], link: e.target.value }; setProfileData((prev) => ({ ...prev, otherInfo: { ...prev.otherInfo, customPlatforms: p } })); }}
                    isDark={isDark} />
                </div>
              ))}
            </div>
          </div>
        );

      default: return null;
    }
  };

  const modalTitles = {
    personalDetails: "Personal Details",
    pastQualifications: "Past Qualifications",
    academicDetails: "Academic Details",
    otherInfo: "Achievements & Platforms",
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div className={`min-h-screen ${isDark ? "bg-gradient-to-br from-slate-950 to-slate-900" : "bg-gradient-to-br from-slate-50 to-slate-100"}`}>
      <div className="max-w-full mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className={`text-3xl font-bold ${isDark ? "text-slate-50" : "text-slate-900"}`}>Profile Settings</h1>
          <p className={`mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>View and update your profile information</p>
        </div>

        <div className="space-y-6">

          {/* ── Profile avatar (persisted) ── */}
          <div className={`${isDark ? "bg-slate-900 border-slate-700 shadow-lg shadow-black/20" : "bg-white border-slate-200 shadow-md"} rounded-xl border transition-all hover:shadow-xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6`}>
            <div className="relative shrink-0">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-4 border-blue-500/30"
                />
              ) : (
                <div className={`w-24 h-24 rounded-full flex items-center justify-center ${isDark ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"}`}>
                  <User className="w-10 h-10" />
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className={`text-xl font-bold ${isDark ? "text-slate-50" : "text-slate-900"}`}>
                {[pd.firstName, pd.lastName].filter(Boolean).join(" ") || "Your profile"}
              </h2>
              <p className={`text-sm mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                {pd.studentEmail || ""}
              </p>
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={imageUploading}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-60 ${isDark ? "border-slate-600 bg-slate-700 hover:bg-slate-600 text-slate-50" : "border-slate-300 bg-white hover:bg-slate-50 text-slate-900"}`}
                >
                  {imageUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Uploading…
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Upload profile photo
                    </>
                  )}
                </button>
                {(imageError || imageSuccess) && (
                  <span className={`flex items-center gap-1.5 text-sm ${imageError ? "text-red-500" : "text-green-500"}`}>
                    {imageError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    {imageError || "Photo updated"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ── Personal Details ── */}
          <SectionCard title="Personal Details" onEdit={() => openModal("personalDetails")} isDark={isDark}>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <FieldDisplay label="First Name" value={pd.firstName} isDark={isDark} />
              <FieldDisplay label="Middle Name" value={pd.middleName} isDark={isDark} />
              <FieldDisplay label="Last Name" value={pd.lastName} isDark={isDark} />
              <FieldDisplay label="Gender" value={pd.gender} isDark={isDark} />
              <FieldDisplay label="Date of Birth" value={pd.dateOfBirth} isDark={isDark} />
              <FieldDisplay label="Student Mobile" value={pd.studentMobNo} isDark={isDark} />
              <FieldDisplay label="Parent Mobile" value={pd.parentMobNo} isDark={isDark} />
              <FieldDisplay label="Student Email" value={pd.studentEmail} isDark={isDark} />
              <FieldDisplay label="Personal Email" value={pd.personalEmail} isDark={isDark} />
              <FieldDisplay label="Parent Email" value={pd.parentEmail} isDark={isDark} />
              <FieldDisplay label="LinkedIn" value={pd.linkedin} isDark={isDark} />
              <FieldDisplay label="Aadhar No" value={pd.aadharNo} isDark={isDark} />
              <FieldDisplay label="Home Town" value={pd.homeTown} isDark={isDark} />
              <FieldDisplay label="Home State" value={pd.homeState} isDark={isDark} />
            </div>
          </SectionCard>

          {/* ── Past Qualifications ── */}
          <SectionCard title="Past Qualifications" onEdit={() => openModal("pastQualifications")} isDark={isDark}>
            <div className="space-y-6">
              <div>
                <h3 className={`font-semibold mb-3 ${isDark ? "text-slate-300" : "text-slate-700"}`}>SSC (10th)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <FieldDisplay label="Board" value={pq.ssc.board} isDark={isDark} />
                  <FieldDisplay label="Passing Year" value={pq.ssc.passingYear} isDark={isDark} />
                  <FieldDisplay label="School Name" value={pq.ssc.schoolName} isDark={isDark} />
                  <FieldDisplay label="Percentage" value={pq.ssc.percentage} isDark={isDark} />
                </div>
              </div>
              {(pq.hsc.collegeName || pq.hsc.percentage) && (
                <div>
                  <h3 className={`font-semibold mb-3 ${isDark ? "text-slate-300" : "text-slate-700"}`}>HSC (12th)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <FieldDisplay label="Board" value={pq.hsc.board} isDark={isDark} />
                    <FieldDisplay label="Passing Year" value={pq.hsc.passingYear} isDark={isDark} />
                    <FieldDisplay label="College Name" value={pq.hsc.collegeName} isDark={isDark} />
                    <FieldDisplay label="Percentage" value={pq.hsc.percentage} isDark={isDark} />
                  </div>
                </div>
              )}
              {(pq.diploma.collegeName || pq.diploma.percentage) && (
                <div>
                  <h3 className={`font-semibold mb-3 ${isDark ? "text-slate-300" : "text-slate-700"}`}>Diploma</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <FieldDisplay label="Board" value={pq.diploma.board} isDark={isDark} />
                    <FieldDisplay label="Passing Year" value={pq.diploma.passingYear} isDark={isDark} />
                    <FieldDisplay label="College Name" value={pq.diploma.collegeName} isDark={isDark} />
                    <FieldDisplay label="Percentage" value={pq.diploma.percentage} isDark={isDark} />
                  </div>
                </div>
              )}
            </div>
          </SectionCard>

          {/* ── Academic Details ── */}
          <SectionCard title="Academic Details" onEdit={() => openModal("academicDetails")} isDark={isDark}>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-6">
              <FieldDisplay label="University Reg No" value={ac.universityRegNo} isDark={isDark} />
              <FieldDisplay label="Roll No" value={ac.rollNo} isDark={isDark} />
              <FieldDisplay label="Division" value={ac.division} isDark={isDark} />
              <FieldDisplay label="Honours" value={ac.honours} isDark={isDark} />
              <FieldDisplay label="Live Backlogs" value={String(ac.liveBacklogs)} isDark={isDark} />
              <FieldDisplay label="Dead Backlogs" value={String(ac.deadBacklogs)} isDark={isDark} />
              <FieldDisplay label="Years Down" value={String(ac.yearsDown)} isDark={isDark} />
            </div>
            <h3 className={`font-semibold mb-3 ${isDark ? "text-slate-300" : "text-slate-700"}`}>Semester SGPA</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4">
              {[
                { key: "feSem1", label: "FE S1" }, { key: "feSem2", label: "FE S2" },
                { key: "seSem1", label: "SE S1" }, { key: "seSem2", label: "SE S2" },
                { key: "teSem1", label: "TE S1" }, { key: "teSem2", label: "TE S2" },
                { key: "beSem1", label: "BE S1" }, { key: "beSem2", label: "BE S2" },
              ].map(({ key, label }) => (
                <FieldDisplay key={key} label={label} value={ac[key].sgpa || "—"} isDark={isDark} />
              ))}
            </div>
          </SectionCard>

          {/* ── Achievements & Platforms ── */}
          <SectionCard title="Achievements & Platforms" onEdit={() => openModal("otherInfo")} isDark={isDark}>
            <div className="space-y-4">
              <FieldDisplay label="Technical Achievements" value={oi.technicalAchievements} isDark={isDark} />
              <FieldDisplay label="Non-Technical Achievements" value={oi.nonTechnicalAchievements} isDark={isDark} />
              <div>
                <label className={`text-sm block mb-2 ${isDark ? "text-slate-400" : "text-slate-600"}`}>Coding Platforms</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {Object.entries(oi.codingPlatforms)
                    .filter(([, v]) => v.profile)
                    .map(([key, v]) => (
                      <div key={key} className={`px-3 py-2 rounded-lg text-sm ${isDark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"}`}>
                        <span className="font-medium">{platformDisplayNames[key] || key}</span>
                        <p className="truncate text-xs mt-1 opacity-70">{v.profile}</p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </SectionCard>

        </div>
      </div>

      {/* ── Modal ── */}
      <Modal
        isOpen={!!activeModal}
        onClose={closeModal}
        title={modalTitles[activeModal] || ""}
        isDark={isDark}
        onSave={handleSave}
        saving={saving}
        saveError={saveError}
        saveSuccess={saveSuccess}
      >
        {renderModalContent()}
      </Modal>
    </div>
  );
};

export default Profile;
