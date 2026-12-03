"use client";
import "./ThemeToggle.css";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.dataset.theme === "dark"); }, []);
  function toggle() {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("forge-theme", next ? "dark" : "light");
    window.dispatchEvent(new Event("forge-theme-change"));
    setDark(next);
  }
  return <button className="theme-toggle" type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Switch to light mode" : "Switch to dark mode"}><span className="theme-icon">{dark ? "☼" : "☾"}</span><span className="theme-label">{dark ? "Light mode" : "Dark mode"}</span></button>;
}

