export const fmtDate = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleString("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "-";
