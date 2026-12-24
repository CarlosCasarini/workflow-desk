import { z } from "zod";

export const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(120),
  organizationName: z.string().trim().min(2, "Enter your company name.").max(120),
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Use at most 72 characters."),
});

/** What a Server Action returns to the form after it runs. */
export type AuthFormState = {
  error?: string;
  message?: string;
  /** Sign-up refused because of the address: the form offers the demo. */
  signUpClosed?: boolean;
  fieldErrors?: Partial<Record<string, string[]>>;
  values?: Record<string, string>;
};
