import "server-only";
import { batchOptions, educationLevels, heardFrom, professionalBackgrounds } from "@/content/site";
import { str, type FieldErrors } from "@/lib/server";

/**
 * Extra application questions shared by the funnel A Apply popup and the funnel B Pay popup
 * (both forms must stay identical). Goes to the CRM as `lead.extra` (flat string map).
 */
export function validateApplicant(body: Record<string, unknown>, errors: FieldErrors) {
  const background = str(body.background, 60);
  const extra = {
    city: str(body.city, 80),
    currently: background,
    education: str(body.education, 40),
    whyJoin: str(body.whyJoin, 1000),
    batch: str(body.batch, 20),
    heardFrom: str(body.heardFrom, 60),
  };
  if (extra.city.length < 2) errors.city = "Please enter your city.";
  if (!professionalBackgrounds.includes(background)) errors.background = "Please tell us what you currently do.";
  if (!educationLevels.includes(extra.education)) errors.education = "Please select your highest education.";
  if (extra.whyJoin.length < 5) errors.whyJoin = "Please tell us in a line why you want to join.";
  if (!batchOptions.some((b) => b.value === extra.batch)) errors.batch = "Please choose a batch.";
  if (!heardFrom.includes(extra.heardFrom)) errors.heardFrom = "Please tell us how you heard about us.";
  return { background, extra };
}
