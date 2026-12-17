"use client";

import { useEffect, useState } from "react";
import { useOnline } from "@/lib/offline";

/** A slim notice across the top while the connection is down, and a short "back online" confirmation after. */
export function OfflineBanner() {
  const online = useOnline();
  const [wasOffline, setWasOffline] = useState(false);
  const [back, setBack] = useState(false);

  useEffect(() => {
    if (!online) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWasOffline(true);
      setBack(false);
    } else if (wasOffline) {
      setBack(true);
      const t = setTimeout(() => {
        setBack(false);
        setWasOffline(false);
      }, 3500);
      return () => clearTimeout(t);
    }
  }, [online, wasOffline]);

  if (online && !back) return null;
  return (
    <div role="status" aria-live="polite" className={`fixed inset-x-0 top-0 z-[60] px-4 py-2 text-center text-sm font-semibold ${online ? "bg-ok text-white" : "bg-accent-bright text-on-accent"}`}>
      {online ? "You are back online. Your work is being saved." : "You are offline. What you have typed is kept on this device and your video position is saved when you reconnect."}
    </div>
  );
}
