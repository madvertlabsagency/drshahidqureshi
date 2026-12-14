"use client";
import { useEffect, useState } from "react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const b64 = (s: string) => {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

/** "Install app" + "Turn on alerts" buttons in the CRM top bar. */
export function AppControls() {
  const [installEvt, setInstallEvt] = useState<BIP | null>(null);
  const [standalone, setStandalone] = useState(true);
  const [ios, setIos] = useState(false);
  const [push, setPush] = useState<"unsupported" | "off" | "on" | "busy" | "denied">("unsupported");
  const [hint, setHint] = useState("");

  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onBip = (e: Event) => { e.preventDefault(); setInstallEvt(e as BIP); };
    window.addEventListener("beforeinstallprompt", onBip);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/crm/sw.js", { scope: "/crm" }).then(async (reg) => {
        if (!("PushManager" in window) || !("Notification" in window)) return;
        if (Notification.permission === "denied") return setPush("denied");
        const sub = await reg.pushManager.getSubscription();
        setPush(sub ? "on" : "off");
      }).catch(() => {});
    }
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  const install = async () => {
    if (installEvt) { await installEvt.prompt(); setInstallEvt(null); return; }
    setHint(ios ? "iPhone: tap Share ⬆︎ then “Add to Home Screen”." : "Use your browser menu → “Install app” / “Add to Home screen”.");
  };

  const enablePush = async () => {
    try {
      setPush("busy");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setPush(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.ready;
      const { publicKey } = await (await fetch("/api/crm/push")).json();
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) }));
      const label = `${/android/i.test(navigator.userAgent) ? "Android" : ios ? "iPhone" : "Desktop"} · ${new Date().toLocaleDateString()}`;
      await fetch("/api/crm/push", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sub: sub.toJSON(), label }) });
      await fetch("/api/crm/push", { method: "PUT" });
      setPush("on");
    } catch {
      setPush("off");
      setHint(ios && !standalone ? "On iPhone, install the app to the Home Screen first, then turn on alerts from the app." : "Couldn't turn on alerts on this device.");
    }
  };

  return (
    <div className="crm-appctl">
      {!standalone && <button type="button" className="crm-btn gold" onClick={install}>⤓ Install app</button>}
      {push === "off" && <button type="button" className="crm-btn glass" onClick={enablePush}>🔔 Turn on alerts</button>}
      {push === "busy" && <button type="button" className="crm-btn glass" disabled>…</button>}
      {push === "on" && <span className="crm-alerts-on">🔔 Alerts on</span>}
      {push === "denied" && <span className="crm-alerts-on off">Alerts blocked in browser settings</span>}
      {push === "unsupported" && ios && !standalone && <span className="crm-alerts-on off">Install to get alerts</span>}
      {hint && <p className="crm-hint" onClick={() => setHint("")}>{hint}</p>}
    </div>
  );
}
