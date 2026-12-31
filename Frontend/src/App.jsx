import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import SiteApp from "./site/SiteApp";

const DashboardRoutes = lazy(() => import("./routes/DashboardRoutes"));

const DASHBOARD_ROOTS = new Set([
  "firstlogin",
  "studentdashboard",
  "volunteerdashboard",
  "departmentcoordinatordashboard",
  "collegecoordinatordashboard",
  "admindashboard",
]);

/** Splits the app in two: the public site, and everything behind sign-in. */
export default function App() {
  const { pathname } = useLocation();
  const root = pathname.split("/")[1].toLowerCase();

  if (DASHBOARD_ROOTS.has(root)) {
    return (
      <Suspense fallback={<p role="status" style={{ padding: "2rem" }}>Loading your dashboard</p>}>
        <DashboardRoutes />
      </Suspense>
    );
  }
  return <SiteApp />;
}
