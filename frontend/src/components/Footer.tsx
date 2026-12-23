import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { GITHUB_URL, RELEASES_URL } from "@/lib/site";
import banglaQRLogo from "@/assets/banglaQRLogo.png";
import bkashLogo from "@/assets/bkashLogo.jpg";
import githubLogo from "@/assets/githubLogo.png";
import upayLogo from "@/assets/upayLogo.png";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main container">
        <div className="footer-identity">
          <Link to="/" className="brand">
            <img
              src="/logo.png"
              alt="XMR Electronics Ltd"
              className="brand-logo"
            />
            <span>
              XMR<span className="cyan"> LAB</span>
              <small>ANDROID LINUX ENVIRONMENT</small>
            </span>
          </Link>

          <p>
            Linux, in your pocket.
            <br />
            Built for curiosity and exploration.
          </p>
        </div>

        <div className="footer-links-store">
          <nav className="footer-links" aria-label="Footer navigation">
            <Link to="/docs">Documentation</Link>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms-conditions">Terms &amp; Conditions</Link>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub <ArrowUpRight size={12} />
            </a>
            <a href={RELEASES_URL} target="_blank" rel="noreferrer">
              Releases <ArrowUpRight size={12} />
            </a>
          </nav>

          <div className="footer-store-badges">
            <a
              className="footer-store-link"
              href="https://zappsstore-frontend.onrender.com/app/6b268133a6ac7f8fdcbb7f34"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="/zapps-store-badge.svg"
                alt="Get it on zApps Store"
                className="footer-store-badge"
              />
            </a>
            <a
              className="footer-store-link footer-github-badge"
              href={RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get it from GitHub"
            >
              <img src={githubLogo} alt="" className="footer-github-logo" />
              <span>
                <small>GET IT FROM</small>
                <strong>GitHub</strong>
              </span>
            </a>
          </div>
        </div>
      </div>

      <div className="footer-bottom container">
        <span>© {new Date().getFullYear()} XMR LAB. OPEN-SOURCE PROJECT.</span>
        <span>
          DESIGNED IN THE MUX INTERFACE LANGUAGE <i />
        </span>
      </div>

      <div className="footer-payments container">
        <span className="footer-payment-heading">We receive payment from</span>
        <div className="footer-payment-options">
          <span className="footer-payment-method">
            <img src={bkashLogo} alt="" />
            <span>bKash</span>
          </span>
          <span className="footer-payment-method">
            <img src={banglaQRLogo} alt="" className="footer-bangla-qr-logo" />
            <span>Bangla QR</span>
          </span>
          <span className="footer-payment-method footer-payment-upay">
            <img src={upayLogo} alt="" />
            <span>
              Upay <small>Coming soon</small>
            </span>
          </span>
        </div>
      </div>
    </footer>
  );
}
