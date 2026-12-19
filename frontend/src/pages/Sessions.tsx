import { useEffect, useState } from "react";
import { fetchSessions, revokeSession } from "../services/authService";
import type { SessionInfo } from "../types/sessionDataType";
import { useAuth } from "../contexts/authContext";

function describeUserAgent(ua: string): string {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua) && !/Chrome\//.test(ua)
          ? "Safari"
          : "a browser";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "an unknown OS";
  return `${browser} on ${os}`;
}

export default function Sessions() {
  const { signOutAllDevices } = useAuth();
  const [sessions, setSessions] = useState<SessionInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    try {
      setSessions(await fetchSessions());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sessions");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRevoke(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await revokeSession(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign out that device");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-card">
        <div className="section-label">
          <span />
          SECURITY
        </div>
        <h1>Logged in devices</h1>
        <p className="muted-heading">
          Every browser or app currently signed in to your account. Sign out of
          any device you don't recognize.
        </p>

        {error && <p className="form-error">{error}</p>}

        {sessions === null ? (
          <p className="muted-heading">Loading…</p>
        ) : (
          <ul className="session-list">
            {sessions.map((s) => (
              <li key={s.id} className="session-row">
                <div>
                  <div>
                    {describeUserAgent(s.userAgent)}
                    {s.current && <span className="badge badge-admin session-current">This device</span>}
                  </div>
                  <div className="muted-heading session-meta">
                    {s.ip ? `${s.ip} · ` : ""}
                    Last used {new Date(s.lastUsedAt).toLocaleString()}
                  </div>
                </div>
                {!s.current && (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => handleRevoke(s.id)}
                    disabled={busyId === s.id}
                  >
                    {busyId === s.id ? "Signing out…" : "Sign out"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="form-actions">
          <button type="button" className="btn-ghost" onClick={signOutAllDevices}>
            Sign out of all devices
          </button>
        </div>
      </div>
    </section>
  );
}
