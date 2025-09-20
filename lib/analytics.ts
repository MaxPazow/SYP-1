export function trackEvent(_name: string, _payload?: Record<string, unknown>) {
  if (process.env.NODE_ENV === "development") {
    console.info("analytics stub", { _name, _payload });
  }
}
