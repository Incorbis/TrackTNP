import { useEffect, useState } from "react";
import {
  Building2,
  Key,
  Lock,
  Mail,
  Moon,
  Phone,
  Save,
  Shield,
  Sun,
  User,
} from "lucide-react";
import { accountSettingsApi } from "../../Utils/api/accountSettingsApi";
import { useAuth } from "../../Utils/context/AuthContext";
import { useTheme } from "../../Utils/context/ThemeContext";

const initialProfile = {
  full_name: "",
  email: "",
  phone_number: "",
  department: "",
  role: "",
};

function getErrorMessage(error, fallback) {
  const data = error.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (data && typeof data === "object") {
    const firstError = Object.values(data).flat(Infinity).find(
      (value) => typeof value === "string"
    );
    if (firstError) return firstError;
  }
  return fallback;
}

export default function AccountSettings({ title }) {
  const { theme, toggleTheme } = useTheme();
  const { updateUser } = useAuth();
  const dark = theme === "dark";
  const [profile, setProfile] = useState(initialProfile);
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let active = true;
    accountSettingsApi
      .getProfile()
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((error) => {
        if (active) {
          setProfileError(getErrorMessage(error, "Unable to load account settings."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const inputClass = `w-full rounded-lg border px-4 py-2.5 ${
    dark
      ? "border-slate-600 bg-slate-950 text-slate-100"
      : "border-slate-300 bg-white text-slate-900"
  } focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60`;
  const cardClass = `rounded-xl border ${
    dark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"
  } shadow-sm`;
  const headingClass = dark ? "text-slate-100" : "text-slate-900";
  const mutedClass = dark ? "text-slate-400" : "text-slate-600";

  async function saveProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage("");
    setProfileError("");
    try {
      const updatedProfile = await accountSettingsApi.updateProfile({
        full_name: profile.full_name,
        email: profile.email,
        phone_number: profile.phone_number,
      });
      setProfile(updatedProfile);
      updateUser({ name: updatedProfile.full_name, email: updatedProfile.email });
      setProfileMessage("Profile settings saved.");
    } catch (error) {
      setProfileError(getErrorMessage(error, "Unable to save profile changes."));
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    if (passwords.new_password !== passwords.confirm_password) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      await accountSettingsApi.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPasswords({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
      setPasswordMessage("Password changed successfully.");
    } catch (error) {
      setPasswordError(getErrorMessage(error, "Unable to change password."));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <main className={`min-h-screen p-6 ${dark ? "bg-slate-950" : "bg-slate-50"}`}>
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className={`text-3xl font-bold ${headingClass}`}>{title}</h1>
            <p className={`mt-2 ${mutedClass}`}>
              Manage your account information and security.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 ${cardClass} ${headingClass}`}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
            {dark ? "Light theme" : "Dark theme"}
          </button>
        </header>

        {profileError && (
          <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">
            {profileError}
          </p>
        )}

        <form className={cardClass} onSubmit={saveProfile}>
          <div className={`border-b p-6 ${dark ? "border-slate-700" : "border-slate-200"}`}>
            <div className="flex items-center gap-3">
              <User className="text-blue-500" />
              <div>
                <h2 className={`text-xl font-semibold ${headingClass}`}>Profile information</h2>
                <p className={mutedClass}>Your saved details are used across TrackTNP.</p>
              </div>
            </div>
          </div>
          <div className="grid gap-5 p-6 md:grid-cols-2">
            <label className={`space-y-2 text-sm ${mutedClass}`}>
              Full name
              <span className="relative block">
                <User className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  className={`${inputClass} pl-10`}
                  value={profile.full_name}
                  onChange={(event) =>
                    setProfile({ ...profile, full_name: event.target.value })
                  }
                  required
                  disabled={loading || savingProfile}
                />
              </span>
            </label>
            <label className={`space-y-2 text-sm ${mutedClass}`}>
              Email address
              <span className="relative block">
                <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  type="email"
                  className={`${inputClass} pl-10`}
                  value={profile.email}
                  onChange={(event) =>
                    setProfile({ ...profile, email: event.target.value })
                  }
                  required
                  disabled={loading || savingProfile}
                />
              </span>
            </label>
            <label className={`space-y-2 text-sm ${mutedClass}`}>
              Phone number
              <span className="relative block">
                <Phone className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  type="tel"
                  className={`${inputClass} pl-10`}
                  value={profile.phone_number}
                  onChange={(event) =>
                    setProfile({ ...profile, phone_number: event.target.value })
                  }
                  disabled={loading || savingProfile}
                />
              </span>
            </label>
            <label className={`space-y-2 text-sm ${mutedClass}`}>
              Department / assignment
              <span className="relative block">
                <Building2 className="absolute left-3 top-3 text-slate-400" size={18} />
                <input
                  className={`${inputClass} pl-10`}
                  value={profile.department}
                  readOnly
                  disabled={loading}
                />
              </span>
            </label>
            <label className={`space-y-2 text-sm ${mutedClass} md:col-span-2`}>
              Account role
              <input
                className={inputClass}
                value={profile.role}
                readOnly
                disabled={loading}
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
              {profileMessage && (
                <p role="status" className="text-sm text-emerald-600">{profileMessage}</p>
              )}
              {profileError && (
                <p role="alert" className="text-sm text-red-600">{profileError}</p>
              )}
              <button
                className="ml-auto inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                disabled={loading || savingProfile}
                type="submit"
              >
                <Save size={17} />
                {savingProfile ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </form>

        <form className={cardClass} onSubmit={changePassword}>
          <div className={`border-b p-6 ${dark ? "border-slate-700" : "border-slate-200"}`}>
            <div className="flex items-center gap-3">
              <Shield className="text-blue-500" />
              <div>
                <h2 className={`text-xl font-semibold ${headingClass}`}>Security</h2>
                <p className={mutedClass}>Confirm your current password before changing it.</p>
              </div>
            </div>
          </div>
          <div className="space-y-5 p-6">
            {[
              ["current_password", "Current password"],
              ["new_password", "New password"],
              ["confirm_password", "Confirm new password"],
            ].map(([field, label]) => (
              <label key={field} className={`block space-y-2 text-sm ${mutedClass}`}>
                {label}
                <span className="relative block">
                  {field === "current_password" ? (
                    <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                  ) : (
                    <Key className="absolute left-3 top-3 text-slate-400" size={18} />
                  )}
                  <input
                    type="password"
                    className={`${inputClass} pl-10`}
                    autoComplete={
                      field === "current_password" ? "current-password" : "new-password"
                    }
                    value={passwords[field]}
                    onChange={(event) =>
                      setPasswords({ ...passwords, [field]: event.target.value })
                    }
                    required
                    disabled={savingPassword}
                  />
                </span>
              </label>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                {passwordMessage && (
                  <p role="status" className="text-sm text-emerald-600">{passwordMessage}</p>
                )}
                {passwordError && (
                  <p role="alert" className="text-sm text-red-600">{passwordError}</p>
                )}
              </div>
              <button
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                disabled={savingPassword}
                type="submit"
              >
                <Lock size={17} />
                {savingPassword ? "Changing..." : "Change password"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
