import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Eye, EyeOff, Moon, Sun } from "lucide-react";
import { apiClient } from "../../Utils/api/client";
import { useAuth } from "../../Utils/context/AuthContext";

function ThemeToggleButton({ theme, toggleTheme }) {
  return (
    <button
      onClick={toggleTheme}
      className="flex items-center justify-center w-10 h-10 rounded-lg bg-white dark:bg-gray-800 shadow hover:bg-gray-100 dark:hover:bg-gray-700 transition text-gray-800 dark:text-white"
    >
      {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  );
}

export default function AuthApp() {
  const [theme, setTheme] = useState("light");
  const [showPassword, setShowPassword] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState("");
  const navigateTo = useNavigate();
  const { login } = useAuth();
  const LightLogo = "/src/assets/LightLogo.png";

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    setTheme(savedTheme);
    const root = window.document.documentElement;
    if (savedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    const root = window.document.documentElement;
    if (newTheme === "dark") {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setIsSubmitting(true);

    try {
      const { data } = await apiClient.post("/auth/login/", { email, password });

      // Persist tokens + user via AuthContext (respects "remember me")
      login(data, isChecked);

      // Students who haven't completed their profile go to first-time login
      if (data.user.role === "student" && !data.user.is_verified) {
        navigateTo("/firstlogin");
        return;
      }

      const dashboardByRole = {
        student: "/studentdashboard",
        volunteer: "/volunteerdashboard",
        department_coordinator: "/departmentcoordinatordashboard",
        college_coordinator: "/collegecoordinatordashboard",
        admin: "/admindashboard",
      };
      navigateTo(dashboardByRole[data.user.role] || "/");
    } catch (error) {
      setAuthError(error.response?.data?.detail || error.message || "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderSignInForm = () => (
    <div className="flex flex-col flex-1">
      <div className="w-full max-w-md pt-10 mx-auto">
        <a href="/">
          <button
            className="inline-flex items-center text-sm transition-colors"
            style={{ color: "var(--text-secondary)" }}
          >
            <ChevronLeft className="w-5 h-5" />
            Back
          </button>
        </a>
      </div>
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1
              className="mb-2 font-semibold text-3xl sm:text-4xl"
              style={{ color: "var(--text-primary)" }}
            >
              Sign In
            </h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Enter your email and password to sign in!
            </p>
          </div>
          <div>
            <form onSubmit={handleSubmit}>
              <div className="space-y-6">
                <div>
                  <label
                    className="block mb-2 text-sm font-medium"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Email <span style={{ color: "var(--error)" }}>*</span>
                  </label>
                  <input
                    className="w-full px-4 py-3 text-sm border rounded-lg focus:outline-none focus:ring-2 transition"
                    style={{
                      backgroundColor: "var(--bg)",
                      borderColor: "var(--surface)",
                      color: "var(--text-primary)",
                    }}
                    placeholder="info@gmail.com"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
                <div>
                  <label
                    className="block mb-2 text-sm font-medium"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Password <span style={{ color: "var(--error)" }}>*</span>
                  </label>
                  <div className="relative">
                    <input
                      className="w-full px-4 py-3 text-sm border rounded-lg focus:outline-none focus:ring-2 transition"
                      style={{
                        backgroundColor: "var(--bg)",
                        borderColor: "var(--surface)",
                        color: "var(--text-primary)",
                      }}
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                    >
                      {showPassword ? (
                        <Eye
                          className="w-5 h-5"
                          style={{ color: "var(--text-secondary)" }}
                        />
                      ) : (
                        <EyeOff
                          className="w-5 h-5"
                          style={{ color: "var(--text-secondary)" }}
                        />
                      )}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => setIsChecked(e.target.checked)}
                      className="w-4 h-4 rounded cursor-pointer"
                      style={{ accentColor: "var(--brand)" }}
                    />
                    <span
                      className="block text-sm font-normal"
                      style={{ color: "var(--text-primary)" }}
                    >
                      Keep me logged in
                    </span>
                  </div>
                  <button
                    type="button"
                    className="text-sm"
                    style={{ color: "var(--brand)" }}
                  >
                    Forgot password?
                  </button>
                </div>
                {authError && (
                  <p className="text-sm" style={{ color: "var(--error)" }} role="alert">
                    {authError}
                  </p>
                )}
                <div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center justify-center w-full px-5 py-3.5 text-base font-medium text-white transition rounded-lg shadow-lg"
                    style={{
                      backgroundColor: "var(--brand)",
                      opacity: isSubmitting ? 0.7 : 1,
                    }}
                  >
                    {isSubmitting ? "Signing in..." : "Sign in"}
                  </button>
                </div>
              </div>
            </form>
            <p className="mt-2 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
              Accounts are provided by your university administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
  return (
    <div
      className="relative p-6 sm:p-0"
      style={{ backgroundColor: "var(--bg)" }}
    >
      <style>{`
        @layer base {
          :root {
            --bg: #ffffff;
            --text-primary: #101828;
            --text-secondary: #667085;
            --surface: #f2f4f7;
            --brand: #465fff;
            --brand-hover: #3641f5;
            --info: #0ba5ec;
            --success: #32d583;
            --error: #f04438;
          }

          .dark {
            --bg: #0c111d;
            --text-primary: #f9fafb;
            --text-secondary: #98a2b3;
            --surface: #1d2939;
            --brand: #7592ff;
            --brand-hover: #465fff;
            --info: #36bffa;
            --success: #6ce9a6;
            --error: #f97066;
          }
        }
        
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <div
        className="relative flex flex-col justify-center w-full h-screen lg:flex-row sm:p-0"
        style={{ backgroundColor: "var(--bg)" }}
      >
        {renderSignInForm()}
        <div className="items-center hidden w-full h-full lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-800 dark:from-blue-900 dark:to-gray-900 lg:grid">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 pointer-events-none opacity-20">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.1) 1px, transparent 1px)`,
                  backgroundSize: "40px 40px",
                }}
              />
            </div>
            <div className="flex flex-col items-center max-w-xs">
              <div className="mb-6">
                <div className="flex items-center justify-center w-20 h-20 bg-white rounded-2xl shadow-lg">
                  <img src={LightLogo} alt="Logo" className="w-14 h-14 " />
                </div>
              </div>
              <h2 className="mb-3 text-2xl font-bold text-white">
                Welcome Back
              </h2>
              <p className="text-center text-blue-100">
                Secure authentication for your application
              </p>
            </div>
          </div>
        </div>
        <div className="fixed z-50 hidden bottom-6 right-6 sm:block">
          <ThemeToggleButton theme={theme} toggleTheme={toggleTheme} />
        </div>
      </div>
    </div>
  );
}
