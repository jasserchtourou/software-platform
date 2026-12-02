"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { isDue } from "@/lib/srs";
import { unlockedCards } from "@/lib/learning";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/assessment", label: "Assessment" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/modules", label: "Modules" },
  { href: "/review", label: "Review" },
  { href: "/journal", label: "Journal & ADRs" },
  { href: "/projects", label: "Projects" },
  { href: "/glossary", label: "Glossary" },
];

export default function Nav() {
  const path = usePathname();
  const { state, ready } = useStore();
  const due = ready
    ? unlockedCards(state).filter((c) => state.cards[c.id] && isDue(state.cards[c.id])).length
    : 0;
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const links = LINKS.map((l) => (
    <Link key={l.href} href={l.href} className={active(l.href) ? "active" : ""}>
      <span>{l.label}</span>
      {l.href === "/review" && due > 0 && <span className="pill acc">{due}</span>}
    </Link>
  ));
  return (
    <>
      <aside className="side">
        <div className="brand">
          AI Backend Mastery
          <small>Senior engineer mentoring system</small>
        </div>
        <nav className="nav">{links}</nav>
      </aside>
      <nav className="mobile-nav">{links}</nav>
    </>
  );
}
