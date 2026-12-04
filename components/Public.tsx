"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { Logo, ThemeToggle } from "./Brand";
import { buttonClass } from "./styles";

const NAV = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "What you get" },
  { href: "/#invited", label: "Getting access" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-[0.95rem] font-medium text-ink/90 hover:text-accent-ink">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <div className="hidden items-center gap-3 sm:flex">
            <Link href="/sign-in" className={buttonClass("secondary")}>
              Sign in
            </Link>
            <Link href="/activate" className={buttonClass("primary")}>
              Activate account <span aria-hidden="true">→</span>
            </Link>
          </div>
          <button
            type="button"
            className="inline-flex h-11 items-center rounded-full border border-line-strong px-4 text-sm font-semibold lg:hidden"
            aria-expanded={open}
            aria-controls="public-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      {open && (
        <nav id="public-menu" aria-label="Menu" className="border-t border-line bg-canvas px-4 py-4 lg:hidden">
          <ul className="space-y-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 font-medium hover:bg-surface-2">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
            <Link href="/sign-in" className={buttonClass("secondary")} onClick={() => setOpen(false)}>
              Sign in
            </Link>
            <Link href="/activate" className={buttonClass("primary")} onClick={() => setOpen(false)}>
              Activate account
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export function PublicFooter() {
  const [links, setLinks] = useState<{ communityUrl: string; whatsappUrl: string; websiteUrl: string } | null>(null);
  useEffect(() => {
    api<{ links: { communityUrl: string; whatsappUrl: string; websiteUrl: string } }>("/api/public/config")
      .then((r) => setLinks(r.links))
      .catch(() => undefined);
  }, []);
  const items = [
    { label: "Academy website", href: links?.websiteUrl || "https://www.msvirtualacademy.com" },
    { label: "Community", href: links?.communityUrl },
    { label: "WhatsApp support", href: links?.whatsappUrl },
  ].filter((i) => i.href);
  const socials: { label: string; href: string; d: string }[] = [
    { label: "LinkedIn", href: "https://ng.linkedin.com/company/ms-virtual-academy", d: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11.5H3V9.75Zm6.5 0h3.8v1.6h.06c.53-1 1.82-2.05 3.75-2.05 4 0 4.74 2.63 4.74 6.05v5.9h-4v-5.23c0-1.25-.02-2.86-1.74-2.86-1.75 0-2.01 1.36-2.01 2.77v5.32h-4V9.75Z" },
    { label: "X", href: "https://x.com/MSVirtualAcad", d: "M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.16h1.7L7.4 4.75H5.58l11.09 14.41Z" },
    { label: "Instagram", href: "https://www.instagram.com/ms.virtualacademy/", d: "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" },
    { label: "Telegram", href: "https://t.me/+j0FjKFqnOZpiNTA8", d: "M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.4-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.6 13 1.9 11.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.600.2 1.400 1.300Z" },
  ];
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="max-w-sm text-sm text-muted">MS Virtual Academy is an invite-only learning portal.</p>
        </div>
        <div className="space-y-3">
          {items.length > 0 && (
            <ul className="flex flex-wrap gap-x-6 gap-y-1">
              {items.map((i) => (
                <li key={i.label}>
                  <a href={i.href} target="_blank" rel="noopener noreferrer" className="inline-block min-h-11 py-2.5 text-sm font-semibold text-accent-ink hover:underline">
                    {i.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <ul className="flex gap-2">
            {socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} title={s.label} className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-muted hover:border-accent-bright hover:text-accent-ink">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d={s.d} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

/** The student photo from the landing hero. It was exported on pure black, so "lighten" blends it into the dark panel. */
export function HeroPhoto({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/hero-student.webp"
      alt=""
      width={1400}
      height={1009}
      priority={priority}
      sizes="(min-width: 1024px) 46vw, 92vw"
      className={`h-auto w-full mix-blend-lighten ${className}`}
    />
  );
}

/** Split layout for sign-in, activation and reset: the form on one side, the brand panel on large screens. */
export function AuthPage({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 py-8 sm:px-8 sm:py-12 lg:grid-cols-2 lg:items-center lg:gap-14">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          {lead && <p className="mt-2 text-muted">{lead}</p>}
          <div className="mt-7 rounded-[1.25rem] border border-line bg-surface p-5 shadow-card sm:p-7">{children}</div>
        </div>
        <aside aria-hidden="true" className="relative hidden overflow-hidden rounded-[2rem] border border-line bg-hero p-10 text-white lg:block">
          <p className="max-w-xs text-3xl font-extrabold leading-tight">
            Classes, quizzes and your certificate in <span className="text-accent-bright">one place.</span>
          </p>
          <HeroPhoto className="mt-6" />
        </aside>
      </main>
      <PublicFooter />
    </>
  );
}
