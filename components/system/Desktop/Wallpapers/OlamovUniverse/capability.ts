// Set once a device proved too slow, so later visits skip the live wallpaper
const WEAK_DEVICE_KEY = "olamovUniverse:weak";

const MIN_TEXTURE_SIZE = 4096;
const MIN_DEVICE_MEMORY_GB = 4;
const MIN_CPU_CORES = 4;
const SOFTWARE_RENDERER =
  /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i;

type NetworkInformation = { effectiveType?: string; saveData?: boolean };

type NavigatorHints = Navigator & {
  connection?: NetworkInformation;
  deviceMemory?: number;
};

const hasCapableGpu = (): boolean => {
  const canvas = document.createElement("canvas");
  // Browsers return no context when only a slow (software) path exists
  const gl = canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true });

  if (!gl) return false;

  try {
    if ((gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) < MIN_TEXTURE_SIZE) {
      return false;
    }

    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = debugInfo
      ? (gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) as string)
      : "";

    return !SOFTWARE_RENDERER.test(renderer || "");
  } finally {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
};

export const markWeakDevice = (): void => {
  try {
    localStorage.setItem(WEAK_DEVICE_KEY, "1");
  } catch {
    // Storage blocked: the frame-rate check repeats next visit
  }
};

const isMarkedWeak = (): boolean => {
  try {
    return localStorage.getItem(WEAK_DEVICE_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * Whether this device should get Olamov Universe as its default wallpaper.
 * Cheap hints only; the wallpaper also measures its frame rate and falls
 * back to the static default if the device can't keep up.
 */
export const canAutoUseOlamovUniverse = (): boolean => {
  if (typeof window === "undefined") return false;

  const { connection, deviceMemory, hardwareConcurrency, webdriver } =
    navigator as NavigatorHints;

  // Automated browsers (tests, crawlers) keep the static default
  if (webdriver) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return false;
  }
  if (isMarkedWeak()) return false;
  if (
    connection?.saveData ||
    connection?.effectiveType === "slow-2g" ||
    connection?.effectiveType === "2g"
  ) {
    return false;
  }
  // Only Chromium reports memory; elsewhere the GPU and frame-rate checks decide
  if (typeof deviceMemory === "number" && deviceMemory < MIN_DEVICE_MEMORY_GB) {
    return false;
  }
  if (hardwareConcurrency && hardwareConcurrency < MIN_CPU_CORES) return false;

  try {
    return hasCapableGpu();
  } catch {
    return false;
  }
};
