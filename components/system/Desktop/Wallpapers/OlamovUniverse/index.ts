import { listenGalaxyInput } from "components/system/Desktop/Wallpapers/Galaxy/input";
import {
  defaultConfig,
  MAPS_URL,
  MAX_DEVICE_PIXEL_RATIO,
  MAX_FRAME_STEP,
  type OlamovUniverseConfig,
  REDUCED_MOTION_PARALLAX,
  SCENE_URL,
  TILT_SMOOTHING,
} from "components/system/Desktop/Wallpapers/OlamovUniverse/config";
import { type OlamovUniverseRenderer } from "components/system/Desktop/Wallpapers/OlamovUniverse/renderer";
import { type WallpaperConfig } from "components/system/Desktop/Wallpapers/types";

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();

    image.decoding = "async";
    image.addEventListener("load", () => resolve(image), { once: true });
    image.addEventListener(
      "error",
      () => reject(new Error(`Could not load ${src}`)),
      { once: true }
    );
    image.src = src;
  });

const OlamovUniverse = async (
  el: HTMLElement | null,
  config?: WallpaperConfig,
  fallback?: () => void
): Promise<void> => {
  if (!el) return;
  if (typeof WebGLRenderingContext === "undefined") {
    fallback?.();
    return;
  }

  const {
    drift,
    glitch,
    glow,
    meteors,
    parallax,
    ripple,
    skyRotation,
    speed,
    twinkle,
  } = { ...defaultConfig, ...(config as Partial<OlamovUniverseConfig>) };
  const reducedMotion = speed < 1;
  // Swapped to another wallpaper while the images were loading
  let cancelled = false;

  window.WallpaperDestroy = () => {
    cancelled = true;
    window.WallpaperDestroy = undefined;
  };

  try {
    const [{ createOlamovUniverseRenderer }, scene, maps] = await Promise.all([
      import("components/system/Desktop/Wallpapers/OlamovUniverse/renderer"),
      loadImage(SCENE_URL),
      loadImage(MAPS_URL),
    ]);

    if (cancelled) return;

    const canvas = document.createElement("canvas");
    // Same hiDPI backing store as the Galaxy wallpaper
    const scale = Math.min(
      window.devicePixelRatio || 1,
      MAX_DEVICE_PIXEL_RATIO
    );
    const setCanvasSize = (): void => {
      canvas.style.width = `${el.offsetWidth}px`;
      canvas.style.height = `${el.offsetHeight}px`;
    };

    canvas.width = Math.floor(el.offsetWidth * scale);
    canvas.height = Math.floor(el.offsetHeight * scale);
    setCanvasSize();
    canvas.setAttribute("aria-hidden", "true");

    // `let`, as the renderer is replaced when a lost context is restored
    let renderer: OlamovUniverseRenderer | undefined =
      createOlamovUniverseRenderer(canvas, scene, maps);

    el.append(canvas);

    // Pointer: [-1, 1] across the window, positive right and down
    const target = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    let animationFrame = 0;
    let visible = !document.hidden;
    let lastFrame = performance.now();
    let time = 0;

    const frame = (now: number): void => {
      animationFrame = 0;

      if (!visible || !renderer) return;

      const dt = Math.min((now - lastFrame) / 1000, MAX_FRAME_STEP);

      lastFrame = now;
      time += dt * speed;

      const k = 1 - Math.exp(-dt * TILT_SMOOTHING);
      const autoDrift = drift * speed;
      const tx =
        target.x +
        (Math.sin(time * 0.083) * 0.3 + Math.sin(time * 0.031 + 2.1) * 0.15) *
          autoDrift;
      const ty =
        target.y +
        (Math.sin(time * 0.061 + 1.3) * 0.2 + Math.sin(time * 0.023) * 0.1) *
          autoDrift;

      tilt.x += (tx - tilt.x) * k;
      tilt.y += (ty - tilt.y) * k;

      renderer.draw({
        drift: drift * speed,
        glitch,
        glow,
        meteors: reducedMotion ? 0 : meteors,
        parallax: parallax * (reducedMotion ? REDUCED_MOTION_PARALLAX : 1),
        ripple,
        skyRotation: skyRotation * speed,
        tiltX: tilt.x,
        tiltY: tilt.y,
        time,
        twinkle,
      });

      animationFrame = requestAnimationFrame(frame);
    };
    const start = (): void => {
      if (animationFrame || !visible || !renderer) return;

      lastFrame = performance.now();
      animationFrame = requestAnimationFrame(frame);
    };
    const stop = (): void => {
      if (animationFrame) cancelAnimationFrame(animationFrame);

      animationFrame = 0;
    };

    const pointerListener = ({ clientX, clientY }: PointerEvent): void => {
      target.x = (clientX / window.innerWidth) * 2 - 1;
      target.y = (clientY / window.innerHeight) * 2 - 1;
    };
    const pointerLeaveListener = (): void => {
      target.x = 0;
      target.y = 0;
    };
    // Device tilt and page visibility, shared with the Galaxy wallpaper.
    // Its tilt is already tanh(angle / 18 deg), the range this shader uses.
    const stopInput = listenGalaxyInput({
      onTilt: (x, y) => {
        target.x = x;
        target.y = y;
      },
      onVisibility: (isVisible) => {
        visible = isVisible;

        if (visible) start();
        else stop();
      },
      pointer: false,
    });
    const resizeListener = (): void => {
      setCanvasSize();
      renderer?.resize(el.offsetWidth * scale, el.offsetHeight * scale);
    };
    const contextLostListener = (event: Event): void => {
      // preventDefault keeps the evicted context restorable
      event.preventDefault();
      stop();
      renderer?.destroy();
      renderer = undefined;
    };
    const contextRestoredListener = (): void => {
      try {
        renderer = createOlamovUniverseRenderer(canvas, scene, maps);
        resizeListener();
        start();
      } catch {
        fallback?.();
      }
    };

    // iOS can resize the page (zoom, dismissed banners) without a resize event
    const resizeObserver = new ResizeObserver(resizeListener);

    resizeObserver.observe(el);
    window.addEventListener("pointermove", pointerListener, { passive: true });
    document.documentElement.addEventListener(
      "pointerleave",
      pointerLeaveListener
    );
    canvas.addEventListener("webglcontextlost", contextLostListener);
    canvas.addEventListener("webglcontextrestored", contextRestoredListener);

    window.WallpaperDestroy = () => {
      stop();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", pointerListener);
      document.documentElement.removeEventListener(
        "pointerleave",
        pointerLeaveListener
      );
      canvas.removeEventListener("webglcontextlost", contextLostListener);
      canvas.removeEventListener(
        "webglcontextrestored",
        contextRestoredListener
      );
      stopInput();
      renderer?.destroy();
      renderer = undefined;
      canvas.remove();
      window.WallpaperDestroy = undefined;
    };

    start();
  } catch {
    window.WallpaperDestroy = undefined;

    if (!cancelled) fallback?.();
  }
};

export default OlamovUniverse;
