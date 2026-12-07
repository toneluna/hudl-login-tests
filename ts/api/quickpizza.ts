// QuickPizza is Grafana's public demo app, built for test practice.
// The token below is the demo token from QuickPizza's own k6 examples, not a secret.
// Both values can be overridden with environment variables.
export const QUICKPIZZA_URL = process.env.QUICKPIZZA_URL ?? 'https://quickpizza.grafana.com';
export const QUICKPIZZA_TOKEN = process.env.QUICKPIZZA_TOKEN ?? 'abcdef0123456789';