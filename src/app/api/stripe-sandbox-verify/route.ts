// Isolated, read-only sandbox diagnostic. Never merge this temporary route into main.
import { connection } from 'next/server';

const accountId = 'acct_1SKhniFUz2rceq3x';
const oneTime = 'price_1UrIbAFUz2rceq3xFeJygpL1';
const monthly = 'price_1UrIbRFUz2rceq3x8hIQMHAR';
const configId = 'pmc_1UrIdaFUz2rceq3xom7fkmYe';
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
type Data = Record<string, unknown>;
const obj = (x: unknown): Data => x && typeof x === 'object' && !Array.isArray(x) ? x as Data : {};
const priceMatches = (p: Data, id: string, cents: number, recurring: boolean) => p.object === 'price' && p.id === id && p.active === true && p.livemode === false && p.currency === 'usd' && p.unit_amount === cents && p.billing_scheme === 'per_unit' && (recurring ? p.type === 'recurring' && obj(p.recurring).interval === 'month' && obj(p.recurring).interval_count === 1 && obj(p.recurring).usage_type === 'licensed' : p.type === 'one_time' && p.recurring === null);
const enabled = (x: unknown) => obj(x).available === true && obj(obj(x).display_preference).value === 'on';

export async function GET() {
  await connection();
  if (process.env.VERCEL_ENV !== 'preview' || process.env.VERCEL_GIT_COMMIT_REF !== 'test/virtual-office-stripe-sandbox') return new Response('Not found', { status: 404, headers });
  const key = process.env.PRIME1_STRIPE_SANDBOX_KEY || '';
  if (!/^(sk|rk)_test_[A-Za-z0-9_]{16,}$/.test(key)) return Response.json({ connected: false, error: 'Test-only key missing' }, { status: 503, headers });
  async function read(path: string) {
    try {
      const r = await fetch('https://api.stripe.com/v1/' + path, { method: 'GET', headers: { Authorization: 'Bearer ' + key }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20000) });
      return { status: r.status, value: r.ok ? obj(await r.json()) : {} };
    } catch { return { status: 0, value: {} }; }
  }
  const [a, o, m, c] = await Promise.all([read('account'), read('prices/' + oneTime), read('prices/' + monthly), read('payment_method_configurations/' + configId)]);
  const checks = { sandboxAccount: a.value.object === 'account' && a.value.id === accountId, onboarding149: priceMatches(o.value, oneTime, 14900, false), monthly59: priceMatches(m.value, monthly, 5900, true), dedicatedConfiguration: c.value.id === configId && c.value.active === true && c.value.is_default === false && c.value.livemode === false, cards: enabled(c.value.card), ach: enabled(c.value.us_bank_account) };
  const connected = Object.values(checks).every(Boolean);
  return Response.json({ connected, mode: 'Stripe sandbox only', checks, http: { account: a.status, onboarding: o.status, monthly: m.status, paymentMethods: c.status }, liveCollectionsEnabled: false, chargesCreated: 0 }, { status: connected ? 200 : 503, headers });
}
