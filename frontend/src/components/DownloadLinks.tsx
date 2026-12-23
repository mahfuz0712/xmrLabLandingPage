import { useEffect, useState, type ReactNode } from "react";
import { RELEASES_URL } from "@/lib/site";
import Loading from "@/components/Loading";

const REPO_API =
  "https://api.github.com/repos/mahfuz0712/XMR-Lab/releases?per_page=100";

// Only accept tags like 1.0.0, 1.2.3, 10.20.30
// Tags like v1.0.0, latest, beta, etc. are ignored.
const VERSION_TAG = /^\d+\.\d+\.\d+$/;

type ReleaseAsset = {
  name: string;
  browser_download_url?: string;
};

type GitHubRelease = {
  draft: boolean;
  prerelease: boolean;
  tag_name: string;
  assets?: ReleaseAsset[];
};

type ReleaseWithApk = GitHubRelease & {
  apk: ReleaseAsset;
};

type ReleaseStatus = "loading" | "ready" | "empty" | "error";

type DownloadLinkProps = {
  className?: string;
  children: ReactNode;
  fallback?: string;
};

function compareVersions(a: string, b: string) {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);

  for (let i = 0; i < 3; i++) {
    if (left[i] !== right[i]) {
      return left[i] - right[i];
    }
  }

  return 0;
}

function useLatestApk() {
  const [release, setRelease] = useState<ReleaseWithApk | null>(null);
  const [status, setStatus] = useState<ReleaseStatus>("loading");

  useEffect(() => {
    let active = true;

    fetch(REPO_API, {
      headers: {
        Accept: "application/vnd.github+json",
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`GitHub API returned ${response.status}`);
        }

        return response.json();
      })
      .then((data: GitHubRelease[]) => {
        const candidates = data
          .filter(
            (item) =>
              !item.draft &&
              !item.prerelease &&
              VERSION_TAG.test(item.tag_name || ""),
          )
          .map((item) => ({
            ...item,
            apk: (item.assets || []).find((asset) =>
              /\.apk$/i.test(asset.name || ""),
            ),
          }))
          .filter(
            (item): item is ReleaseWithApk =>
              Boolean(item.apk?.browser_download_url),
          )
          .sort((a, b) => compareVersions(b.tag_name, a.tag_name));

        if (active) {
          setRelease(candidates[0] || null);
          setStatus(candidates.length ? "ready" : "empty");
        }
      })
      .catch(() => {
        if (active) {
          setStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return { release, status };
}

export function DownloadLink({
  className = "button button-primary",
  children,
  fallback = RELEASES_URL,
}: DownloadLinkProps) {
  const { release, status } = useLatestApk();

  if (status === "loading") {
    return (
      <a
        className={className}
        href={RELEASES_URL}
        target="_blank"
        rel="noreferrer"
      >
        <Loading inline label="Checking latest release..." />
      </a>
    );
  }

  if (release?.apk?.browser_download_url) {
    return (
      <a className={className} href={release.apk.browser_download_url} download>
        {children}
      </a>
    );
  }

  return (
    <a className={className} href={fallback} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function LatestReleaseInfo() {
  const { release, status } = useLatestApk();

  if (status === "loading") {
    return <Loading inline label="Checking latest version..." />;
  }

  if (release) {
    return (
      <span className="release-version">
        LATEST VERSION <b>{release.tag_name}</b>
      </span>
    );
  }

  return (
    <span className="release-version">LATEST APK: CHECK GITHUB RELEASES</span>
  );
}
