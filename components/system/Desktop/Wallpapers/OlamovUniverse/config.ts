const ROOT_PATH = "/System/OlamovUniverse";

export const SCENE_URL = `${ROOT_PATH}/scene.jpg`;

// R = depth (0 far .. 1 near), G = lake mask, B = sparkle mask, A = planet mask
export const MAPS_URL = `${ROOT_PATH}/maps.png`;

/**
 * Effect strengths, each 1.0 by default (0 turns an effect off, 2 doubles
 * it). These were the prototype's tuning sliders.
 */
type OlamovUniverseEffects = {
  drift: number;
  glitch: number;
  glow: number;
  meteors: number;
  parallax: number;
  ripple: number;
  skyRotation: number;
  twinkle: number;
};

export type OlamovUniverseConfig = OlamovUniverseEffects & {
  // Time scale, REDUCED_MOTION_PERCENT under prefers-reduced-motion
  speed: number;
};

export const defaultConfig: OlamovUniverseConfig = {
  drift: 1,
  glitch: 1,
  glow: 1,
  meteors: 1,
  parallax: 1,
  ripple: 1,
  skyRotation: 1,
  speed: 1,
  twinkle: 1,
};

// Under reduced motion the parallax is cut to this share and meteors stop
export const REDUCED_MOTION_PARALLAX = 0.2;

// Same hiDPI backing store cap as the Galaxy wallpaper
export const MAX_DEVICE_PIXEL_RATIO = 1.5;

// Pointer/tilt smoothing rate (per second)
export const TILT_SMOOTHING = 4.5;

// Longest frame step (seconds), so a stalled tab never jumps ahead
export const MAX_FRAME_STEP = 0.1;

// Frame-rate check: seconds ignored while textures upload, then the seconds
// averaged, and the lowest average frame rate that counts as smooth
export const GOVERNOR_WARMUP = 0.75;
export const GOVERNOR_WINDOW = 3;
export const MIN_FPS = 25;
