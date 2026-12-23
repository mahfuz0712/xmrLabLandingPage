import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { updateMe } from "../services/authService";
import { useAuth } from "../contexts/authContext";
import TwoFactorPanel from "../components/TwoFactorPanel";
import Loading from "@/components/Loading";

export default function Account() {
  const { user, refresh, signOut } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [profilePic, setProfilePic] = useState(user?.profilePic || "");
  const [address, setAddress] = useState(user?.address || "");
  const [billingAddress, setBillingAddress] = useState(user?.billingAddress || "");
  const [country, setCountry] = useState(user?.country || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [recoveryPhone, setRecoveryPhone] = useState(user?.recoveryPhone || "");
  const [recoveryEmail, setRecoveryEmail] = useState(user?.recoveryEmail || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return <Loading label="Loading your account..." />;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await updateMe({
        name,
        profilePic,
        address,
        billingAddress,
        country,
        phone,
        recoveryPhone,
        recoveryEmail,
      });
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
              {user.xmrId && <div className="muted-heading mono">XMR ID: {user.xmrId}</div>}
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
              Home address
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Home address" />
            </label>
            <label>
              Billing address
              <input
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                placeholder="Billing address"
              />
            </label>
            <label>
              Country
              <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" />
            </label>
            <label>
              Phone
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" />
            </label>
            <label>
              Recovery email
              <input
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="Used for password reset codes"
              />
            </label>
            <label>
              Recovery phone
              <input
                value={recoveryPhone}
                onChange={(e) => setRecoveryPhone(e.target.value)}
                placeholder="SMS recovery isn't available yet"
              />
            </label>

            {error && <p className="form-error">{error}</p>}
            {saved && <p className="form-success">Saved.</p>}

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? <Loading inline label="Saving..." /> : "Save changes"}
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

          <div className="section-label account-side-spacer">
            <span />
            SECURITY
          </div>
          <h2>Two-factor authentication</h2>
          <TwoFactorPanel />

          <h2 className="account-side-spacer">Logged in devices</h2>
          <p className="muted-heading">
            See every device signed in to your account, and sign out of any
            you don't recognize.
          </p>
          <Link to="/sessions" className="btn-ghost btn-block">
            Manage logged in devices
          </Link>
        </div>
      </div>
    </section>
  );
}
