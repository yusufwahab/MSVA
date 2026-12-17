"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Modal, buttonClass } from "@/components/ui";
import { api } from "@/lib/api";

export interface InternshipItem {
  id: string; name: string; organisation: string; duration: string; applyUrl: string; benefits: string; description: string; postedAt: string; isNew?: boolean;
}

export const benefitList = (b: string) => b.split(/\r?\n|•/).map((x) => x.trim()).filter(Boolean);

/**
 * After sign-in, shows each internship the student has not seen yet, one at a time. Closing it (or pressing Apply)
 * records that they have seen it, so it does not pop up again; it stays on the Internships page.
 */
export function InternshipPopup() {
  const [items, setItems] = useState<InternshipItem[]>([]);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let live = true;
    api<{ internships: InternshipItem[] }>("/api/student/internships/unseen")
      .then((r) => {
        if (!live || r.internships.length === 0) return;
        setItems(r.internships);
        setOpen(true);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const cur = items[i];
  if (!cur) return null;

  function markSeen(id: string) {
    api("/api/student/internships/seen", { body: { ids: [id] } }).catch(() => undefined);
  }
  function next() {
    markSeen(cur!.id);
    if (i + 1 < items.length) setI(i + 1);
    else setOpen(false);
  }
  function closeAll() {
    api("/api/student/internships/seen", { body: { ids: items.slice(i).map((x) => x.id) } }).catch(() => undefined);
    setOpen(false);
  }
  const benefits = benefitList(cur.benefits);

  return (
    <Modal open={open} title="New internship opportunity" onClose={closeAll}>
      <div className="space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl">{cur.name}</h3>
            <Badge tone="info">New</Badge>
          </div>
          <p className="mt-1 font-semibold text-accent-ink">{cur.organisation}</p>
          <p className="text-sm text-muted">Duration: {cur.duration}</p>
        </div>
        {cur.description && <p className="line-clamp-5 whitespace-pre-line text-muted">{cur.description}</p>}
        {benefits.length > 0 && (
          <ul className="space-y-1">
            {benefits.slice(0, 4).map((b) => (
              <li key={b} className="flex gap-2.5 text-sm">
                <span aria-hidden="true" className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-bright text-xs font-bold text-on-accent">✓</span>
                {b}
              </li>
            ))}
            {benefits.length > 4 && <li className="text-sm text-muted">…and more on the Internships page.</li>}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <a href={cur.applyUrl} target="_blank" rel="noopener noreferrer" onClick={() => markSeen(cur.id)} className={buttonClass("primary")}>
            Apply now <span aria-hidden="true">↗</span>
          </a>
          <Link href="/internships" onClick={closeAll} className={buttonClass("secondary")}>View all</Link>
          <button type="button" onClick={next} className="min-h-11 px-3 text-sm font-semibold text-muted hover:text-ink">
            {i + 1 < items.length ? `Next (${i + 1} of ${items.length})` : "Maybe later"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
