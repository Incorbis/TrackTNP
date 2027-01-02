import { useCallback, useEffect, useRef, useState } from "react";
import readXlsxFile from "read-excel-file/browser";
import {
  Building2,
  Download,
  Edit2,
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "../../../Utils/context/ThemeContext";
import { fetchColleges, fetchDepartments } from "../../../Utils/api/staffApi";
import {
  createStudent,
  deleteStudent,
  fetchStudents,
  fetchStudentStats,
  importStudents,
  updateStudent,
} from "../../../Utils/api/studentsApi";

const EMPTY_FORM = {
  prn_number: "",
  first_name: "",
  last_name: "",
  email: "",
  password: "",
  student_mobile: "",
  college: "",
  department: "",
  year: String(new Date().getFullYear() + 1),
  gender: "other",
  status: "active",
};

const BATCH_YEARS = Array.from(
  { length: 7 },
  (_, index) => String(new Date().getFullYear() - 2 + index)
);

const normalizeImportRow = (row) => {
  const aliases = {
    prn: "prn_number",
    prnnumber: "prn_number",
    student_prn: "prn_number",
    student_email: "email",
    phone: "student_mobile",
    phone_number: "student_mobile",
    mobile: "student_mobile",
    college_name: "college",
    college_id: "college",
    department_name: "department",
    department_id: "department",
    student_year: "year",
  };
  return Object.fromEntries(
    Object.entries(row).map(([header, value]) => {
      const key = header
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "");
      return [aliases[key] || key, typeof value === "string" ? value.trim() : value];
    })
  );
};

const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
};

const errorText = (error) => {
  const data = error.response?.data;
  return typeof data === "string" ? data : JSON.stringify(data || error.message);
};

const StudentDetailsManager = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState({
    total_colleges: 0,
    total_students: 0,
    active_students: 0,
    inactive_students: 0,
  });
  const [colleges, setColleges] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [formDepartments, setFormDepartments] = useState([]);
  const [filters, setFilters] = useState({ college: "", department: "", year: "", search: "" });
  const [selectionStep, setSelectionStep] = useState(null);
  const [listOpen, setListOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [importReport, setImportReport] = useState(null);
  const fileInput = useRef(null);
  const requestNumber = useRef(0);

  const loadStudents = useCallback(async () => {
    const requestId = ++requestNumber.current;
    setLoading(true);
    setError("");
    const canLoadStudents = listOpen && filters.college && filters.department;
    const params = canLoadStudents
      ? Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ""))
      : {};
    try {
      const [studentRows, studentStats] = await Promise.all([
        canLoadStudents ? fetchStudents(params) : Promise.resolve([]),
        fetchStudentStats(),
      ]);
      if (requestId === requestNumber.current) {
        setStudents(studentRows);
        setStats(studentStats);
      }
    } catch (requestError) {
      if (requestId === requestNumber.current) setError(errorText(requestError));
    } finally {
      if (requestId === requestNumber.current) setLoading(false);
    }
  }, [filters, listOpen]);

  useEffect(() => {
    const timer = window.setTimeout(loadStudents, 250);
    return () => window.clearTimeout(timer);
  }, [loadStudents]);

  useEffect(() => {
    fetchColleges().then(setColleges).catch((requestError) => setError(errorText(requestError)));
  }, []);

  useEffect(() => {
    if (!filters.college) {
      setDepartments([]);
      setFilters((current) => ({ ...current, department: "" }));
      return;
    }
    fetchDepartments(filters.college)
      .then(setDepartments)
      .catch((requestError) => setError(errorText(requestError)));
  }, [filters.college]);

  useEffect(() => {
    if (!form.college) {
      setFormDepartments([]);
      return;
    }
    fetchDepartments(form.college)
      .then(setFormDepartments)
      .catch((requestError) => setError(errorText(requestError)));
  }, [form.college]);

  const openAdd = () => {
    setEditingStudent(null);
    setForm({
      ...EMPTY_FORM,
      college: filters.college || "",
      department: "",
    });
    setError("");
    setModalOpen(true);
  };

  const openStudentPicker = () => {
    setFilters({ college: "", department: "", year: "", search: "" });
    setListOpen(false);
    setSelectionStep("college");
  };

  const selectCollege = (college) => {
    setFilters({ college: String(college.id), department: "", year: "", search: "" });
    setSelectionStep("department");
  };

  const selectDepartment = (department) => {
    setFilters((current) => ({ ...current, department: String(department.id) }));
    setSelectionStep(null);
    setListOpen(true);
  };

  const selectedCollege = colleges.find((college) => String(college.id) === filters.college);
  const selectedDepartment = departments.find((department) => String(department.id) === filters.department);

  const openEdit = (student) => {
    setEditingStudent(student);
    setForm({
      ...EMPTY_FORM,
      prn_number: student.prn_number,
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.user_email,
      password: "",
      student_mobile: student.student_mobile,
      college: String(student.college),
      department: String(student.department),
      year: student.year,
      gender: student.gender || "other",
      status: student.status,
    });
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError("");
    if (!editingStudent && !form.password) {
      setError("Password is required when creating a student account.");
      return;
    }
    if (form.password && form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setSaving(true);
    try {
      const { password, ...rest } = form;
      const payload = password ? { ...rest, password } : rest;
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
      } else {
        await createStudent(payload);
      }
      setModalOpen(false);
      setEditingStudent(null);
      await loadStudents();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Delete ${student.first_name} ${student.last_name}?`)) return;
    setError("");
    try {
      await deleteStudent(student.id);
      await loadStudents();
    } catch (requestError) {
      setError(errorText(requestError));
    }
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImporting(true);
    setImportReport(null);
    setError("");
    try {
      const isCsv = file.name.toLowerCase().endsWith(".csv");
      const matrix = isCsv ? parseCsv(await file.text()) : await readXlsxFile(file);
      const headers = matrix[0]?.map((header) => String(header ?? "").trim()) || [];
      const sourceRows = matrix.slice(1).map((cells) =>
        Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""]))
      );
      const rows = sourceRows
        .map(normalizeImportRow)
        .filter((row) => Object.values(row).some((value) => String(value).trim()));
      if (!rows.length) throw new Error("The first worksheet has no student rows.");
      const report = await importStudents(rows);
      setImportReport(report);
      await loadStudents();
    } catch (requestError) {
      setError(errorText(requestError));
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const rows = [
      ["PRN Number", "Name", "Email", "Phone", "College Code", "Department Code", "Batch Year", "Status"],
      ["PRN2026001", "Alex Student", "alex@example.edu", "9876543210", "COL1", "CS", String(new Date().getFullYear() + 1), "active"],
    ];
    const content = rows.map((row) =>
      row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")
    ).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "student_import_template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const statCards = [
    { label: "Colleges", value: stats.total_colleges, icon: <Building2 className="text-blue-500" size={28} /> },
    { label: "Students", value: stats.total_students, icon: <Users className="text-violet-500" size={28} /> },
    { label: "Active", value: stats.active_students, icon: <UserCheck className="text-emerald-500" size={28} /> },
    { label: "Inactive", value: stats.inactive_students, icon: <UserX className="text-rose-500" size={28} /> },
  ];

  const card = isDark
    ? "border-slate-700 bg-slate-900 text-slate-100"
    : "border-slate-200 bg-white text-slate-900";
  const input = isDark
    ? "border-slate-700 bg-slate-950 text-slate-100"
    : "border-slate-300 bg-white text-slate-900";

  return (
    <div className={`min-h-screen p-4 sm:p-6 ${isDark ? "bg-slate-950" : "bg-slate-50"}`}>
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className={`text-3xl font-bold ${isDark ? "text-white" : "text-slate-900"}`}>Students</h1>
            <p className="mt-1 text-sm text-slate-500">Manage student records, imports, and enrollment stats.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx,.csv"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={importing}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Upload size={17} /> {importing ? "Importing..." : "Import students"}
            </button>
            <button
              type="button"
              onClick={downloadTemplate}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-medium ${card}`}
            >
              <Download size={17} /> Template
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
            >
              <Plus size={17} /> Add student
            </button>
          </div>
        </header>

        {error && (
          <div role="alert" className="break-words rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {importReport && (
          <section className={`rounded-xl border p-4 ${card}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">Import complete</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {importReport.created} student{importReport.created === 1 ? "" : "s"} imported.
                  {importReport.errors.length > 0 && ` ${importReport.errors.length} row(s) need correction.`}
                </p>
              </div>
              <button type="button" aria-label="Dismiss import report" onClick={() => setImportReport(null)}>
                <X size={18} />
              </button>
            </div>
            {importReport.errors.length > 0 && (
              <ul className="mt-3 max-h-40 list-disc space-y-1 overflow-y-auto pl-5 text-sm text-red-600">
                {importReport.errors.map((item) => (
                  <li key={item.row}>Row {item.row}: {JSON.stringify(item.errors)}</li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map(({ label, value, icon }) => (
            <div key={label} className={`flex items-center justify-between rounded-xl border p-5 shadow-sm ${card}`}>
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-1 text-3xl font-bold">{value}</p>
              </div>
              {icon}
            </div>
          ))}
        </section>

        {!selectionStep && !listOpen && (
          <section className={`flex flex-col items-start justify-between gap-5 rounded-xl border p-6 sm:flex-row sm:items-center ${card}`}>
            <div>
              <h2 className="text-xl font-semibold">Student directory</h2>
              <p className="mt-1 text-sm text-slate-500">Choose a college and department to load its students.</p>
            </div>
            <button type="button" onClick={openStudentPicker} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
              View students
            </button>
          </section>
        )}

        {selectionStep === "college" && (
          <section className={`rounded-xl border p-6 ${card}`}>
            <h2 className="mb-1 text-xl font-semibold">Select a college</h2>
            <p className="mb-5 text-sm text-slate-500">Choose the college whose student list you want to view.</p>
            {colleges.length ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {colleges.map((college) => (
                  <button
                    type="button"
                    key={college.id}
                    onClick={() => selectCollege(college)}
                    className={`rounded-xl border p-4 text-left transition hover:border-blue-500 ${isDark ? "border-slate-700 hover:bg-slate-800" : "border-slate-200 hover:bg-blue-50"}`}
                  >
                    <span className="block font-semibold">{college.name}</span>
                    <span className="mt-1 block text-sm text-slate-500">Code: {college.code}</span>
                  </button>
                ))}
              </div>
            ) : <p className="text-sm text-slate-500">No colleges are available for this admin account.</p>}
            <button type="button" onClick={() => setSelectionStep(null)} className="mt-5 text-sm font-medium text-blue-500">Back to overview</button>
          </section>
        )}

        {selectionStep === "department" && (
          <section className={`rounded-xl border p-6 ${card}`}>
            <p className="mb-1 text-sm text-slate-500">College: {selectedCollege?.name}</p>
            <h2 className="mb-1 text-xl font-semibold">Select a department</h2>
            <p className="mb-5 text-sm text-slate-500">Only the selected department&apos;s student records will be fetched.</p>
            {departments.length ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {departments.map((department) => (
                  <button
                    type="button"
                    key={department.id}
                    onClick={() => selectDepartment(department)}
                    className={`rounded-xl border p-4 text-left transition hover:border-blue-500 ${isDark ? "border-slate-700 hover:bg-slate-800" : "border-slate-200 hover:bg-blue-50"}`}
                  >
                    <span className="block font-semibold">{department.name}</span>
                    <span className="mt-1 block text-sm text-slate-500">Code: {department.code}</span>
                  </button>
                ))}
              </div>
            ) : <p className="text-sm text-slate-500">Loading departments or none are configured for this college.</p>}
            <button type="button" onClick={() => setSelectionStep("college")} className="mt-5 text-sm font-medium text-blue-500">Back to colleges</button>
          </section>
        )}

        {listOpen && (
          <section className={`overflow-hidden rounded-xl border shadow-sm ${card}`}>
            <div className="flex flex-col justify-between gap-3 border-b border-inherit p-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold">Students</h2>
                <p className="text-sm text-slate-500">{selectedCollege?.name} · {selectedDepartment?.name}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStudents([]);
                  setListOpen(false);
                  setSelectionStep("department");
                }}
                className="text-sm font-medium text-blue-500"
              >
                Change department
              </button>
            </div>
            <div className="grid gap-3 border-b border-inherit p-4 sm:grid-cols-2">
              <label className="relative">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={filters.search}
                  onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
                  placeholder="Search PRN, name, email or phone"
                  className={`w-full rounded-lg border py-2 pl-9 pr-3 outline-none focus:ring-2 focus:ring-blue-500 ${input}`}
                />
              </label>
              <select
                value={filters.year}
                onChange={(event) => setFilters((current) => ({ ...current, year: event.target.value }))}
                className={`rounded-lg border px-3 py-2 ${input}`}
              >
                <option value="">All years</option>
                {BATCH_YEARS.map((year) => <option key={year} value={year}>Batch {year}</option>)}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className={isDark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"}>
                  <tr>
                    {["PRN", "Student", "College / Department", "Year", "Status", "Actions"].map((heading) => (
                      <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/20">
                  {loading ? (
                    <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500">Loading students...</td></tr>
                  ) : students.length === 0 ? (
                    <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500">No students found for this selection.</td></tr>
                  ) : students.map((student) => (
                    <tr key={student.id} className={isDark ? "hover:bg-slate-800/60" : "hover:bg-slate-50"}>
                      <td className="px-4 py-3 font-medium">{student.prn_number}</td>
                      <td className="px-4 py-3">
                        <p>{student.first_name} {student.middle_name} {student.last_name}</p>
                        <p className="text-xs text-slate-500">{student.user_email || student.student_email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p>{student.college_name}</p>
                        <p className="text-xs text-slate-500">{student.department_name}</p>
                      </td>
                      <td className="px-4 py-3">Year {student.year}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${student.status === "active" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                          {student.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button type="button" title="View" onClick={() => setViewingStudent(student)} className="rounded p-1.5 text-blue-500 hover:bg-blue-500/10"><Eye size={17} /></button>
                          <button type="button" title="Edit" onClick={() => openEdit(student)} className="rounded p-1.5 text-amber-500 hover:bg-amber-500/10"><Edit2 size={17} /></button>
                          <button type="button" title="Delete" onClick={() => handleDelete(student)} className="rounded p-1.5 text-red-500 hover:bg-red-500/10"><Trash2 size={17} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form onSubmit={handleSave} className={`max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl ${card}`}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">{editingStudent ? "Edit student" : "Add student"}</h2>
              <button type="button" aria-label="Close" onClick={() => setModalOpen(false)}><X size={20} /></button>
            </div>
            {error && <p role="alert" className="mb-4 break-words text-sm text-red-500">{error}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["prn_number", "PRN number", "text"],
                ["first_name", "First name", "text"],
                ["last_name", "Last name", "text"],
                ["email", "Email address", "email"],
                ["student_mobile", "Phone number", "tel"],
              ].map(([field, label, type]) => (
                <label key={field} className="space-y-1 text-sm">
                  <span>{label} *</span>
                  <input
                    required
                    type={type}
                    value={form[field]}
                    onChange={(event) => setForm({ ...form, [field]: event.target.value })}
                    className={`w-full rounded-lg border px-3 py-2 ${input}`}
                  />
                </label>
              ))}
              <label className="space-y-1 text-sm">
                <span>College *</span>
                <select required value={form.college} onChange={(event) => setForm({ ...form, college: event.target.value, department: "" })} className={`w-full rounded-lg border px-3 py-2 ${input}`}>
                  <option value="">Select college</option>
                  {colleges.map((college) => <option key={college.id} value={college.id}>{college.name}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span>Department *</span>
                <select required value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} className={`w-full rounded-lg border px-3 py-2 ${input}`}>
                  <option value="">Select department</option>
                  {formDepartments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span>Year *</span>
                <select required value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} className={`w-full rounded-lg border px-3 py-2 ${input}`}>
                  {BATCH_YEARS.map((year) => <option key={year} value={year}>Batch {year}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span>Status</span>
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className={`w-full rounded-lg border px-3 py-2 ${input}`}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <label className="space-y-1 text-sm">
                <span>Gender</span>
                <select value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })} className={`w-full rounded-lg border px-3 py-2 ${input}`}>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other / prefer not to say</option>
                </select>
              </label>
              <label className="space-y-1 text-sm sm:col-span-2">
                <span>
                  {editingStudent
                    ? "New password (leave blank to keep current)"
                    : "Password *"}
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required={!editingStudent}
                  minLength={8}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder={
                    editingStudent
                      ? "Leave blank to keep current password"
                      : "At least 8 characters"
                  }
                  className={`w-full rounded-lg border px-3 py-2 ${input}`}
                />
                <span className="block text-xs text-slate-500">
                  The student uses this password to sign in.
                </span>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className={`rounded-lg border px-4 py-2 ${card}`}>Cancel</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60">
                {saving ? "Saving..." : editingStudent ? "Save changes" : "Add student"}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setViewingStudent(null)}>
          <section className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${card}`} onClick={(event) => event.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Student details</h2>
              <button type="button" aria-label="Close" onClick={() => setViewingStudent(null)}><X size={20} /></button>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <p><span className="text-slate-500">Name</span><br />{viewingStudent.first_name} {viewingStudent.last_name}</p>
              <p><span className="text-slate-500">PRN</span><br />{viewingStudent.prn_number}</p>
              <p><span className="text-slate-500">Email</span><br />{viewingStudent.user_email}</p>
              <p><span className="text-slate-500">Phone</span><br />{viewingStudent.student_mobile}</p>
              <p><span className="text-slate-500">College</span><br />{viewingStudent.college_name}</p>
              <p><span className="text-slate-500">Department</span><br />{viewingStudent.department_name}</p>
              <p><span className="text-slate-500">Year</span><br />{viewingStudent.year}</p>
              <p><span className="text-slate-500">Status</span><br />{viewingStudent.status}</p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default StudentDetailsManager;
