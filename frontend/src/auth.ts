/**
 * Demo authentication.
 *
 * IntelliMaint is a prototype with no real user database or identity provider.
 * The login page accepts ANY non-empty email + password and stores a local
 * session marker so the demo can start on a login screen. This is NOT security:
 * every page and API endpoint remains accessible to anyone who reaches the app.
 */
const SESSION_KEY = 'intellimaint-demo-session'

export interface DemoSession {
  email: string
  name: string
  loginAt: string
}

export function getDemoSession(): DemoSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DemoSession
    if (!parsed || typeof parsed.email !== 'string' || !parsed.email) return null
    return parsed
  } catch {
    return null
  }
}

export function createDemoSession(email: string): DemoSession {
  const name = email
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim() || 'Demo Engineer'

  const session: DemoSession = {
    email: email.trim(),
    name,
    loginAt: new Date().toISOString(),
  }

  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    /* storage may be unavailable in private mode; session still works in memory */
  }

  return session
}

export function clearDemoSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}
