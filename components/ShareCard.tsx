"use client";

import { useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";
import { api } from "@/lib/api";

const LINK = "inline-flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm font-semibold hover:border-accent-bright hover:text-accent-ink";

/** Lets a student share an achievement: native share sheet where available, plus the main networks, email and copy. */
export function ShareCard({ title, text, hashtags = ["MSVA", "Learning"] }: { title: string; text: string; hashtags?: string[] }) {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
    api<{ links: { websiteUrl: string } }>("/api/public/config")
      .then((c) => setUrl(c.links.websiteUrl || window.location.origin))
      .catch(() => setUrl(window.location.origin));
  }, []);

  const tags = hashtags.map((h) => `#${h}`).join(" ");
  const full = `${text} ${tags}`.trim();
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(full);
  const targets: [string, string][] = [
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["WhatsApp", `https://wa.me/?text=${encodeURIComponent(`${full} ${url}`)}`],
    ["X", `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${t}`],
    ["Telegram", `https://t.me/share/url?url=${u}&text=${t}`],
    ["Email", `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${full}\n\n${url}`)}`],
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${full} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this message:", `${full} ${url}`);
    }
  }

  return (
    <Card>
      <h2 className="text-xl">Share your progress</h2>
      <p className="mt-2 rounded-xl border border-line bg-surface-2 p-3 text-sm text-muted">{full}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {canNative && (
          <Button onClick={() => navigator.share({ title, text: full, url }).catch(() => undefined)}>Share…</Button>
        )}
        {targets.map(([name, href]) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={LINK} aria-label={`Share on ${name}`}>
            {name}
          </a>
        ))}
        <Button variant="secondary" onClick={copy}>
          {copied ? "Copied ✓" : "Copy message"}
        </Button>
      </div>
    </Card>
  );
}
