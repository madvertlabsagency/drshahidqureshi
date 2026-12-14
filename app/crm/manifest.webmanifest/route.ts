/** Web app manifest for the installable CRM (scope /crm/). */
export const dynamic = "force-static";

export function GET() {
  const manifest = {
    name: "GCE Leads CRM",
    short_name: "GCE CRM",
    description: "Leads, pipeline and payments for GCE Batch 10",
    id: "/crm",
    start_url: "/crm",
    scope: "/crm",
    display: "standalone",
    orientation: "portrait",
    background_color: "#003d2b",
    theme_color: "#003d2b",
    icons: [
      { src: "/crm-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/crm-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/crm-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Pipeline", url: "/crm/pipeline" },
      { name: "Receipts to verify", url: "/crm?seg=verify" },
    ],
  };
  return new Response(JSON.stringify(manifest), { headers: { "content-type": "application/manifest+json" } });
}
