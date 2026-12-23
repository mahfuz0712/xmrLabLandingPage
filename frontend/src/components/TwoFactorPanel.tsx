import { useState, type FormEvent } from "react";
import { disableTwoFactor, enableTwoFactor, setupTwoFactor } from "../services/authService";
import { useAuth } from "../contexts/authContext";
import Loading from "@/components/Loading";

/**
 * Lets the signed-in user turn TOTP two-factor authentication on or off.
 * Setup is two steps on purpose (generate, then confirm a code) so a user
 * can't lock themselves out by scanning the QR code into the wrong app, or
 * not scanning it at all.
 */
export default function TwoFactorPanel() {
  const { user, refresh } = useAuth();
  const [settingUp, setSettingUp] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [manualSecret, setManualSecret] = useState("");
  const [code, setCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return <Loading label="Loading security settings..." />;

  async function startSetup() {
    setError(null);
    setBusy(true);
    try {
      const { secret, qrDataUrl: qr } = await setupTwoFactor();
      setManualSecret(secret);
      setQrDataUrl(qr);
      setSettingUp(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start 2FA setup");
    } finally {
      setBusy(false);
    }
  }

  async function confirmSetup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { backupCodes: codes } = await enableTwoFactor(code.trim());
      setBackupCodes(codes);
      setSettingUp(false);
      setCode("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect code");
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await disableTwoFactor(code.trim());
      setCode("");
      setBackupCodes(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect code");
    } finally {
      setBusy(false);
    }
  }

  if (backupCodes) {
    return (
      <div>
        <p className="form-success">Two-factor authentication is on.</p>
        <p className="muted-heading">
          Save these one-time backup codes somewhere safe. Each one can be used
          once, instead of your authenticator app, if you lose access to it.
          They won't be shown again.
        </p>
        <ul className="backup-codes">
          {backupCodes.map((c) => (
            <li key={c} className="mono">{c}</li>
          ))}
        </ul>
        <button type="button" className="btn-ghost" onClick={() => setBackupCodes(null)}>
          Done
        </button>
      </div>
    );
  }

  if (settingUp) {
    return (
      <form className="account-form" onSubmit={confirmSetup}>
        <p className="muted-heading">
          Scan this QR code with Google Authenticator, Authy, or any TOTP app,
          then enter the 6-digit code it shows.
        </p>
        {qrDataUrl && (
          <div className="qr-box">
            <img src={qrDataUrl} alt="Two-factor setup QR code" width={200} height={200} />
          </div>
        )}
        <p className="muted-heading">
          Can't scan it? Enter this code manually: <span className="mono">{manualSecret}</span>
        </p>
        <label>
          6-digit code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="123456"
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <Loading inline label="Confirming..." /> : "Enable 2FA"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setSettingUp(false)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  if (user.twoFactorEnabled) {
    return (
      <form className="account-form" onSubmit={handleDisable}>
        <p className="muted-heading">Two-factor authentication is currently on.</p>
        <label>
          Enter a code to turn it off
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={12}
            required
            placeholder="6-digit code or backup code"
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn-ghost" disabled={busy}>
          {busy ? <Loading inline label="Disabling..." /> : "Disable 2FA"}
        </button>
      </form>
    );
  }

  return (
    <div>
      <p className="muted-heading">
        Two-factor authentication is off. Turn it on to require a code from an
        authenticator app every time you sign in.
      </p>
      {error && <p className="form-error">{error}</p>}
      <button type="button" className="btn-primary" onClick={startSetup} disabled={busy}>
        {busy ? (
          <Loading inline label="Starting..." />
        ) : (
          "Enable two-factor authentication"
        )}
      </button>
    </div>
  );
}
