"use server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/crm/auth";
import { changeStage } from "@/lib/crm/stage";

/** Called by the pipeline board when a card is dropped on another column. */
export async function moveLead(id: number, stage: string) {
  if (!(await isAdmin())) return { ok: false };
  const ok = await changeStage(Number(id), String(stage));
  revalidatePath("/crm");
  revalidatePath("/crm/pipeline");
  return { ok };
}
