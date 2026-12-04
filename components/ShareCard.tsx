"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui";
import { Icon, type IconName } from "@/components/socialIcons";
import { api } from "@/lib/api";

export interface ShareInfo {
  /** Class title, e.g. "Introduction to Frontend Development". */
  title: string;
  track: string;
  score: number;
  maxScore: number;
  /** First name only, printed on the flyer. */
  name?: string;
}

const W = 1080;
const H = 1350;
const GOLD = "#f4b823";
const FONT = `"Inter", "Segoe UI", system-ui, -apple-system, sans-serif`;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "…");
  }
  return lines;
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Paints the achievement flyer: dark and gold like the portal, the score, and a QR code to the academy. */
async function paint(canvas: HTMLCanvasElement, info: ShareInfo, url: string) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  try {
    await document.fonts?.ready;
  } catch {
    /* fall back to system fonts */
  }

  // Background: near-black with a warm gold glow, plus a fine diagonal pattern.
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.85, 120, 40, W * 0.85, 120, 900);
  glow.addColorStop(0, "rgba(244,184,35,0.32)");
  glow.addColorStop(1, "rgba(244,184,35,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const glow2 = ctx.createRadialGradient(80, H - 80, 20, 80, H - 80, 700);
  glow2.addColorStop(0, "rgba(244,184,35,0.16)");
  glow2.addColorStop(1, "rgba(244,184,35,0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 2;
  for (let i = -H; i < W; i += 46) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H, H);
    ctx.stroke();
  }
  // Frame
  ctx.strokeStyle = "rgba(244,184,35,0.55)";
  ctx.lineWidth = 3;
  rounded(ctx, 36, 36, W - 72, H - 72, 36);
  ctx.stroke();

  // Brand
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(90, 150);
  ctx.lineTo(130, 78);
  ctx.lineTo(150, 112);
  ctx.lineTo(170, 78);
  ctx.lineTo(210, 150);
  ctx.lineTo(188, 150);
  ctx.lineTo(170, 118);
  ctx.lineTo(150, 150);
  ctx.lineTo(130, 118);
  ctx.lineTo(112, 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 54px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText("MSVA", 228, 142);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = `500 26px ${FONT}`;
  ctx.textAlign = "right";
  ctx.fillText("MS Virtual Academy", W - 90, 140);
  ctx.textAlign = "left";

  // Headline
  ctx.fillStyle = GOLD;
  ctx.font = `800 30px ${FONT}`;
  (ctx as unknown as { letterSpacing: string }).letterSpacing = "8px";
  ctx.fillText("QUIZ PASSED", 90, 290);
  (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 84px ${FONT}`;
  const first = (info.name ?? "").trim().split(/\s+/)[0];
  ctx.fillText(first ? `${first} did it!` : "I did it!", 90, 385);

  // Class title
  ctx.font = `700 56px ${FONT}`;
  const lines = wrap(ctx, info.title, W - 180, 3);
  lines.forEach((l, i) => ctx.fillText(l, 90, 480 + i * 70));
  const afterTitle = 480 + (lines.length - 1) * 70;
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = `500 32px ${FONT}`;
  ctx.fillText(info.track, 90, afterTitle + 62);

  // Score ring
  const cx = 300;
  const cy = 880;
  const r = 150;
  const pct = info.maxScore > 0 ? Math.min(1, info.score / info.maxScore) : 0;
  ctx.lineWidth = 26;
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 100px ${FONT}`;
  ctx.fillText(`${info.score}`, cx, cy + 22);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = `600 36px ${FONT}`;
  ctx.fillText(`out of ${info.maxScore}`, cx, cy + 78);
  ctx.textAlign = "left";

  // Score caption
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(`${Math.round(pct * 100)}%`, 560, 868);
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = `500 32px ${FONT}`;
  ctx.fillText("on the session quiz", 560, 916);

  // QR panel
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const qrSize = 250;
  const px = 90;
  const py = 1010;
  ctx.fillStyle = "#ffffff";
  rounded(ctx, px, py, W - 180, 270, 28);
  ctx.fill();
  const cell = (qrSize - 20) / n;
  ctx.fillStyle = "#0a0a0a";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) ctx.fillRect(px + 20 + x * cell, py + 10 + y * cell, Math.ceil(cell), Math.ceil(cell));
  ctx.fillStyle = "#0a0a0a";
  ctx.font = `800 42px ${FONT}`;
  ctx.fillText("Learn with us", px + 300, py + 90);
  ctx.fillStyle = "#4a4a4a";
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText("Scan the code to join", px + 300, py + 140);
  ctx.fillText("MS Virtual Academy.", px + 300, py + 182);
  ctx.fillStyle = "#946b08";
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText(url.replace(/^https?:\/\//, "").replace(/\/$/, ""), px + 300, py + 232);
}

const NETWORKS: { name: string; icon: IconName; href: (t: string, u: string) => string }[] = [
  { name: "WhatsApp", icon: "whatsapp", href: (t, u) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}` },
  { name: "LinkedIn", icon: "linkedin", href: (_t, u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { name: "X", icon: "x", href: (t, u) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
  { name: "Facebook", icon: "facebook", href: (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}&quote=${encodeURIComponent(t)}` },
  { name: "Telegram", icon: "telegram", href: (t, u) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { name: "Email", icon: "mail", href: (t, u) => `mailto:?subject=${encodeURIComponent("I passed my class at MS Virtual Academy")}&body=${encodeURIComponent(`${t}\n\n${u}`)}` },
];

const ROUND = "flex size-12 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-ink transition hover:-translate-y-0.5 hover:border-accent-bright hover:bg-accent-bright hover:text-on-accent";

/** A shareable flyer (image with QR code) plus one-tap sharing to the main networks. */
export function ShareCard({ title, track, score, maxScore, name }: ShareInfo) {
  const info = useMemo<ShareInfo>(() => ({ title, track, score, maxScore, name }), [title, track, score, maxScore, name]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState("");
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState<"" | "text" | "link">("");
  const [canShare, setCanShare] = useState(false);

  const message = `I just passed "${info.title}" (${info.track}) with ${info.score}/${info.maxScore} at MS Virtual Academy! #MSVA #Learning`;

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    api<{ links: { websiteUrl: string } }>("/api/public/config")
      .then((c) => setUrl(c.links.websiteUrl || "https://www.msvirtualacademy.com"))
      .catch(() => setUrl("https://www.msvirtualacademy.com"));
  }, []);

  useEffect(() => {
    if (!url || !canvas.current) return;
    let live = true;
    paint(canvas.current, info, url)
      .then(() => live && setReady(true))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [url, info]);

  const toBlob = useCallback(
    () => new Promise<Blob | null>((resolve) => (canvas.current ? canvas.current.toBlob(resolve, "image/png") : resolve(null))),
    [],
  );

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
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${message} ${url}`, title: "MS Virtual Academy" });
      else await navigator.share({ text: message, url, title: "MS Virtual Academy" });
    } catch {
      /* the person closed the share sheet */
    }
  }

  async function copy(what: "text" | "link") {
    const value = what === "text" ? `${message} ${url}` : url;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      window.prompt("Copy this:", value);
    }
    setCopied(what);
    setTimeout(() => setCopied(""), 2200);
  }

  return (
    <Card className="space-y-5 border-accent/40">
      <div>
        <h2 className="text-xl">Share your win</h2>
        <p className="mt-1 text-sm text-muted">Here is your flyer. Post it as it is, or download it first and attach it to your post.</p>
      </div>

      <div className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-line-strong bg-surface-2 shadow-card">
        <canvas ref={canvas} role="img" aria-label={`Flyer: passed ${info.title} with ${info.score} out of ${info.maxScore}`} className={`block h-auto w-full transition-opacity ${ready ? "opacity-100" : "opacity-0"}`} style={{ aspectRatio: `${W} / ${H}` }} />
      </div>

      <div className="flex flex-wrap justify-center gap-2.5" role="group" aria-label="Share on">
        {canShare && (
          <button type="button" onClick={share} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-accent-bright px-5 font-semibold text-on-accent hover:brightness-110">
            <Icon name="share" size={20} /> Share flyer
          </button>
        )}
        <button type="button" onClick={download} disabled={!ready} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line-strong px-5 font-semibold hover:border-accent-bright disabled:opacity-50">
          <Icon name="download" size={20} /> Download
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-3" role="group" aria-label="Post to a network">
        {NETWORKS.map((n) => (
          <a key={n.name} href={n.href(message, url)} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${n.name}`} title={n.name} className={ROUND}>
            <Icon name={n.icon} />
          </a>
        ))}
        <button type="button" onClick={() => copy("link")} aria-label="Copy link" title="Copy link" className={ROUND}>
          <Icon name="link" />
        </button>
      </div>

      <div className="rounded-xl border border-line bg-surface-2 p-3 text-sm text-muted">
        <p>{message}</p>
        <button type="button" onClick={() => copy("text")} className="mt-2 min-h-9 font-semibold text-accent-ink hover:underline">
          {copied === "text" ? "Copied ✓" : copied === "link" ? "Link copied ✓" : "Copy message"}
        </button>
      </div>
      <p className="text-xs text-muted">LinkedIn, X and Facebook only post the link and text. Download the flyer and attach it to your post, or use “Share flyer” on your phone to send the image straight to any app.</p>
    </Card>
  );
}
