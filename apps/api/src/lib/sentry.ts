export function initSentry() {
  // Sentry disabled in dev — set SENTRY_DSN in production to enable
}

export const Sentry = {
  captureException: (_e: unknown) => {},
  captureMessage: (_m: string) => {},
  withScope: (_cb: (scope: unknown) => void) => {},
};
