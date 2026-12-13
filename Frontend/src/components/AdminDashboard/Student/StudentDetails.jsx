import { useEffect, useRef, useState } from "react";
import {
  Award,
  Briefcase,
  BookOpen,
  Building2,
  Code,
  GraduationCap,
  Search,
  User,
} from "lucide-react";
import { useTheme } from "../../../Utils/context/ThemeContext";
import { fetchStudentById, fetchStudents, updateStudent } from "../../../Utils/api/studentsApi";

const valueOrFallback = (value) => (
  value === null || value === undefined || value === "" ? "Not provided" : value
);

const InfoGrid = ({ items, isDark }) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {items.map(([label, value]) => (
      <div key={label} className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className={`mt-1 break-words text-sm font-medium ${isDark ? "text-slate-100" : "text-slate-800"}`}>
          {valueOrFallback(value)}
        </p>
      </div>
    ))}
  </div>
);

const Section = ({ title, icon: Icon, children, isDark }) => (
  <section className={`overflow-hidden rounded-xl border shadow-sm ${isDark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"}`}>
    <header className={`flex items-center gap-2 border-b px-5 py-4 ${isDark ? "border-slate-700" : "border-slate-200"}`}>
      {Icon && <Icon size={19} className="text-blue-500" />}
      <h2 className={`font-semibold ${isDark ? "text-slate-100" : "text-slate-900"}`}>{title}</h2>
    </header>
    <div className="p-5">{children}</div>
  </section>
);

const TrackAndPlacement = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searching, setSearching] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [savingVerification, setSavingVerification] = useState(false);
  const [error, setError] = useState("");
  const [showResults, setShowResults] = useState(false);
  const searchRequest = useRef(0);

  useEffect(() => {
    const query = search.trim();
    const requestId = ++searchRequest.current;
    if (query.length < 2) {
      setResults([]);
      setSearching(false);
      return undefined;
    }

    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const students = await fetchStudents({ search: query });
        if (requestId === searchRequest.current) {
          setResults(students);
          setError("");
        }
      } catch (requestError) {
        if (requestId === searchRequest.current) {
          setError(requestError.response?.data?.detail || requestError.message);
          setResults([]);
        }
      } finally {
        if (requestId === searchRequest.current) setSearching(false);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const selectStudent = async (student) => {
    setLoadingDetails(true);
    setError("");
    setShowResults(false);
    setSearch("");
    try {
      setSelectedStudent(await fetchStudentById(student.id));
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.message);
    } finally {
      setLoadingDetails(false);
    }
  };

  const changeVerification = async () => {
    if (!selectedStudent) return;
    setSavingVerification(true);
    setError("");
    try {
      await updateStudent(selectedStudent.id, { is_verified: !selectedStudent.is_verified });
      setSelectedStudent(await fetchStudentById(selectedStudent.id));
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.message);
    } finally {
      setSavingVerification(false);
    }
  };

  const fullName = selectedStudent
    ? [selectedStudent.first_name, selectedStudent.middle_name, selectedStudent.last_name].filter(Boolean).join(" ")
    : "";
  const semesterResults = selectedStudent?.semester_results || [];
  const cgpaValues = semesterResults.map((item) => Number(item.sgpa)).filter(Number.isFinite);
  const cgpa = cgpaValues.length
    ? (cgpaValues.reduce((total, value) => total + value, 0) / cgpaValues.length).toFixed(2)
    : "N/A";

  const surface = isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900";
  const panel = isDark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white";
  const field = isDark
    ? "border-slate-600 bg-slate-950 text-slate-100"
    : "border-slate-300 bg-white text-slate-900";

  return (
    <main className={`min-h-screen p-4 sm:p-6 ${surface}`}>
      <div className="mx-auto max-w-7xl space-y-6">
        <header>
          <h1 className="text-2xl font-bold sm:text-3xl">Student details</h1>
          <p className="mt-1 text-sm text-slate-500">Search the live student directory to view academic and placement records.</p>
        </header>

        <div className="relative">
          <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setShowResults(true);
            }}
            onFocus={() => setShowResults(true)}
            placeholder="Search by PRN, student name, email or phone"
            className={`w-full rounded-xl border py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 ${field}`}
          />
          {showResults && search.trim().length >= 2 && (
            <div className={`absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border shadow-xl ${panel}`}>
              {searching ? (
                <p className="p-4 text-sm text-slate-500">Searching students...</p>
              ) : results.length ? results.map((student) => (
                <button
                  type="button"
                  key={student.id}
                  onClick={() => selectStudent(student)}
                  className={`flex w-full items-center gap-3 border-b p-4 text-left last:border-0 ${isDark ? "border-slate-700 hover:bg-slate-800" : "border-slate-100 hover:bg-slate-50"}`}
                >
                  <User size={19} className="shrink-0 text-blue-500" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{student.first_name} {student.middle_name} {student.last_name}</span>
                    <span className="block truncate text-xs text-slate-500">{student.prn_number} · {student.department_name} · {student.college_name}</span>
                  </span>
                  <span className="text-xs text-slate-500">Year {student.year}</span>
                </button>
              )) : (
                <p className="p-4 text-sm text-slate-500">No matching students found.</p>
              )}
            </div>
          )}
        </div>

        {error && <p role="alert" className="break-words rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {loadingDetails && <p className="py-8 text-center text-slate-500">Loading student details...</p>}

        {selectedStudent && !loadingDetails && (
          <div className="space-y-5">
            <section className={`flex flex-col justify-between gap-5 rounded-xl border p-5 shadow-sm sm:flex-row sm:items-center ${panel}`}>
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                  <User size={30} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold sm:text-2xl">{fullName}</h2>
                  <p className="mt-1 text-sm text-slate-500">{selectedStudent.department_name} · {selectedStudent.college_name}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-blue-500/10 px-3 py-1 text-blue-500">{selectedStudent.prn_number}</span>
                    <span className="rounded-full bg-violet-500/10 px-3 py-1 text-violet-500">Year {selectedStudent.year}</span>
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-emerald-500">CGPA {cgpa}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={changeVerification}
                disabled={savingVerification}
                className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${selectedStudent.is_verified ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-600 hover:bg-slate-700"}`}
              >
                {savingVerification ? "Saving..." : selectedStudent.is_verified ? "Verified" : "Mark verified"}
              </button>
            </section>

            <Section title="Personal information" icon={User} isDark={isDark}>
              <InfoGrid isDark={isDark} items={[
                ["Student email", selectedStudent.user_email || selectedStudent.student_email],
                ["Personal email", selectedStudent.personal_email],
                ["Student phone", selectedStudent.student_mobile],
                ["Parent phone", selectedStudent.parent_mobile],
                ["Date of birth", selectedStudent.date_of_birth],
                ["Gender", selectedStudent.gender],
                ["LinkedIn", selectedStudent.linkedin],
                ["Aadhar number", selectedStudent.aadhar_no],
                ["PAN number", selectedStudent.pan_no],
                ["Passport number", selectedStudent.passport_no],
                ["Home town", selectedStudent.home_town],
                ["Home district / state", [selectedStudent.home_district, selectedStudent.home_state].filter(Boolean).join(", ")],
                ["Temporary address", selectedStudent.temporary_address],
                ["Permanent address", selectedStudent.permanent_address],
                ["Parent email", selectedStudent.parent_email],
              ]} />
            </Section>

            <Section title="Academic information" icon={GraduationCap} isDark={isDark}>
              <InfoGrid isDark={isDark} items={[
                ["College", selectedStudent.college_name],
                ["Department", selectedStudent.department_name],
                ["Current year", selectedStudent.year],
                ["Roll number", selectedStudent.roll_no],
                ["University registration", selectedStudent.university_reg_no],
                ["Division", selectedStudent.division],
                ["Honours", selectedStudent.honours],
                ["Live backlogs", selectedStudent.live_backlogs],
                ["Dead backlogs", selectedStudent.dead_backlogs],
                ["Years down", selectedStudent.years_down],
                ["Father's profession", selectedStudent.profession_of_father],
                ["Father's designation", selectedStudent.designation_of_father],
                ["Organization", selectedStudent.organization_of_working],
              ]} />
              <h3 className="mb-3 mt-6 font-semibold">Semester SGPA</h3>
              {semesterResults.length ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                  {semesterResults.map((result) => (
                    <div key={result.id} className={`rounded-lg p-3 text-center ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                      <p className="text-xs text-slate-500">{result.semester.replaceAll("_", " ").toUpperCase()}</p>
                      <p className="mt-1 text-lg font-bold text-blue-500">{result.sgpa}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-slate-500">No semester results have been added.</p>}
            </Section>

            <Section title="Past qualifications" icon={Award} isDark={isDark}>
              {selectedStudent.qualifications?.length ? (
                <div className="space-y-4">
                  {selectedStudent.qualifications.map((qualification) => (
                    <div key={qualification.id} className={`rounded-lg p-4 ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                      <h3 className="mb-3 font-semibold">{qualification.qualification_type.toUpperCase()}</h3>
                      <InfoGrid isDark={isDark} items={[
                        ["Board", qualification.board],
                        ["Institution", qualification.institution_name],
                        ["Passing year", qualification.passing_year],
                        ["Percentage", `${qualification.percentage}%`],
                        ["City", qualification.city],
                        ["State", qualification.state],
                      ]} />
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-slate-500">No qualification records have been added.</p>}
            </Section>

            <Section title="Achievements and coding profiles" icon={Code} isDark={isDark}>
              <div className="space-y-5">
                <div>
                  <h3 className="mb-3 font-semibold">Achievements</h3>
                  {selectedStudent.achievements?.length ? (
                    <ul className="space-y-2">
                      {selectedStudent.achievements.map((achievement) => (
                        <li key={achievement.id} className={`rounded-lg p-3 ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                          <span className="mr-2 text-xs font-semibold uppercase text-blue-500">{achievement.achievement_type.replace("_", " ")}</span>
                          {achievement.description}
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-slate-500">No achievements have been added.</p>}
                </div>
                <div>
                  <h3 className="mb-3 font-semibold">Coding platforms</h3>
                  {selectedStudent.coding_platforms?.length ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {selectedStudent.coding_platforms.map((platform) => (
                        <a key={platform.id} href={platform.profile_url} target="_blank" rel="noreferrer" className={`rounded-lg p-3 hover:ring-1 hover:ring-blue-500 ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                          <p className="font-semibold">{platform.platform_name}</p>
                          <p className="mt-1 break-all text-sm text-blue-500">{platform.profile_url}</p>
                          {platform.rating && <p className="mt-1 text-xs text-slate-500">Rating: {platform.rating}</p>}
                        </a>
                      ))}
                    </div>
                  ) : <p className="text-sm text-slate-500">No coding profiles have been added.</p>}
                </div>
              </div>
            </Section>

            <Section title="Certifications and projects" icon={BookOpen} isDark={isDark}>
              <div className="space-y-6">
                <div>
                  <h3 className="mb-3 font-semibold">Certifications</h3>
                  {selectedStudent.certifications?.length ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {selectedStudent.certifications.map((certification) => (
                        <article key={certification.id} className={`rounded-lg p-4 ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                          <p className="font-semibold">{certification.certification_name}</p>
                          <p className="text-sm text-slate-500">{certification.platform} · {certification.duration} weeks</p>
                        </article>
                      ))}
                    </div>
                  ) : <p className="text-sm text-slate-500">No certifications have been added.</p>}
                </div>
                <div>
                  <h3 className="mb-3 font-semibold">Projects</h3>
                  {selectedStudent.projects?.length ? (
                    <div className="space-y-3">
                      {selectedStudent.projects.map((project) => (
                        <article key={project.id} className={`rounded-lg p-4 ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                          <p className="font-semibold">{project.project_title}</p>
                          <p className="my-2 text-sm text-slate-500">{project.description}</p>
                          <p className="text-xs text-blue-500">{project.technologies}</p>
                          {project.project_link && <a className="mt-2 inline-block text-sm text-blue-500" href={project.project_link} target="_blank" rel="noreferrer">View project</a>}
                        </article>
                      ))}
                    </div>
                  ) : <p className="text-sm text-slate-500">No projects have been added.</p>}
                </div>
              </div>
            </Section>

            <Section title="Internships and offers" icon={Briefcase} isDark={isDark}>
              <div className="space-y-6">
                <div>
                  <h3 className="mb-3 font-semibold">Internships</h3>
                  {selectedStudent.internships?.length ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {selectedStudent.internships.map((internship) => (
                        <article key={internship.id} className={`rounded-lg p-4 ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                          <p className="font-semibold">{internship.company_name}</p>
                          <p className="mt-1 text-sm text-slate-500">{internship.company_type} · {internship.start_date} – {internship.end_date}</p>
                          <p className="mt-1 text-sm">Stipend: {internship.stipend}</p>
                        </article>
                      ))}
                    </div>
                  ) : <p className="text-sm text-slate-500">No internships have been added.</p>}
                </div>
                <div>
                  <h3 className="mb-3 font-semibold">Offer letters</h3>
                  {selectedStudent.offer_letters?.length ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {selectedStudent.offer_letters.map((offer) => (
                        <article key={offer.id} className={`rounded-lg p-4 ${isDark ? "bg-slate-800" : "bg-slate-50"}`}>
                          <p className="font-semibold">{offer.company_name}</p>
                          <p className="mt-1 text-sm text-slate-500">{offer.offer_type} · {offer.status} · {offer.package_value} LPA</p>
                          {offer.joining_date && <p className="mt-1 text-sm">Joining: {offer.joining_date}</p>}
                        </article>
                      ))}
                    </div>
                  ) : <p className="text-sm text-slate-500">No offer letters have been added.</p>}
                </div>
              </div>
            </Section>
          </div>
        )}

        {!selectedStudent && !loadingDetails && (
          <section className={`rounded-xl border px-6 py-14 text-center ${panel}`}>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-500/10 text-blue-500"><Building2 size={26} /></div>
            <h2 className="text-lg font-semibold">Find a student</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">Enter at least two characters to search the live directory by PRN, name, email, or phone.</p>
          </section>
        )}
      </div>
    </main>
  );
};

export default TrackAndPlacement;
