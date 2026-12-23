import { z } from "zod";

export const CLIENT_STATUSES = ["lead", "active", "inactive"] as const;
export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  lead: "Lead",
  active: "Active",
  inactive: "Inactive",
};

export const clientStatusSchema = z.enum(CLIENT_STATUSES, "Choose a valid status.");
export const clientIdSchema = z.uuid();

// Optional text: an empty input is stored as null.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => value || null);

export const clientSchema = z.object({
  name: z.string().trim().min(1, "Enter the client name.").max(200, "Use at most 200 characters."),
  email: optionalText(254).refine(
    (value) => value === null || z.email().safeParse(value).success,
    "Enter a valid email address.",
  ),
  phone: optionalText(40),
  company: optionalText(200),
  status: clientStatusSchema.default("active"),
  notes: optionalText(5000),
});

/** What a client Server Action returns to the form after it runs. */
export type ClientFormState = {
  error?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  values?: Record<string, string>;
};
