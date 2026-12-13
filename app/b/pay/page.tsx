import { redirect } from "next/navigation";

/** Old funnel B pay URL: keep links that were already sent working. */
export default async function OldPay({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  redirect(sp.order ? `/pay?order=${encodeURIComponent(sp.order)}` : "/b");
}
