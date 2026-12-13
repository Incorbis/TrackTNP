import React from "react";
import { createRoot } from "react-dom/client"; // Correct import
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "./Utils/context/ThemeContext";
import axios from "axios";

const storedAccessToken =
  localStorage.getItem("accessToken") ||
  sessionStorage.getItem("accessToken");
if (storedAccessToken) {
  axios.defaults.headers.common.Authorization = `Bearer ${storedAccessToken}`;
}

// Create the root element using 'createRoot' from 'react-dom/client'
const root = createRoot(document.getElementById("root")); // Creating the root
root.render(
  <ThemeProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </ThemeProvider>
);
