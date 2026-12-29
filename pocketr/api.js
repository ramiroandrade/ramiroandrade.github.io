const SESSION = "pocketr.session";
const PROJECT = "pocketr.project";
const PAGE = 1000;

/** An error whose message can be shown as is. */
export class ApiError extends Error {
  constructor(message, { signedOut = false } = {}) { super(message); this.signedOut = signedOut; }
}

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const getSession = () => read(SESSION);
export const isSignedIn = () => Boolean(getSession());
/** The last project and email used, to fill in the sign-in page. */
export const lastProject = () => read(PROJECT) ?? {};
export const signOut = () => localStorage.removeItem(SESSION);

export async function signIn({ url, key, email, password }) {
  let base;
  try { base = new URL(url.trim()).origin; } catch { throw new ApiError("That project URL isn't valid. It looks like https://abcd.supabase.co"); }
  const project = { url: base, key: key.trim(), email: email.trim() };
  if (isSecretKey(project.key)) throw new ApiError("That's a secret key, which bypasses all protection. Use the publishable (or anon) key instead.");
  const response = await send(`${base}/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { apikey: project.key }, body: { email: project.email, password },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError({
      invalid_credentials: "Wrong email or password.",
      email_not_confirmed: "This user's email isn't confirmed yet in Supabase.",
    }[body.error_code] ?? (response.status === 401 ? "Supabase rejected the publishable key." : `Sign-in failed (error ${response.status}).`));
  }
  localStorage.setItem(PROJECT, JSON.stringify(project));
  store(project, body);
}

/** Every row of a table that matches, however many there are. */
export async function all(table, params, order) {
  const rows = [];
  for (;;) {
    const page = await get(table, { ...params, order, limit: PAGE, offset: rows.length });
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

export async function get(table, params) {
  return (await rest(`${table}?${new URLSearchParams(params)}`, {})).json();
}

export const upsert = (table, key, row) => rest(`${table}?on_conflict=user_id,${key}`, {
  method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: row,
});

async function rest(path, options) {
  let session = await freshSession();
  const attempt = () => send(`${session.url}/rest/v1/${path}`, {
    ...options, headers: { ...options.headers, apikey: session.key, Authorization: `Bearer ${session.access}` },
  });
  let response = await attempt();
  if (response.status === 401) {
    session = await freshSession(session.access);
    response = await attempt();
  }
  if (response.ok) return response;
  const detail = await response.text();
  if (response.status === 404 || /PGRST204|42703/.test(detail)) throw new ApiError("Supabase needs the latest setup. Run schema.sql in its SQL Editor, then refresh.");
  throw new ApiError(`Something went wrong in Supabase (error ${response.status}).`);
}

/** Renews the session when it's expiring or was rejected. The lock stops two tabs using up the same refresh token. */
function freshSession(rejected) {
  return navigator.locks.request("pocketr-session", async () => {
    const session = getSession();
    if (!session) throw new ApiError("Sign in to continue.", { signedOut: true });
    if (session.access !== rejected && session.expiresAt > Date.now() + 60_000) return session;
    const response = await send(`${session.url}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST", headers: { apikey: session.key }, body: { refresh_token: session.refresh },
    });
    if ([400, 401, 403].includes(response.status)) {
      signOut();
      throw new ApiError("Your session ended. Sign in again.", { signedOut: true });
    }
    if (!response.ok) throw new ApiError("Supabase isn't responding. Try again in a moment.");
    return store(session, await response.json());
  });
}

function store({ url, key }, body) {
  const session = { url, key, access: body.access_token, refresh: body.refresh_token, expiresAt: Date.now() + body.expires_in * 1000 };
  localStorage.setItem(SESSION, JSON.stringify(session));
  return session;
}

async function send(url, { method = "GET", headers, body }) {
  try {
    return await fetch(url, {
      method, headers: { ...headers, ...(body && { "Content-Type": "application/json" }) },
      body: body && JSON.stringify(body), signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError("Couldn't reach Supabase. Check your connection.");
  }
}

function isSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  try { return atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")).includes("service_role"); } catch { return false; }
}
