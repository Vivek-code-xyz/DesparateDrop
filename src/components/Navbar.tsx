"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { DesperateDropLogo } from "./DesperateDropLogo";

const navItems = [
  { href: "/upload?mode=remote", match: "/upload", label: "Send" },
  { href: "/upload?mode=p2p", match: "/p2p", label: "P2P" },
  { href: "/message", match: "/message", label: "Secret note" },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      className={`sticky top-0 z-40 w-full h-16 bg-[var(--bg)] transition-colors duration-150 ${
        scrolled ? "border-b border-[var(--hairline)]" : ""
      }`}
    >
      <nav
        aria-label="Primary"
        className="max-w-[1200px] mx-auto px-5 sm:px-6 h-full flex items-center justify-between gap-4"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[var(--ink)] font-semibold tracking-tight text-base shrink-0"
        >
          <DesperateDropLogo className="w-8 h-8" />
          <span>DesperateDrop</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const active =
              pathname === item.match || pathname.startsWith(`${item.match}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors duration-150 ${
                  active
                    ? "text-[var(--accent-text)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => toggleTheme(e)}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="w-11 h-11 rounded-[8px] border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--input-border)] flex items-center justify-center transition-colors duration-150 cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="md:hidden w-11 h-11 rounded-[8px] border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] flex items-center justify-center cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 bottom-0 z-50 bg-[var(--bg)] border-t border-[var(--hairline)] p-6 flex flex-col gap-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="py-3.5 border-b border-[var(--hairline)] text-lg font-medium text-[var(--ink)]"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
