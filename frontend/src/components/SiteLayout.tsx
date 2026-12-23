import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Github,
  Menu,
  UserCircle2,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/authContext";
import { GITHUB_URL, RELEASES_URL } from "@/lib/site";
import banglaQRLogo from "@/assets/banglaQRLogo.png";
import bkashLogo from "@/assets/bkashLogo.jpg";
import githubLogo from "@/assets/githubLogo.png";
import upayLogo from "@/assets/upayLogo.png";

function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const close = () => setOpen(false);
  const { user } = useAuth();

  return (
    <header className="site-header">
      <div className="container nav-wrap">
        <Link to="/" className="brand" onClick={close}>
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

        <button
          className="mobile-toggle"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>

        <nav className={open ? "nav-links open" : "nav-links"}>
          <a
            href={location.pathname === "/" ? "#features" : "/#features"}
            onClick={close}
          >
            Features
          </a>
          <a
            href={location.pathname === "/" ? "#screenshots" : "/#screenshots"}
            onClick={close}
          >
            Screenshots
          </a>
          <NavLink to="/docs" onClick={close}>
            Documentation
          </NavLink>
          <NavLink to={user ? "/account" : "/login"} onClick={close} className="nav-account">
            <UserCircle2 size={15} /> {user ? "My Account" : "Sign in"}
          </NavLink>
          <a
            className="nav-github"
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            onClick={close}
          >
            <Github size={15} /> GitHub <ArrowUpRight size={13} />
          </a>
          <a
            className="nav-download"
            href={RELEASES_URL}
            target="_blank"
            rel="noreferrer"
            onClick={close}
          >
            <ArrowDownToLine size={15} /> Download
          </a>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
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

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} XMR LAB. OPEN-SOURCE PROJECT.</span>
        <span>
          DESIGNED IN THE MUX INTERFACE LANGUAGE <i />
        </span>
      </div>

      <div className="container footer-payments">
        <span className="footer-payment-heading">
          We receive payment from
        </span>
        <div className="footer-payment-options">
          <span className="footer-payment-method">
            <img src={bkashLogo} alt="" />
            <span>bKash</span>
          </span>
          <span className="footer-payment-method">
            <img
              src={banglaQRLogo}
              alt=""
              className="footer-bangla-qr-logo"
            />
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


export default function SiteLayout() {
  return (
    <>
      <Header />
      <div className="app-content">
        <Outlet />
      </div>
      <Footer />
    </>
  );
}
