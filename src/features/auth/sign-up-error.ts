import type { AuthFormState } from "./schema";

/**
 * Our own messages instead of the provider's, which can reveal that an email is
 * already registered. That case falls into the generic message on purpose.
 */
export function signUpErrorState(
  code: string | undefined,
): Pick<AuthFormState, "error" | "signUpClosed"> {
  switch (code) {
    case "email_address_not_authorized":
      // Without our own email service, Supabase only writes to members of the project. It refuses
      // any other address before looking at anything else, so trying again cannot help.
      return {
        error: "Sign-up is not open to everyone yet. Try the demo instead, no account needed.",
        signUpClosed: true,
      };
    case "weak_password":
      return { error: "Choose a stronger password (at least 8 characters)." };
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return { error: "Too many attempts. Try again in a few minutes." };
    default:
      return { error: "We couldn't create your account. Check your details and try again." };
  }
}
