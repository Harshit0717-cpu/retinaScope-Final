"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, Moon, ScanEye, Sun, X } from "lucide-react";

const items = [
  ["home", "Overview"],
  ["workflow", "How it works"],
  ["grading", "DR grades"],
  ["planning", "District planning"],
] as const;

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("home");
  const toggle = useRef<HTMLButtonElement>(null);
  const links = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id);
      },
      { rootMargin: "-15% 0px -75% 0px" },
    );
    for (const id of [...items.map((item) => item[0]), "workspace", "about"]) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    links.current?.querySelector("a")?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 961px)");
    const close = () => setOpen(false);
    desktop.addEventListener("change", close);
    document.addEventListener("keydown", escape);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function switchTheme() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    try {
      localStorage.setItem("retinascope-theme", theme);
    } catch {
      /* Session only. */
    }
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#790B13" : "#FFF0DC");
  }

  return (
    <header
      className="masthead"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="wrap mast-inner">
        <a className="brand" href="#home" onClick={() => setOpen(false)}>
          <ScanEye size={32} strokeWidth={1.7} />
          RetinaScope<sup>AI</sup>
        </a>
        <nav ref={links} id="site-nav" aria-label="Main" className={open ? "nav is-open" : "nav"}>
          {items.map(([id, name]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={current === id ? "location" : undefined}
              onClick={() => setOpen(false)}
            >
              {name}
            </a>
          ))}
          <a className="mobile-only" href="#workspace" onClick={() => setOpen(false)}>
            Screening workspace
          </a>
          <a className="mobile-only" href="/methodology">
            Research methodology
          </a>
        </nav>
        <div className="header-actions">
          <button className="circle theme" type="button" onClick={switchTheme}>
            <span className="day">
              <Moon size={18} />
              <span className="sr">Switch to dark theme</span>
            </span>
            <span className="night">
              <Sun size={18} />
              <span className="sr">Switch to light theme</span>
            </span>
          </button>
          <a className="btn small primary" href="#workspace" onClick={() => setOpen(false)}>
            Open workspace <ArrowUpRight size={16} />
          </a>
          <button
            ref={toggle}
            type="button"
            className="circle mobile-only"
            aria-expanded={open}
            aria-controls="site-nav"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
