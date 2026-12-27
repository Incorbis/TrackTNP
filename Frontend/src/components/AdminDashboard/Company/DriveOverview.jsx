import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Building2, CheckCircle2, Users } from "lucide-react";
import { useTheme } from "../../../Utils/context/ThemeContext";
import { companyApi, fetchCompanies } from "../../../Utils/api/companyAPI";

const DriveOverview = () => {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const card = dark ? "bg-slate-900 border-slate-700" : "bg-white border-slate-200";
  const text = dark ? "text-slate-100" : "text-slate-900";
  const muted = dark ? "text-slate-400" : "text-slate-600";
  const [drives, setDrives] = useState([]);
  const [selected, setSelected] = useState(null);
  const [applications, setApplications] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadCompletedDrives = async () => {
      try {
        const companies = await fetchCompanies();
        setDrives((Array.isArray(companies) ? companies : []).filter((company) => company.drive_completed === true));
      } catch (loadError) {
        setError(loadError?.response?.data?.detail || "Could not load completed drives.");
      } finally {
        setLoading(false);
      }
    };
    loadCompletedDrives();
  }, []);

  const openDrive = async (drive) => {
    setSelected(drive);
    setDetailLoading(true);
    setError("");
    try {
      const [driveApplications, driveRounds] = await Promise.all([
        companyApi.fetchDriveApplications({ company: drive.id }),
        companyApi.fetchDriveRounds(drive.id),
      ]);
      setApplications(Array.isArray(driveApplications) ? driveApplications : []);
      setRounds(Array.isArray(driveRounds) ? driveRounds : []);
    } catch (loadError) {
      setError(loadError?.response?.data?.detail || "Could not load drive analysis.");
      setApplications([]);
      setRounds([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const present = applications.filter((application) => application.attendance_status === "present");
  const selectedStudents = applications.filter((application) => ["placement", "internship"].includes(application.outcome));
  const roundStats = useMemo(() => rounds.map((round) => {
    const appeared = present.filter((application) => (application.rounds || []).filter((item) => item.sequence < round.sequence).every((item) => item.result === "passed")).length;
    const cleared = applications.filter((application) => application.rounds?.some((item) => item.id === round.id && item.result === "passed")).length;
    return { ...round, appeared, cleared };
  }), [applications, present, rounds]);

  if (!selected) {
    return (
      <div className={`min-h-screen p-6 ${dark ? "bg-slate-950" : "bg-slate-50"}`}>
        <h1 className={`text-3xl font-bold ${text}`}>Drive Overview</h1>
        <p className={`mt-1 mb-6 ${muted}`}>Completed company drive analysis</p>
        {error && <p className="mb-4 text-red-500">{error}</p>}
        {loading ? <p className={muted}>Loading completed drives...</p> : drives.length === 0 ? <p className={muted}>No completed drives yet.</p> : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {drives.map((drive) => (
              <button key={drive.id} onClick={() => openDrive(drive)} className={`text-left rounded-xl border p-5 shadow-sm hover:shadow-lg transition ${card}`}>
                <div className="flex items-start justify-between gap-3"><div><h2 className={`text-lg font-bold ${text}`}>{drive.company_name}</h2><p className={`text-sm ${muted}`}>{drive.job_profile || "Company drive"}</p></div><CheckCircle2 className="text-emerald-500" /></div>
                <div className={`mt-5 space-y-2 text-sm ${muted}`}><p>Date: {drive.date || "—"}</p><p>Registered: {drive.total_registered ?? 0}</p><p>Rounds: {drive.total_rounds ?? 0}</p></div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const stats = [["Registered", applications.length, Users], ["Present", present.length, CheckCircle2], ["Absent", Math.max(0, applications.length - present.length), Users], ["Selected", selectedStudents.length, CheckCircle2]];
  return (
    <div className={`min-h-screen p-6 ${dark ? "bg-slate-950" : "bg-slate-50"}`}>
      <button onClick={() => setSelected(null)} className={`mb-5 flex items-center gap-2 ${muted}`}><ArrowLeft size={18} /> Back to completed drives</button>
      <div className="flex items-center gap-3 mb-1"><Building2 className={dark ? "text-blue-400" : "text-blue-600"} /><h1 className={`text-3xl font-bold ${text}`}>{selected.company_name}</h1></div>
      <p className={`mb-6 ${muted}`}>Completed drive analysis and student results</p>
      {error && <p className="mb-4 text-red-500">{error}</p>}
      {detailLoading ? <p className={muted}>Loading drive analysis...</p> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{stats.map(([label, value, Icon]) => <div key={label} className={`rounded-xl border p-5 ${card}`}><Icon className="text-blue-500 mb-2" size={20} /><p className={`text-sm ${muted}`}>{label}</p><p className={`text-3xl font-bold ${text}`}>{value}</p></div>)}</div>
          <section className={`rounded-xl border p-5 ${card}`}><h2 className={`text-xl font-semibold mb-4 ${text}`}>Round Analysis</h2><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className={muted}><th className="text-left p-2">Round</th><th className="text-left p-2">Appeared</th><th className="text-left p-2">Cleared</th></tr></thead><tbody>{roundStats.map((round) => <tr key={round.id} className={`border-t ${dark ? "border-slate-700" : "border-slate-200"}`}><td className={`p-2 ${text}`}>{round.name}</td><td className={`p-2 ${text}`}>{round.appeared}</td><td className={`p-2 ${text}`}>{round.cleared}</td></tr>)}</tbody></table></div></section>
          <section className={`rounded-xl border p-5 ${card}`}><h2 className={`text-xl font-semibold mb-4 ${text}`}>Selected Students</h2>{selectedStudents.length === 0 ? <p className={muted}>No offers have been recorded.</p> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className={muted}><th className="text-left p-2">Student</th><th className="text-left p-2">PRN</th><th className="text-left p-2">College</th><th className="text-left p-2">Department</th><th className="text-left p-2">Outcome</th></tr></thead><tbody>{selectedStudents.map((student) => <tr key={student.id} className={`border-t ${dark ? "border-slate-700" : "border-slate-200"}`}><td className={`p-2 ${text}`}>{student.student_name}</td><td className={`p-2 ${text}`}>{student.prn_number}</td><td className={`p-2 ${text}`}>{student.college_name}</td><td className={`p-2 ${text}`}>{student.department_name}</td><td className="p-2 text-emerald-500">{student.outcome}</td></tr>)}</tbody></table></div>}</section>
        </div>
      )}
    </div>
  );
};

export default DriveOverview;
