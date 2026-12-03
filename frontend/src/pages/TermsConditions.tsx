import { Link } from "react-router-dom";

const GITHUB_URL = "https://github.com/mahfuz0712/XMR-Lab";

export default function TermsConditions() {
  return (
    <main className="container legal-page">
      <header className="legal-header">
        <div className="section-label">
          <span />
          LEGAL / TERMS
        </div>
        <h1>
          Terms &amp; <span className="cyan">conditions.</span>
        </h1>
        <p>Last updated: December 3, 2026</p>
      </header>

      <div className="legal-content">
        <p>
          These Terms &amp; Conditions ("Terms") apply to your use of the XMR
          Lab website, account features, device-registration service, and
          related software (together, the "Services"). By using the Services,
          you agree to these Terms. If you do not agree, do not use them.
        </p>

        <section>
          <h2>Using the Services</h2>
          <p>
            You must provide accurate information when creating an account or
            registering a device, keep your sign-in credentials secure, and use
            the Services only as permitted by applicable law. You are
            responsible for activity carried out through your account.
          </p>
          <p>
            Use XMR Lab and any connected device only on devices, networks, and
            systems you own or are authorized to use. Do not use the Services
            to violate another person's rights, interfere with service
            operation, or access systems without authorization.
          </p>
        </section>

        <section>
          <h2>Accounts and Google sign-in</h2>
          <p>
            Some features require a Google-authenticated account. Your use of
            Google sign-in is also subject to Google's terms and policies. You
            may sign out at any time; signing out removes the saved session
            token from that browser but does not itself delete your account or
            submitted records.
          </p>
        </section>

        <section>
          <h2>Device registration and payments</h2>
          <p>
            Device registrations are subject to review. The current
            registration flow displays an activation fee of BDT 400 and asks
            you to submit a bKash transaction ID. Submitting a registration
            does not guarantee approval; administrators review the submitted
            details and transaction reference.
          </p>
          <p>
            Payments are made through bKash, not processed by the website. We
            do not request your bKash password or PIN. Check the current
            instructions and amount before paying, and keep your transaction
            details private. Any payment or refund questions should be raised
            with the project maintainers before payment.
          </p>
        </section>

        <section>
          <h2>Availability and compatibility</h2>
          <p>
            The Services and software are provided on an "as available" basis.
            We do not guarantee uninterrupted access, error-free operation, or
            compatibility with every Android device, USB adapter, kernel, or
            network configuration. Features and requirements may change
            between releases.
          </p>
        </section>

        <section>
          <h2>Software and intellectual property</h2>
          <p>
            XMR Lab is an open-source project. Software components are provided
            under the licenses included with their respective source code.
            Third-party names, services, and marks belong to their respective
            owners. These Terms do not replace or override an applicable
            open-source license.
          </p>
        </section>

        <section>
          <h2>Suspension and changes</h2>
          <p>
            We may restrict or suspend access when reasonably needed to protect
            the Services, users, or comply with law. We may update these Terms
            as the Services change. Continued use after an update means you
            accept the revised Terms; if you disagree, stop using the Services.
          </p>
        </section>

        <section>
          <h2>Disclaimer and liability</h2>
          <p>
            To the extent permitted by applicable law, the Services are
            provided without warranties of any kind. We are not responsible for
            indirect or consequential loss arising from use of the Services.
            Nothing in these Terms limits liability that cannot legally be
            limited.
          </p>
        </section>

        <section>
          <h2>Contact</h2>
          <p>
            For questions about these Terms, contact the project maintainers
            through the{" "}
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              XMR Lab GitHub repository
            </a>
            . Avoid sharing personal, account, or payment information in a
            public issue.
          </p>
        </section>

        <div className="legal-footer-link">
          Read our <Link to="/privacy-policy">Privacy Policy</Link>.
        </div>
      </div>
    </main>
  );
}
