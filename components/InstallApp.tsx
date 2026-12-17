"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Registers the service worker that lets browsers offer to install the portal. */
export function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}

const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M12 8v6m0 0-2.5-2.5M12 14l2.5-2.5" />
    </svg>
  );
}

/** "Install app" button: installs in one tap where the browser allows it, otherwise shows how to add it to the home screen. */
export function InstallButton({ className = "" }: { className?: string }) {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(true); // hidden until we know
  const [help, setHelp] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInstalled(isStandalone());
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setEvt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  async function install() {
    if (!evt) return setHelp(true);
    await evt.prompt();
    const r = await evt.userChoice;
    if (r.outcome === "accepted") setInstalled(true);
    setEvt(null);
  }

  return (
    <>
      <button type="button" onClick={install} className={className}>
        <PhoneIcon /> Install app
      </button>
      <Modal open={help} title="Add MSVA to your home screen" onClose={() => setHelp(false)}>
        <div className="space-y-4 text-muted">
          {ios ? (
            <ol className="list-decimal space-y-2 pl-5">
              <li>Open this page in <strong className="text-ink">Safari</strong>.</li>
              <li>Tap the <strong className="text-ink">Share</strong> button (the square with an arrow).</li>
              <li>Scroll down and tap <strong className="text-ink">Add to Home Screen</strong>, then <strong className="text-ink">Add</strong>.</li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-2 pl-5">
              <li>Open the browser menu (<strong className="text-ink">⋮</strong> or the address bar&apos;s install icon).</li>
              <li>Choose <strong className="text-ink">Install app</strong> or <strong className="text-ink">Add to Home screen</strong>.</li>
              <li>Confirm. MSVA then opens like an app from your home screen or desktop.</li>
            </ol>
          )}
          <p className="text-sm">If you do not see the option, make sure you are using Chrome, Edge or Safari, and not a private window.</p>
          <div className="flex justify-end">
            <button type="button" onClick={() => setHelp(false)} className="min-h-11 rounded-full bg-accent-bright px-6 font-semibold text-on-accent">Got it</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
