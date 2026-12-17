"use client";

import { Alert, Badge, Card, Empty, Loading, PageHeader, buttonClass } from "@/components/ui";
import { benefitList, type InternshipItem } from "@/components/InternshipPopup";
import { fmtDate } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";

export default function Page() {
  const { data, error, loading } = useLoad<{ internships: InternshipItem[] }>("/api/student/internships");
  if (loading) return <Loading />;
  if (error || !data) return <Alert>{error ?? "Internships could not be loaded."}</Alert>;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Opportunities" title="Internships" lead="Internships the academy has lined up for you. Press Apply to go to the host organisation’s application page." />
      {data.internships.length === 0 ? (
        <Empty title="No internships open right now">When the academy posts one, it will appear here and as a pop-up when you sign in.</Empty>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {data.internships.map((i) => (
            <li key={i.id}>
              <Card className="flex h-full flex-col gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl">{i.name}</h2>
                    {i.isNew && <Badge tone="info">New</Badge>}
                  </div>
                  <p className="mt-1 font-semibold text-accent-ink">{i.organisation}</p>
                  <p className="text-sm text-muted">Duration: {i.duration} · Posted {fmtDate(i.postedAt, false)}</p>
                </div>
                {i.description && <p className="whitespace-pre-line text-muted">{i.description}</p>}
                {benefitList(i.benefits).length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-muted">Benefits</h3>
                    <ul className="mt-2 space-y-1.5">
                      {benefitList(i.benefits).map((b) => (
                        <li key={b} className="flex gap-2.5">
                          <span aria-hidden="true" className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent-bright text-xs font-bold text-on-accent">✓</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-auto pt-2">
                  <a href={i.applyUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
                    Apply now <span aria-hidden="true">↗</span>
                  </a>
                  <p className="mt-2 text-xs text-muted">Opens the host organisation’s application page in a new tab.</p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
