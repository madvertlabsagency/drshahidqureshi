/** Opens a WhatsApp chat with the lead (wa.me), optionally with a prefilled message. */
export function WaIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
      <path d="M16.04 3C9.4 3 4 8.33 4 14.9c0 2.33.69 4.6 1.98 6.53L4 29l7.8-1.98a12.2 12.2 0 0 0 4.24.76C22.67 27.78 28 22.45 28 15.88 28 9.3 22.67 3 16.04 3Zm0 22.5c-1.32 0-2.62-.25-3.84-.74l-.55-.22-4.63 1.18 1.2-4.47-.36-.57a9.8 9.8 0 0 1-1.6-5.38c0-5.4 4.4-9.8 9.8-9.8 5.4 0 9.78 4.62 9.78 10.02 0 5.4-4.4 9.98-9.8 9.98Zm5.38-7.33c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47s1.06 2.87 1.21 3.07c.15.2 2.09 3.2 5.07 4.48.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function WaButton({ digits, text, label, compact }: { digits?: string | null; text?: string; label?: string; compact?: boolean }) {
  if (!digits) return null;
  const href = `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
  return (
    <a className={compact ? "crm-wa-btn compact" : "crm-wa-btn"} href={href} target="_blank" rel="noreferrer" title="Open WhatsApp chat">
      <WaIcon size={compact ? 15 : 16} />
      {!compact && <span>{label || "WhatsApp"}</span>}
    </a>
  );
}
