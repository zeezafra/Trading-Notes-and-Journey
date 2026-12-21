"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV, SITE_NAME } from "@/lib/site";
import { logout } from "@/app/login/actions";
import ThemeToggle from "./ThemeToggle";

export default function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand">{SITE_NAME}</Link>
        <button
          type="button"
          className="linklike"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>

      <aside className="sidebar" data-open={open}>
        <Link href="/" className="brand brand-desktop">{SITE_NAME}</Link>
        <nav id="site-nav" aria-label="Main">
          <ul className="navlist">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="sidebar-foot">
          <ThemeToggle />
          <form action={logout}>
            <button type="submit" className="linklike">Sign out</button>
          </form>
        </div>
      </aside>
    </>
  );
}
