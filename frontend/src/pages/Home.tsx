import {
  ArrowDownToLine,
  ArrowUpRight,
  ChevronDown,
  Github,
  Terminal,
  Usb,
} from "lucide-react";
import { DownloadLink, LatestReleaseInfo } from "@/components/DownloadLinks";

import SectionLabel from "@/components/SectionLabel";
import { GITHUB_URL } from "@/lib/site";
import Download from "@/pages/Download";
import Features from "@/pages/Features";
import Screenshots from "@/pages/Screenshots";

function Hero() {
  return (
    <section className="hero container">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="pulse-dot" />
          OPEN-SOURCE ANDROID PROJECT
          <span className="eyebrow-line" />
        </div>

        <h1>
          Linux.
          <br />
          <span className="outline-text">Without</span>{" "}
          <span className="cyan">Limits.</span>
        </h1>

        <p className="hero-description">
          A rootless Linux environment for Android, powered by User-Mode Linux.
          Take your command-line workspace wherever you go.
        </p>

        <div className="hero-actions">
          <DownloadLink>
            <ArrowDownToLine size={17} />
            Download APK
            <ArrowUpRight size={15} />
          </DownloadLink>

          <a
            className="button button-ghost"
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
          >
            <Github size={17} />
            Explore source
          </a>
        </div>

        <div className="hero-release">
          <LatestReleaseInfo />
        </div>

        <div className="hero-meta">
          <span>
            <i className="meta-square" /> ROOTLESS BY DESIGN
          </span>
          <span>
            <i className="meta-square" /> UML POWERED
          </span>
          <span>
            <i className="meta-square" /> ANDROID
          </span>
        </div>
      </div>

      <div className="hero-art">
        <div className="art-top">
          <span>SYS / XMR-ENVIRONMENT</span>
          <span className="live">
            <i /> ONLINE CONCEPT
          </span>
        </div>

        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />

        <div className="core-card">
          <div className="core-top">
            <span>XMR // LAB</span>
            <span className="tiny-status">● SYSTEM READY</span>
          </div>
          <div className="core-symbol">
            <span>X</span>
            <div className="symbol-cross" />
          </div>
          <div className="core-title">LINUX ENVIRONMENT</div>
          <div className="core-sub">USER-MODE LINUX / ANDROID</div>
          <div className="core-bars">
            {Array.from({ length: 20 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className="core-bottom">
            <span>SESSION: LOCAL</span>
            <span>MODE: ROOTLESS</span>
          </div>
        </div>

        <div className="float-chip chip-left">
          <Terminal size={15} />
          <span>
            TERMINAL<small>READY</small>
          </span>
        </div>

        <div className="float-chip chip-right">
          <Usb size={15} />
          <span>
            USB LINK<small>SUPPORTED WORKFLOW</small>
          </span>
        </div>

        <div className="art-coordinates">
          23°48' N / 90°24' E
          <br />
          BUILD YOUR OWN LAB
        </div>
        <div className="art-index">XMR_001</div>
      </div>

      <div className="hero-bottom-line">
        <span>01 — INTRODUCTION</span>
        <span>
          SCROLL TO EXPLORE <ChevronDown size={14} />
        </span>
        <span>EST. FOR EXPLORATION</span>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Features />
      <Screenshots />
      <Download />
    </>
  );
}
