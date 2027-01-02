import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import SiteLayout from "./layout/SiteLayout";

const Home = lazy(() => import("./pages/Home"));
const Platform = lazy(() => import("./pages/Platform"));
const Students = lazy(() => import("./pages/Students"));
const Institutions = lazy(() => import("./pages/Institutions"));
const About = lazy(() => import("./pages/About"));
const Resources = lazy(() => import("./pages/Resources"));
const Guide = lazy(() => import("./pages/Guide"));
const Contact = lazy(() => import("./pages/Contact"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const NotFound = lazy(() => import("./pages/NotFound"));

/** Addresses from the previous site, kept alive for bookmarks and shared links. */
const MOVED = {
  "/services": "/platform",
  "/aboutus": "/about",
  "/contactus": "/contact",
  "/pricing": "/contact",
  "/docs": "/resources#guides",
  "/faq": "/resources#faq",
  "/privacypolicy": "/privacy",
};

export default function SiteApp() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="platform" element={<Platform />} />
        <Route path="students" element={<Students />} />
        <Route path="institutions" element={<Institutions />} />
        <Route path="about" element={<About />} />
        <Route path="resources" element={<Resources />} />
        <Route path="resources/:slug" element={<Guide />} />
        <Route path="contact" element={<Contact />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route element={<SiteLayout bare />}>
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
      </Route>
      {Object.entries(MOVED).map(([from, to]) => (
        <Route key={from} path={from} element={<Navigate to={to} replace />} />
      ))}
    </Routes>
  );
}
