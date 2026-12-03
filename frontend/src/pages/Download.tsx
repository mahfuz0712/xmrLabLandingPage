import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { DownloadLink } from "@/components/DownloadLinks";
import SectionLabel from "@/components/SectionLabel";
import { RELEASES_URL } from "@/lib/site";

export default function Download() {
  return (
    <section className="section container" id="download">
      <div className="download-panel">
        <div className="download-grid-bg" />

        <div className="download-copy">
          <SectionLabel>GET STARTED / 003</SectionLabel>
          <h2>
            Your lab.
            <br />
            <span className="cyan">Your device.</span>
          </h2>
          <p>
            Ready to explore? Get the latest available build from the project's
            GitHub Releases page.
          </p>

          <DownloadLink>
            <ArrowDownToLine size={17} />
            Download latest APK
            <ArrowUpRight size={15} />
          </DownloadLink>

          <small className="download-note">
            Check release notes and device requirements before installing.
          </small>
        </div>

        <div className="download-side">
          <div className="download-icon">
            <ArrowDownToLine size={28} />
          </div>
          <span className="download-kicker">LATEST RELEASE</span>
          <strong>Get XMR Lab</strong>
          <p>APK releases and build information are hosted on GitHub.</p>
          <a href={RELEASES_URL} target="_blank" rel="noreferrer">
            OPEN RELEASES <ArrowUpRight size={14} />
          </a>
          <div className="release-status">
            <i /> GITHUB RELEASES
          </div>
        </div>
      </div>
    </section>
  );
}
