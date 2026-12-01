import {
  GLSL3,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { fragment, vertex } from "./shaders";

export type FilmFrame = {
  a: number;
  b: number;
  viewA: { cx: number; cy: number; sx: number; sy: number };
  viewB: { cx: number; cy: number; sx: number; sy: number };
  mix: number;
  nightA: number;
  nightB: number;
  vel: number;
  mouse: { x: number; y: number };
  lens: number;
  time: number;
};

const hex = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/**
 * Renderizador WebGL do filme: um único quad de tela cheia.
 * Mantém no máximo 4 texturas na GPU (atual, vizinhas e a próxima),
 * decodificadas de forma assíncrona (img.decode) antes do envio à GPU.
 */
export class FilmRenderer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: ShaderMaterial;
  private mesh: Mesh;
  private textures = new Map<number, Texture>();
  private pending = new Map<number, Promise<Texture | null>>();
  private disposed = false;
  private dpr = 1;
  private width = 1;
  private height = 1;

  constructor(
    canvas: HTMLCanvasElement,
    private urls: string[],
    opts: { maxDpr: number },
  ) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    this.dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr);
    this.renderer.setPixelRatio(this.dpr);

    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: vertex,
      fragmentShader: fragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTexA: { value: null },
        uTexB: { value: null },
        uViewA: { value: new Vector4(0.5, 0.5, 1, 1) },
        uViewB: { value: new Vector4(0.5, 0.5, 1, 1) },
        uHasB: { value: 0 },
        uMix: { value: 0 },
        uNightA: { value: 0 },
        uNightB: { value: 0 },
        uRes: { value: new Vector2(1, 1) },
        uDpr: { value: this.dpr },
        uTime: { value: 0 },
        uVel: { value: 0 },
        uMouse: { value: new Vector2(-9999, -9999) },
        uLens: { value: 0 },
        uLensR: { value: 92 },
        uInk: { value: hex("#0c0c0e") },
        uBone: { value: hex("#ebe8e1") },
        uAzul: { value: hex("#2c2cff") },
      },
    });
    this.mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  get isWebGL2() {
    return this.renderer.capabilities.isWebGL2;
  }

  setSize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.renderer.setSize(this.width, this.height, false);
    (this.material.uniforms.uRes.value as Vector2).set(this.width * this.dpr, this.height * this.dpr);
  }

  has(i: number) {
    return this.textures.has(i);
  }

  /** Carrega a textura do capítulo `i` (idempotente). */
  ensure(i: number): Promise<Texture | null> {
    if (i < 0 || i >= this.urls.length) return Promise.resolve(null);
    const ready = this.textures.get(i);
    if (ready) return Promise.resolve(ready);
    const inflight = this.pending.get(i);
    if (inflight) return inflight;

    const p = new Promise<Texture | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.src = this.urls[i];
      img
        .decode()
        .then(() => {
          if (this.disposed) {
            resolve(null);
            return;
          }
          const tex = new Texture(img);
          tex.flipY = true;
          tex.colorSpace = NoColorSpace;
          tex.generateMipmaps = true;
          tex.minFilter = LinearMipmapLinearFilter;
          tex.magFilter = LinearFilter;
          tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
          tex.needsUpdate = true;
          // Envia para a GPU já — evita travada no momento da transição.
          this.renderer.initTexture(tex);
          this.textures.set(i, tex);
          this.pending.delete(i);
          resolve(tex);
        })
        .catch(() => {
          this.pending.delete(i);
          resolve(null);
        });
    });
    this.pending.set(i, p);
    return p;
  }

  /** Mantém somente as texturas próximas do capítulo atual. */
  retain(center: number) {
    const keep = new Set([center - 1, center, center + 1, center + 2]);
    for (const [i, tex] of this.textures) {
      if (!keep.has(i)) {
        tex.dispose();
        this.textures.delete(i);
      }
    }
    for (const i of keep) if (i >= 0 && i < this.urls.length) void this.ensure(i);
  }

  /** Índice carregado mais próximo (para nunca desenhar vazio). */
  private nearestLoaded(i: number) {
    if (this.textures.has(i)) return i;
    for (let d = 1; d < this.urls.length; d++) {
      if (this.textures.has(i - d)) return i - d;
      if (this.textures.has(i + d)) return i + d;
    }
    return -1;
  }

  render(f: FilmFrame) {
    if (this.disposed) return;
    const u = this.material.uniforms;
    const ai = this.nearestLoaded(f.a);
    if (ai < 0) return;
    const texA = this.textures.get(ai)!;
    const texB = this.textures.get(f.b);
    u.uTexA.value = texA;
    u.uTexB.value = texB ?? texA;
    u.uHasB.value = texB && f.b !== ai ? 1 : 0;
    (u.uViewA.value as Vector4).set(f.viewA.cx, f.viewA.cy, f.viewA.sx, f.viewA.sy);
    (u.uViewB.value as Vector4).set(f.viewB.cx, f.viewB.cy, f.viewB.sx, f.viewB.sy);
    u.uMix.value = f.mix;
    u.uNightA.value = f.nightA;
    u.uNightB.value = f.nightB;
    u.uVel.value = f.vel;
    u.uTime.value = f.time;
    (u.uMouse.value as Vector2).set(f.mouse.x * this.dpr, f.mouse.y * this.dpr);
    u.uLens.value = f.lens;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    for (const tex of this.textures.values()) tex.dispose();
    this.textures.clear();
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

let glSupport: boolean | null = null;

export function webglAvailable(): boolean {
  if (glSupport !== null) return glSupport;
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    glSupport = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    glSupport = false;
  }
  return glSupport;
}
