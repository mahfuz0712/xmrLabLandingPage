import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { xmrIdSignUp } from "../services/authService";
import { errorMessage, useStatusModal } from "@/contexts/statusModalContext";
import Loading from "@/components/Loading";

export default function SignUp() {
  const navigate = useNavigate();
  const { showError } = useStatusModal();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [recoveryPhone, setRecoveryPhone] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [country, setCountry] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { email: pendingEmail } = await xmrIdSignUp({
        name,
        email,
        password,
        phone,
        recoveryPhone,
        recoveryEmail,
        homeAddress,
        country,
        billingAddress,
      });
      // No XMR ID exists yet -- the account isn't created until the OTP
      // below is verified -- so verification is keyed off the email.
      navigate(`/verify-email?identifier=${encodeURIComponent(pendingEmail)}`);
    } catch (err) {
      // Shows the real NexusError message from the backend (e.g. "An
      // account with this email already exists") -- never a canned string.
      showError(errorMessage(err, "Could not sign up"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container account-page">
      <div className="account-card login-card">
        <div className="section-label">
          <span />
          ACCOUNT
        </div>
        <h1>Create your XMR ID</h1>
        <p className="muted-heading">
          Prefer not to use Google? Create an XMR ID instead -- an email and
          password account for the website and the XMR Lab app.
        </p>

        <form className="account-form" onSubmit={handleSubmit}>
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="At least 8 characters"
            />
          </label>
          <label>
            Phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional" />
          </label>
          <label>
            Recovery email
            <input
              type="email"
              value={recoveryEmail}
              onChange={(e) => setRecoveryEmail(e.target.value)}
              placeholder="Optional -- used for password reset codes"
            />
          </label>
          <label>
            Recovery phone
            <input
              value={recoveryPhone}
              onChange={(e) => setRecoveryPhone(e.target.value)}
              placeholder="Optional -- SMS recovery isn't available yet"
            />
          </label>
          <label>
            Home address
            <input value={homeAddress} onChange={(e) => setHomeAddress(e.target.value)} placeholder="Optional" />
          </label>
          <label>
            Country
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Optional" />
          </label>
          <label>
            Billing address
            <input
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
              placeholder="Optional -- defaults to home address if left blank"
            />
          </label>

          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? (
                <Loading inline label="Creating account..." />
              ) : (
                "Create XMR ID"
              )}
            </button>
          </div>
        </form>

        <p className="muted-heading">
          Already have an XMR ID? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </section>
  );
}
