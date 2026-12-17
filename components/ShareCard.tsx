"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/socialIcons";
import { api } from "@/lib/api";

export interface ShareInfo {
  /** Class title, e.g. "Introduction to Frontend Development". */
  title: string;
  track: string;
  cohort?: string;
  score: number;
  maxScore: number;
  /** ISO date of the result; today when missing. */
  date?: string | null;
}

interface Flyer extends ShareInfo {
  name: string;
  url: string;
  tag: string;
}

const W = 1080;
const H = 1350;
const SCALE = 2; // drawn at 2160x2700 so the downloaded image stays sharp
const GOLD = "#f7b731";
const INK = "#0a0a0a";

type Ctx = CanvasRenderingContext2D & { letterSpacing: string };

function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function slab(ctx: Ctx, topX: number, bottomX: number, topY: number, bottomY: number, w: number) {
  ctx.beginPath();
  ctx.moveTo(topX, topY);
  ctx.lineTo(topX + w, topY);
  ctx.lineTo(bottomX + w, bottomY);
  ctx.lineTo(bottomX, bottomY);
  ctx.closePath();
  ctx.fill();
}

function wrapLines(ctx: Ctx, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

/** Shrinks the font until the text fits on one line, and returns the size used. */
function fit(ctx: Ctx, text: string, weight: number, size: number, maxWidth: number, family: string) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    s -= 2;
  } while (s > 24);
  return s;
}

/** Paints the 1080x1350 "quiz passed" card: black and gold, the student's name, the score and a QR code. */
async function paint(canvas: HTMLCanvasElement, f: Flyer, family: string) {
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d") as Ctx;
  ctx.scale(SCALE, SCALE);
  try {
    await Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px ${family}`)));
  } catch {
    /* the system font will do */
  }
  const F = family;
  ctx.textBaseline = "alphabetic";

  // Background, gold edge, and the two big translucent slashes behind the heading
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(14, 0, W - 14, H);
  ctx.clip();
  ctx.fillStyle = "rgba(247,183,49,0.1)";
  slab(ctx, 748, 551, 17, 549, 122);
  slab(ctx, 989, 795, 17, 549, 122);
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, 14, H);

  // Brand mark and name
  const bar = (xb: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(xb, 123);
    ctx.lineTo(xb + 18, 123);
    ctx.lineTo(xb + 35, 68);
    ctx.lineTo(xb + 17, 68);
    ctx.closePath();
    ctx.fill();
  };
  bar(94, "#e6a921");
  bar(120, "#f8c443");
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 46px ${F}`;
  ctx.fillText("MSVA", 188, 98);
  ctx.fillStyle = "#cfcfcf";
  ctx.font = `500 19px ${F}`;
  ctx.fillText("MS Virtual Academy", 188, 122);

  // "Quiz passed" pill
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  rrect(ctx, 756, 70, 244, 52, 26);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(782, 96);
  ctx.lineTo(788, 102);
  ctx.lineTo(799, 90);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = `800 20px ${F}`;
  ctx.letterSpacing = "3px";
  ctx.fillText("QUIZ PASSED", 812, 103);
  ctx.letterSpacing = "0px";

  // Heading block
  ctx.fillStyle = "#9b9b9b";
  ctx.font = `700 24px ${F}`;
  ctx.letterSpacing = "7px";
  ctx.fillText("PROGRESS UNLOCKED", 94, 199);
  ctx.letterSpacing = "0px";

  ctx.fillStyle = "#ffffff";
  fit(ctx, f.name, 800, 98, 900, F);
  ctx.fillText(f.name, 94, 297);

  ctx.fillStyle = "#d4d4d4";
  ctx.font = `500 32px ${F}`;
  ctx.fillText("just completed", 94, 364);

  // Class title in gold, up to two lines
  ctx.fillStyle = GOLD;
  let size = 66;
  let lines: string[] = [];
  for (; size >= 40; size -= 2) {
    ctx.font = `800 ${size}px ${F}`;
    lines = wrapLines(ctx, f.title, 840);
    if (lines.length <= 2) break;
  }
  lines = lines.slice(0, 2);
  lines.forEach((l, i) => ctx.fillText(l, 94, 448 + i * (size * 0.99)));
  const metaY = 448 + (lines.length - 1) * size * 0.99 + 60;
  ctx.fillStyle = "#bdbdbd";
  ctx.font = `500 28px ${F}`;
  const date = new Date(f.date ?? Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  ctx.fillText([f.cohort, "Session quiz", date].filter(Boolean).join(" · "), 94, Math.min(metaY, 575));

  // Score panel
  ctx.fillStyle = "#141414";
  rrect(ctx, 94, 626, 906, 300, 40);
  ctx.fill();
  ctx.strokeStyle = "#262626";
  ctx.lineWidth = 2;
  ctx.stroke();

  const cx = 249;
  const cy = 776;
  const pct = f.maxScore > 0 ? Math.min(1, f.score / f.maxScore) : 0;
  ctx.lineWidth = 19;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#2a2a2a";
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
  ctx.stroke();

  const big = String(f.score);
  const small = `/${f.maxScore}`;
  ctx.font = `800 80px ${F}`;
  const bw = ctx.measureText(big).width;
  ctx.font = `700 42px ${F}`;
  const sw = ctx.measureText(small).width;
  const startX = cx - (bw + sw) / 2;
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 80px ${F}`;
  ctx.fillText(big, startX, cy + 18);
  ctx.fillStyle = "#8d8d8d";
  ctx.font = `700 42px ${F}`;
  ctx.fillText(small, startX + bw + 2, cy + 18);
  ctx.font = `500 20px ${F}`;
  ctx.letterSpacing = "5px";
  ctx.textAlign = "center";
  ctx.fillText("SCORE", cx + 2, cy + 52);
  ctx.textAlign = "left";
  ctx.letterSpacing = "0px";

  // Checklist
  const rows: [string, "play" | "check" | "next", boolean][] = [
    ["Watched the lesson", "play", true],
    ["Passed the quiz", "check", true],
    ["Next session up", "next", false],
  ];
  rows.forEach(([label, glyph, done], i) => {
    const y = 706 + i * 70;
    const x = 438;
    ctx.lineWidth = 3;
    if (done) {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
    } else {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (glyph === "play") {
      ctx.moveTo(x - 6, y - 9);
      ctx.lineTo(x + 9, y);
      ctx.lineTo(x - 6, y + 9);
      ctx.closePath();
    } else if (glyph === "check") {
      ctx.moveTo(x - 10, y + 1);
      ctx.lineTo(x - 3, y + 8);
      ctx.lineTo(x + 10, y - 7);
    } else {
      ctx.moveTo(x - 9, y);
      ctx.lineTo(x + 9, y);
      ctx.moveTo(x + 2, y - 8);
      ctx.lineTo(x + 10, y);
      ctx.lineTo(x + 2, y + 8);
    }
    ctx.stroke();
    ctx.fillStyle = done ? "#ffffff" : "#c4c4c4";
    ctx.font = `600 34px ${F}`;
    ctx.fillText(label, 481, y + 12);
  });

  // Gold call-to-action band with the QR code
  ctx.fillStyle = GOLD;
  ctx.fillRect(14, 1039, W - 14, H - 1039);
  ctx.fillStyle = INK;
  ctx.font = `800 56px ${F}`;
  ctx.letterSpacing = "-1px";
  ctx.fillText("Learn to code,", 94, 1146);
  ctx.fillText("beginner to hero.", 94, 1196);
  ctx.letterSpacing = "0px";
  const host = f.url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
  const cta = `Scan to start free · ${host}`;
  fit(ctx, cta, 700, 26, 560, F);
  ctx.fillText(cta, 94, 1244);
  ctx.fillStyle = "rgba(10,10,10,0.72)";
  ctx.font = `500 22px ${F}`;
  ctx.fillText(`#MSVA #Learning${f.tag ? ` #${f.tag}` : ""}`, 94, 1282);

  const qr = QRCode.create(f.url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const bx = 769;
  const by = 1076;
  const bs = 236;
  ctx.fillStyle = "#ffffff";
  rrect(ctx, bx, by, bs, bs, 26);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.stroke();
  const quiet = 24;
  const cell = (bs - quiet * 2) / n;
  ctx.fillStyle = INK;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) ctx.fillRect(bx + quiet + x * cell, by + quiet + y * cell, cell + 0.6, cell + 0.6);
}

const NETWORKS: { name: string; icon: IconName; href: (t: string, u: string) => string }[] = [
  { name: "WhatsApp", icon: "whatsapp", href: (t, u) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}` },
  { name: "LinkedIn", icon: "linkedin", href: (_t, u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { name: "X", icon: "x", href: (t, u) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
  { name: "Facebook", icon: "facebook", href: (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}&quote=${encodeURIComponent(t)}` },
  { name: "Telegram", icon: "telegram", href: (t, u) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { name: "Email", icon: "mail", href: (t, u) => `mailto:?subject=${encodeURIComponent("I passed my class at MS Virtual Academy")}&body=${encodeURIComponent(`${t}\n\n${u}`)}` },
];

const TILE = "flex size-14 items-center justify-center rounded-2xl border border-line bg-surface-2 text-accent-bright transition group-hover:border-accent-bright group-hover:bg-accent-soft";
const LABEL = "text-xs text-muted";

/** The shareable "quiz passed" card (an image with a QR code) and one-tap posting to the main networks. */
export function ShareCard({ title, track, cohort, score, maxScore, date }: ShareInfo) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState<"" | "text" | "link">("");
  const [canShare, setCanShare] = useState(false);

  const tag = useMemo(() => track.replace(/[^A-Za-z0-9]/g, "").slice(0, 22), [track]);
  const caption = `I just completed "${title}"${cohort ? ` (${cohort})` : ""} and scored ${score}/${maxScore} on the quiz at MS Virtual Academy! #MSVA #Learning`;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    api<{ links: { websiteUrl: string } }>("/api/public/config")
      .then((c) => setUrl(c.links.websiteUrl || "https://www.msvirtualacademy.com"))
      .catch(() => setUrl("https://www.msvirtualacademy.com"));
    api<{ user: { name: string } }>("/api/auth/me")
      .then((r) => setName(r.user.name))
      .catch(() => setName("I"));
  }, []);

  useEffect(() => {
    if (!url || !name || !canvas.current) return;
    let live = true;
    const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
    paint(canvas.current, { title, track, cohort, score, maxScore, date, name: name === "I" ? "I did it!" : name, url, tag }, family)
      .then(() => live && setReady(true))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [url, name, title, track, cohort, score, maxScore, date, tag]);

  const toBlob = useCallback(() => new Promise<Blob | null>((resolve) => (canvas.current ? canvas.current.toBlob(resolve, "image/png") : resolve(null))), []);

  async function download() {
    const blob = await toBlob();
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "msva-quiz-passed.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function share() {
    const blob = await toBlob();
    const file = blob ? new File([blob], "msva-quiz-passed.png", { type: "image/png" }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${caption} ${url}`, title: "MS Virtual Academy" });
      else await navigator.share({ text: caption, url, title: "MS Virtual Academy" });
    } catch {
      /* the share sheet was closed */
    }
  }

  async function copy(what: "text" | "link") {
    const value = what === "text" ? `${caption} ${url}` : url;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      window.prompt("Copy this:", value);
    }
    setCopied(what);
    setTimeout(() => setCopied(""), 2200);
  }

  return (
    <section className="space-y-5 pt-2" aria-labelledby="share-h">
      <div>
        <h2 id="share-h" className="text-2xl">Share your progress</h2>
        <p className="mt-1 text-sm text-muted">Your card is ready. Post it, and the caption comes with it.</p>
      </div>

      <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-line-strong bg-surface-2 p-2 shadow-card">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Card: ${name || "I"} passed ${title} with ${score} out of ${maxScore}`}
          className={`block h-auto w-full rounded-xl transition-opacity ${ready ? "opacity-100" : "opacity-0"}`}
          style={{ aspectRatio: `${W} / ${H}` }}
        />
      </div>

      <div className="flex gap-3">
        <button type="button" onClick={download} disabled={!ready} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent-bright px-5 font-bold text-on-accent hover:brightness-110 disabled:opacity-50">
          <Icon name="download" size={20} /> Download card
        </button>
        {canShare && (
          <button type="button" onClick={share} disabled={!ready} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-accent-bright px-5 font-bold text-accent-ink hover:bg-accent-soft disabled:opacity-50">
            <Icon name="share" size={20} /> Share…
          </button>
        )}
      </div>

      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Post directly to</p>
        <div className="grid grid-cols-4 gap-y-4">
          {NETWORKS.map((n) => (
            <a key={n.name} href={n.href(caption, url)} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-1.5">
              <span className={TILE}><Icon name={n.icon} size={24} /></span>
              <span className={LABEL}>{n.name}</span>
            </a>
          ))}
          <button type="button" onClick={() => copy("text")} className="group flex flex-col items-center gap-1.5">
            <span className={TILE}><Icon name="copy" size={24} /></span>
            <span className={LABEL}>{copied === "text" ? "Copied ✓" : "Copy text"}</span>
          </button>
          <button type="button" onClick={() => copy("link")} className="group flex flex-col items-center gap-1.5">
            <span className={TILE}><Icon name="link" size={24} /></span>
            <span className={LABEL}>{copied === "link" ? "Copied ✓" : "Copy link"}</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface-2 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Caption</p>
        <p className="mt-2 text-sm">{caption}</p>
      </div>
      <p className="text-xs text-muted">LinkedIn, X and Facebook can only post the caption and link. Download the card and attach it, or use “Share…” on your phone to send the image straight to any app, Instagram included.</p>
    </section>
  );
}
