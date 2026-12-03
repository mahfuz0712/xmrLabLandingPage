import { Link } from "react-router-dom";

const GITHUB_URL = "https://github.com/mahfuz0712/XMR-Lab";

export default function PrivacyPolicy() {
  return (
    <main className="container legal-page">
      <header className="legal-header">
        <div className="section-label">
          <span />
          LEGAL / PRIVACY
        </div>
        <h1>
          Privacy <span className="cyan">policy.</span>
        </h1>
        <p>Last updated: December 3, 2026</p>
      </header>

      <div className="legal-content">
        <p>
          This policy explains how XMR Lab ("we", "us", or "our") handles
          information when you use this website, its account and device
          registration features, or sign in to the XMR Lab services.
        </p>

        <section>
          <h2>Information we collect</h2>
          <ul>
            <li>
              <strong>Google sign-in information:</strong> your Google account
              ID, verified email address, name, and profile-picture URL, as
              provided during sign-in.
            </li>
            <li>
              <strong>Profile information:</strong> any name, profile-picture
              URL, address, or country you choose to add to your account.
            </li>
            <li>
              <strong>Device registration information:</strong> the Android
              device ID shown by XMR Lab, device model, build number, and bKash
              transaction ID you submit. We also store the registration
              amount, review status, and any review reason.
            </li>
            <li>
              <strong>Session information:</strong> an authentication token is
              stored in your browser's local storage to keep you signed in.
              The Google sign-in redirect also uses a short-lived cookie to
              validate the sign-in flow.
            </li>
          </ul>
        </section>

        <section>
          <h2>How we use information</h2>
          <p>
            We use this information to authenticate you, operate and protect
            your account, respond to account requests, register devices, and
            review device activation requests and their submitted payment
            references.
          </p>
        </section>

        <section>
          <h2>How information is shared</h2>
          <p>
            Google processes sign-in as part of its authentication service.
            Information is also processed by the hosting and database providers
            needed to operate the website and API. Authorized project
            administrators can view account and device-registration
            information to provide support and review registrations.
          </p>
          <p>
            We do not receive your bKash password or access your bKash account.
            You submit a transaction reference so a registration can be
            reviewed. We do not sell personal information.
          </p>
        </section>

        <section>
          <h2>Storage and retention</h2>
          <p>
            Account and device-registration records are stored by the XMR Lab
            API. We retain information while it is needed to provide the
            service, administer registrations, meet legitimate operational
            needs, or address security and legal requirements. Retention
            periods may depend on the type of record; the service does not
            currently provide a self-service account deletion feature.
          </p>
        </section>

        <section>
          <h2>Your choices and requests</h2>
          <p>
            You can edit the profile fields available in your account and sign
            out to remove the saved session token from that browser. Signing
            out does not delete your server-side account or device records. To
            request access, correction, or deletion of account information,
            contact the project maintainers through the{" "}
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              XMR Lab GitHub repository
            </a>
            . Do not post personal, account, or payment information in a
            public issue.
          </p>
        </section>

        <section>
          <h2>Security and third-party services</h2>
          <p>
            We use reasonable measures intended to protect information, but no
            online service can guarantee absolute security. Google, hosting,
            database, and payment services are governed by their own privacy
            policies when you use them.
          </p>
        </section>

        <section>
          <h2>Changes and contact</h2>
          <p>
            We may update this policy as the service changes. The date at the
            top indicates when it was last revised. For questions or privacy
            requests, contact the project maintainers through the{" "}
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              project repository
            </a>{" "}
            without sharing sensitive information publicly.
          </p>
        </section>

        <div className="legal-footer-link">
          Read our <Link to="/terms-conditions">Terms &amp; Conditions</Link>.
        </div>
      </div>
    </main>
  );
}
