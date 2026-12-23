import "server-only";

/** The shared demo account, or null when this environment has none. */
export function getDemoCredentials() {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  return email && password ? { email, password } : null;
}
