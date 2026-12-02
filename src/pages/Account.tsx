import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { updateMe } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function Account() {
  const { user, refresh, signOut } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [profilePic, setProfilePic] = useState(user?.profilePic || "");
  const [address, setAddress] = useState(user?.address || "");
  const [country, setCountry] = useState(user?.country || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await updateMe({ name, profilePic, address, country });
      await refresh();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-grid">
        <div className="account-card">
          <div className="section-label">
            <span />
            MY ACCOUNT
          </div>
          <h1>Your profile</h1>

          <div className="profile-summary">
            {profilePic ? (
              <img src={profilePic} alt="" className="profile-pic" />
            ) : (
              <div className="profile-pic profile-pic-placeholder">
                {(name || user.email)[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <div className="profile-email">{user.email}</div>
              {user.isAdmin && <span className="badge badge-admin">Admin</span>}
            </div>
          </div>

          <form className="account-form" onSubmit={handleSave}>
            <label>
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </label>
            <label>
              Profile picture URL
              <input
                value={profilePic}
                onChange={(e) => setProfilePic(e.target.value)}
                placeholder="https://..."
              />
            </label>
            <label>
              Address
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" />
            </label>
            <label>
              Country
              <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" />
            </label>

            {error && <p className="form-error">{error}</p>}
            {saved && <p className="form-success">Saved.</p>}

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
              <button type="button" className="btn-ghost" onClick={signOut}>
                Sign out
              </button>
            </div>
          </form>
        </div>

        <div className="account-card account-side">
          <div className="section-label">
            <span />
            DEVICES
          </div>
          <h2>My devices</h2>
          <p className="muted-heading">
            Register the tablet or phone you want to run XMR Lab on, and
            track its activation status.
          </p>
          <Link to="/devices" className="btn-primary btn-block">
            Go to My Devices
          </Link>
          {user.isAdmin && (
            <Link to="/admin" className="btn-ghost btn-block">
              Admin dashboard
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
