import {
  FRAGMENT_SHADER,
  VERTEX_SHADER,
} from "components/system/Desktop/Wallpapers/OlamovUniverse/shaders";

type OlamovUniverseFrame = {
  drift: number;
  glitch: number;
  glow: number;
  meteors: number;
  parallax: number;
  ripple: number;
  skyRotation: number;
  tiltX: number;
  tiltY: number;
  time: number;
  twinkle: number;
};

export type OlamovUniverseRenderer = {
  destroy: () => void;
  draw: (frame: OlamovUniverseFrame) => void;
  resize: (width: number, height: number) => void;
};

const UNIFORMS = [
  "uScene",
  "uMaps",
  "uRes",
  "uTime",
  "uTilt",
  "uImgAspect",
  "uParallax",
  "uRipple",
  "uTwinkle",
  "uGlow",
  "uGlitch",
  "uDrift",
  "uSkyRot",
  "uMeteors",
] as const;

type UniformName = (typeof UNIFORMS)[number];

const compileShader = (
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader => {
  const shader = gl.createShader(type);

  if (!shader) throw new Error("Could not create shader");

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);

    gl.deleteShader(shader);

    throw new Error(`Shader error: ${log || "unknown"}`);
  }

  return shader;
};

// Downscale images larger than the GPU allows (4K scene on older GPUs)
const fitToGpu = (
  image: HTMLImageElement,
  maxTextureSize: number
): HTMLCanvasElement | HTMLImageElement => {
  const { naturalHeight: height, naturalWidth: width } = image;

  if (width <= maxTextureSize && height <= maxTextureSize) return image;

  const scale = maxTextureSize / Math.max(width, height);
  const canvas = document.createElement("canvas");

  canvas.width = Math.floor(width * scale);
  canvas.height = Math.floor(height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas;
};

/**
 * WebGL1 renderer for the Olamov Universe wallpaper: one full-screen
 * triangle strip, the 4K scene and a data texture of depth and effect masks.
 */
export const createOlamovUniverseRenderer = (
  canvas: HTMLCanvasElement,
  scene: HTMLImageElement,
  maps: HTMLImageElement
): OlamovUniverseRenderer => {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    premultipliedAlpha: false,
  });

  if (!gl) throw new Error("WebGL is not available");

  const program = gl.createProgram();

  if (!program) throw new Error("Could not create program");

  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Link error: ${gl.getProgramInfoLog(program) || ""}`);
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(program, "aPos");

  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uniforms = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])
  ) as Record<UniformName, null | WebGLUniformLocation>;
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const makeTexture = (
    unit: number,
    source: HTMLCanvasElement | HTMLImageElement
  ): null | WebGLTexture => {
    const texture = gl.createTexture();

    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    // The maps texture is data: premultiplying or color-converting it
    // would corrupt the masks stored in its channels
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    return texture;
  };
  const textures = [
    makeTexture(0, fitToGpu(scene, maxTextureSize)),
    makeTexture(1, maps),
  ];
  const imageAspect = scene.naturalWidth / scene.naturalHeight || 16 / 9;

  gl.uniform1i(uniforms.uScene, 0);
  gl.uniform1i(uniforms.uMaps, 1);

  // The renderer owns the canvas backing store size
  const canvasElement = canvas;
  const resize = (width: number, height: number): void => {
    canvasElement.width = Math.max(1, Math.floor(width));
    canvasElement.height = Math.max(1, Math.floor(height));
    gl.viewport(0, 0, canvasElement.width, canvasElement.height);
  };

  resize(canvas.width, canvas.height);

  let destroyed = false;

  return {
    destroy: () => {
      if (destroyed) return;

      destroyed = true;

      if (gl.isContextLost()) return;

      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    },
    draw: (frame) => {
      if (destroyed) return;

      gl.uniform2f(uniforms.uRes, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uTime, frame.time);
      gl.uniform2f(uniforms.uTilt, frame.tiltX, frame.tiltY);
      gl.uniform1f(uniforms.uImgAspect, imageAspect);
      gl.uniform1f(uniforms.uParallax, frame.parallax);
      gl.uniform1f(uniforms.uRipple, frame.ripple);
      gl.uniform1f(uniforms.uTwinkle, frame.twinkle);
      gl.uniform1f(uniforms.uGlow, frame.glow);
      gl.uniform1f(uniforms.uGlitch, frame.glitch);
      gl.uniform1f(uniforms.uDrift, frame.drift);
      gl.uniform1f(uniforms.uSkyRot, frame.skyRotation);
      gl.uniform1f(uniforms.uMeteors, frame.meteors);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    resize,
  };
};
