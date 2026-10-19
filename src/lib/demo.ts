/** Disabled by default. Only enable on a separate demonstration deployment. */
export function isDemoMode() { return process.env.DEMO_MODE === "true"; }
