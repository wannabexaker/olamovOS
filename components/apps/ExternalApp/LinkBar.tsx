import { useEffect, useState } from "react";
import StyledLinkBar from "components/apps/ExternalApp/StyledLinkBar";
import { type Project } from "components/apps/MyProjects/projects";
import { MILLISECONDS_IN_SECOND } from "utils/constants";

type CopyStatus = "" | "Copied" | "Copy failed";

const STATUS_DURATION = 2 * MILLISECONDS_IN_SECOND;

const canUseShareSheet = (): boolean =>
  typeof window !== "undefined" &&
  typeof navigator.share === "function" &&
  window.matchMedia("(pointer: coarse)").matches;

// The project runs in an iframe, so the address bar never shows its URL. This
// bar does, so visitors can take the link with them.
const LinkBar: FC<{ project: Project }> = ({ project: { name, url } }) => {
  const [status, setStatus] = useState<CopyStatus>("");
  const hasShareSheet = canUseShareSheet();
  const copyLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Copied");
    } catch {
      setStatus("Copy failed");
    }
  };
  const shareLink = async (): Promise<void> => {
    try {
      await navigator.share({ title: name, url });
    } catch (error) {
      // AbortError is the visitor closing the share sheet
      if ((error as Error).name !== "AbortError") await copyLink();
    }
  };

  useEffect(() => {
    const timer = status
      ? window.setTimeout(() => setStatus(""), STATUS_DURATION)
      : undefined;

    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <StyledLinkBar>
      <span className="url">{new URL(url).host}</span>
      <button onClick={hasShareSheet ? shareLink : copyLink} type="button">
        <span aria-live="polite">
          {status || (hasShareSheet ? "Share" : "Copy link")}
        </span>
      </button>
      <a
        aria-label={`Open ${name} in a new tab`}
        href={url}
        rel="noopener noreferrer"
        target="_blank"
        title="Open in new tab"
      >
        ↗
      </a>
    </StyledLinkBar>
  );
};

export default LinkBar;
