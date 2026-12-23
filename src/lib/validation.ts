import { z } from "zod";

export const idSchema = z.uuid();

/** Optional form text: an empty input is stored as null. */
export function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => value || null);
}

/** Optional form date in "YYYY-MM-DD" format: an empty input is stored as null. */
export const optionalDate = z
  .literal("")
  .transform(() => null)
  .or(z.iso.date("Enter a valid date."));

/** What a Server Action returns to its form after it runs. */
export type FormState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  values?: Record<string, string>;
};
