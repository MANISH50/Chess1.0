import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Color, Square } from '../core/game';
import { buildEnvironment, type Environment } from './environment';
import { cameraHome, FILES, placementFromFen, planMotions, squareToWorld, worldToSquare, type Placement } from './layout';
import { buildPiece, PIECE_HEIGHT, type PieceMaterials } from './pieces';
import { boardTexture, glowTexture, labelTexture, stoneTexture } from './textures';

export interface SceneArrow {
  from: Square;
  to: Square;
  color: 'green' | 'red' | 'blue';
}

export interface SceneHighlights {
  selected: Square | null;
  targets: { square: Square; capture: boolean }[];
  lastMove: { from: Square; to: Square } | null;
  check: Square | null;
}

const ARROW_COLORS = { green: 0x66c25a, red: 0xe04b3c, blue: 0x5a92e6 } as const;
const MOVE_MS = 320;

interface Animation {
  object: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  start: number;
  duration: number;
  hop: number;
  remove?: boolean;
}

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/**
 * The 3D battlefield: a marble board on a stone plinth in a ruined, foggy field at night.
 * The React component (Board3D) owns the game logic; this class only draws and reports taps.
 */
export class BattlefieldScene {
  /** Called when the player taps a square (a click, not a camera drag). */
  onSquareTap: ((square: Square) => void) | null = null;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
  private readonly controls: OrbitControls;
  private readonly env: Environment;
  private readonly materials: PieceMaterials;
  private readonly piecesGroup = new THREE.Group();
  private readonly marksGroup = new THREE.Group();
  private readonly arrowsGroup = new THREE.Group();
  private readonly pieceAt = new Map<Square, THREE.Group>();
  private readonly labels: THREE.Mesh[] = [];
  private placement: Placement = new Map();
  private animations: Animation[] = [];
  private cameraMove: { from: THREE.Vector3; to: THREE.Vector3; start: number } | null = null;
  private orientation: Color = 'w';
  private readonly timer = new THREE.Timer();
  private readonly resizeObserver: ResizeObserver;
  private readonly raycaster = new THREE.Raycaster();
  private readonly boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private press: { x: number; y: number; time: number } | null = null;
  private disposed = false;
  private readonly glowMap = glowTexture('rgba(255,70,50,0.95)', 'rgba(255,40,20,0)');

  constructor(
    private readonly container: HTMLElement,
    private readonly high: boolean,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: high ? 'high-performance' : 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 2 : 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = high;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'board3d-canvas';
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 26;
    this.controls.maxPolarAngle = 1.3; // never below the horizon
    this.controls.target.set(0, 0, 0);

    this.lights();
    this.env = buildEnvironment(this.scene, high);
    this.reflections();
    this.board();

    this.materials = {
      // Ivory: warm, slightly glossy.
      w: new THREE.MeshPhysicalMaterial({ color: 0xe6dfcf, roughness: 0.34, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.35 }),
      // Obsidian with a dark metal sheen, so it still shows against the black squares.
      b: new THREE.MeshPhysicalMaterial({ color: 0x1b1c20, roughness: 0.22, metalness: 0.55, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    };

    this.scene.add(this.piecesGroup, this.marksGroup, this.arrowsGroup);
    this.setCamera(cameraHome('w', 'angle'));

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handleDown);
    canvas.addEventListener('pointerup', this.handleUp);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.renderer.setAnimationLoop(this.frame);
  }

  private lights() {
    this.scene.add(new THREE.HemisphereLight(0x5d6c8c, 0x14110d, 1.25));
    // Cold moonlight from behind Black's left: the main light, and the one that casts shadows.
    const moon = new THREE.DirectionalLight(0xb4c6ea, 2.6);
    moon.position.set(-7, 13, -9);
    moon.castShadow = this.high;
    moon.shadow.mapSize.set(2048, 2048);
    const cam = moon.shadow.camera;
    cam.left = cam.bottom = -7;
    cam.right = cam.top = 7;
    cam.near = 1;
    cam.far = 40;
    moon.shadow.bias = -0.0004;
    moon.shadow.normalBias = 0.02;
    this.scene.add(moon);
    // A soft fill from the front, so the side of the pieces facing the player is not black.
    const fill = new THREE.DirectionalLight(0x8494b8, 0.7);
    fill.position.set(2, 7, 12);
    this.scene.add(fill);
    const fill2 = new THREE.DirectionalLight(0x8494b8, 0.5);
    fill2.position.set(-2, 7, -12);
    this.scene.add(fill2);
  }

  /** A small dark "world" for reflections: a night sky, a moon, and two fires. Gives the pieces their sheen. */
  private reflections() {
    const envScene = new THREE.Scene();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({ color: 0x0d1018, side: THREE.BackSide }));
    envScene.add(dome);
    const glow = (color: number, x: number, y: number, z: number, r: number) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color }));
      m.position.set(x, y, z);
      envScene.add(m);
    };
    glow(0xc8d4f0, -4, 5, -6, 1.6); // moon
    glow(0x4a5670, 0, 8, 0, 3.5); // sky
    glow(0xff8a40, -7, 1, 0, 0.8); // fires
    glow(0xff8a40, 7, 1, 0, 0.8);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    this.scene.environmentIntensity = 0.9;
    pmrem.dispose();
  }

  private board() {
    const top = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.MeshPhysicalMaterial({ map: boardTexture(), roughness: 0.28, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    );
    top.rotation.x = -Math.PI / 2;
    top.receiveShadow = true;
    top.name = 'board';
    this.scene.add(top);

    const frameTex = stoneTexture(17, '#26272b');
    frameTex.repeat.set(2, 2);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.5, 9.3), new THREE.MeshStandardMaterial({ map: frameTex, color: 0xbdbdbd, roughness: 0.7, metalness: 0.15 }));
    frame.position.y = -0.255;
    frame.receiveShadow = true;
    frame.castShadow = true;
    this.scene.add(frame);

    // Engraved coordinates on the frame. They turn to face whoever is playing (see setOrientation).
    const label = (text: string, x: number, z: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.42),
        new THREE.MeshBasicMaterial({ map: labelTexture(text), transparent: true, depthWrite: false }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.002, z);
      this.scene.add(m);
      this.labels.push(m);
    };
    FILES.forEach((f, i) => {
      label(f, i - 3.5, 4.33);
      label(f, i - 3.5, -4.33);
    });
    for (let r = 0; r < 8; r++) {
      label(String(r + 1), -4.33, 3.5 - r);
      label(String(r + 1), 4.33, 3.5 - r);
    }
  }

  private resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // On narrow screens, step back so the whole board still fits.
    // Square screens (phones) need the board to fill the width; wide screens can show more battlefield.
    const narrow = w / h < 1.05;
    this.camera.fov = narrow ? 37 : 38;
    // Frame the shot a little higher than the board's centre: the board sits lower, and more of the
    // battlefield behind it shows. (Like a tilt-shift lens: the camera itself does not turn.)
    this.camera.setViewOffset(w, h, 0, -h * (narrow ? 0.03 : 0.1), w, h);
    this.camera.updateProjectionMatrix();
  }

  private setCamera(p: { x: number; y: number; z: number }) {
    this.camera.position.set(p.x, p.y, p.z);
    this.controls.update();
  }

  /** Turns the view to a player's side (smoothly, unless this is the first view). */
  setOrientation(side: Color, animate: boolean) {
    this.orientation = side;
    for (const l of this.labels) l.rotation.z = side === 'w' ? 0 : Math.PI;
    const home = cameraHome(side, 'angle');
    if (!animate) this.setCamera(home);
    else this.moveCamera(home);
  }

  /** "Reset view" and "Top view" buttons. */
  resetView(view: 'angle' | 'top') {
    this.moveCamera(cameraHome(this.orientation, view));
  }

  private moveCamera(p: { x: number; y: number; z: number }) {
    this.cameraMove = { from: this.camera.position.clone(), to: new THREE.Vector3(p.x, p.y, p.z), start: performance.now() };
  }

  /** Shows a position. Moves of one or two pieces are animated; anything bigger appears at once. */
  setPosition(fen: string) {
    const next = placementFromFen(fen);
    const motions = planMotions(this.placement, next);
    const animate = this.placement.size > 0 && motions.length <= 4;
    if (!animate) {
      for (const g of this.pieceAt.values()) this.piecesGroup.remove(g);
      this.pieceAt.clear();
      this.animations = [];
      for (const [sq, code] of next) this.place(sq, code);
      this.placement = next;
      return;
    }
    const now = performance.now();
    const moved = new Map<Square, THREE.Group>();
    for (const m of motions) {
      if (m.kind === 'capture') {
        const g = this.pieceAt.get(m.from!);
        if (!g) continue;
        this.pieceAt.delete(m.from!);
        const down = g.position.clone();
        down.y = -1.6;
        this.animations.push({ object: g, from: g.position.clone(), to: down, start: now + MOVE_MS * 0.55, duration: 420, hop: 0, remove: true });
      }
    }
    for (const m of motions) {
      if (m.kind === 'move') {
        const g = this.pieceAt.get(m.from!);
        if (!g) continue;
        this.pieceAt.delete(m.from!);
        moved.set(m.to!, g);
        const p = squareToWorld(m.to!);
        g.userData.square = m.to;
        this.animations.push({
          object: g,
          from: g.position.clone(),
          to: new THREE.Vector3(p.x, 0, p.z),
          start: now,
          duration: MOVE_MS,
          hop: m.code[1] === 'N' ? 0.6 : 0.08, // knights jump
        });
      }
    }
    for (const [sq, g] of moved) this.pieceAt.set(sq, g);
    for (const m of motions) {
      if (m.kind === 'appear') {
        const g = this.place(m.to!, m.code);
        const target = g.position.clone();
        g.position.y = -1.4;
        this.animations.push({ object: g, from: g.position.clone(), to: target, start: now + MOVE_MS * 0.4, duration: 380, hop: 0 });
      }
    }
    this.placement = next;
  }

  private place(sq: Square, code: string): THREE.Group {
    const p = squareToWorld(sq);
    // Knights on the queen's side look a little to the right, on the king's side to the left (from their owner's seat).
    const towardCentre = (p.x < 0 ? -1 : 1) * (code[0] === 'w' ? 1 : -1) * 0.6;
    const g = buildPiece(code[1].toLowerCase() as 'p', code[0] as 'w', this.materials, towardCentre);
    g.position.set(p.x, 0, p.z);
    g.userData.square = sq;
    this.piecesGroup.add(g);
    this.pieceAt.set(sq, g);
    return g;
  }

  setHighlights(h: SceneHighlights) {
    this.clear(this.marksGroup);
    const tile = (sq: Square, color: number, opacity: number, y = 0.004) => {
      const p = squareToWorld(sq);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(p.x, y, p.z);
      this.marksGroup.add(m);
    };
    if (h.lastMove) {
      tile(h.lastMove.from, 0xc9a45c, 0.22);
      tile(h.lastMove.to, 0xc9a45c, 0.32);
    }
    if (h.selected) tile(h.selected, 0xe3bd63, 0.5, 0.006);
    for (const t of h.targets) {
      const p = squareToWorld(t.square);
      const geo = t.capture ? new THREE.RingGeometry(0.36, 0.46, 32) : new THREE.CircleGeometry(0.13, 24);
      const dot = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf0c86a, transparent: true, opacity: 0.8, depthWrite: false }));
      dot.rotation.x = -Math.PI / 2;
      dot.position.set(p.x, 0.012, p.z);
      dot.renderOrder = 2;
      this.marksGroup.add(dot);
    }
    if (h.check) {
      // A red glow under the king, and a red light on it.
      const p = squareToWorld(h.check);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 1.6),
        new THREE.MeshBasicMaterial({ map: this.glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(p.x, 0.01, p.z);
      const light = new THREE.PointLight(0xff3020, 6, 3, 2);
      light.position.set(p.x, PIECE_HEIGHT.k * 0.6, p.z);
      this.marksGroup.add(glow, light);
    }
  }

  /** Hint, threat and plan arrows, drawn flat over the board and always visible, even behind pieces. */
  setArrows(arrows: SceneArrow[]) {
    this.clear(this.arrowsGroup);
    for (const a of arrows) {
      const from = squareToWorld(a.from);
      const to = squareToWorld(a.to);
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const len = Math.hypot(dx, dz);
      if (len === 0) continue;
      const head = 0.42;
      const shaft = Math.max(0, len - head - 0.12);
      // Draw along +y in 2D, then lay it flat and turn it toward the target.
      const s = new THREE.Shape();
      s.moveTo(-0.08, 0.15);
      s.lineTo(0.08, 0.15);
      s.lineTo(0.08, 0.15 + shaft);
      s.lineTo(0.22, 0.15 + shaft);
      s.lineTo(0, 0.15 + shaft + head);
      s.lineTo(-0.22, 0.15 + shaft);
      s.lineTo(-0.08, 0.15 + shaft);
      s.closePath();
      const mesh = new THREE.Mesh(
        new THREE.ShapeGeometry(s),
        new THREE.MeshBasicMaterial({ color: ARROW_COLORS[a.color], transparent: true, opacity: 0.82, depthTest: false, depthWrite: false, side: THREE.DoubleSide }),
      );
      mesh.renderOrder = 10;
      const holder = new THREE.Group();
      holder.add(mesh);
      mesh.rotation.x = -Math.PI / 2; // shape +y now points to world -z
      holder.rotation.y = Math.atan2(-dx, -dz);
      holder.position.set(from.x, 0.03, from.z);
      holder.userData = { arrow: `${a.from}${a.to}`, color: a.color };
      this.arrowsGroup.add(holder);
    }
  }

  /**
   * A point on the screen (page pixels) where a tap selects this square, the same way a finger would:
   * on the piece's visible body, or on a visible part of the square. Used by the browser tests.
   */
  squareToScreen(sq: Square): { x: number; y: number } {
    const p = squareToWorld(sq);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const toScreen = (x: number, y: number, z: number) => {
      const v = new THREE.Vector3(x, y, z).project(this.camera);
      return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
    };
    const candidates: { x: number; y: number }[] = [];
    for (const h of [0, 0.35, 0.6, 0.85, 0.2, 0.5]) candidates.push(toScreen(p.x, h, p.z));
    for (const [dx, dz] of [[0, -0.35], [0.3, -0.3], [-0.3, -0.3], [0.35, 0], [-0.35, 0], [0, 0.35]]) candidates.push(toScreen(p.x + dx, 0, p.z + dz));
    return candidates.find((c) => this.squareAt(c.x, c.y) === sq) ?? candidates[0];
  }

  /** True while pieces or the camera are still moving. */
  get busy(): boolean {
    return this.animations.length > 0 || this.cameraMove !== null;
  }

  private clear(group: THREE.Group) {
    for (const child of [...group.children]) {
      group.remove(child);
      child.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
    }
  }

  private squareAt(clientX: number, clientY: number): Square | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    // A tap on a piece's body counts as its square, even though the body stands over other squares.
    const hit = this.raycaster.intersectObjects(this.piecesGroup.children, true)[0];
    if (hit) {
      let o: THREE.Object3D | null = hit.object;
      while (o && !o.userData.square) o = o.parent;
      if (o) return o.userData.square as Square;
    }
    const point = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.boardPlane, point)) return null;
    return worldToSquare(point.x, point.z);
  }

  private handleDown = (e: PointerEvent) => {
    this.press = { x: e.clientX, y: e.clientY, time: performance.now() };
  };

  private handleUp = (e: PointerEvent) => {
    const press = this.press;
    this.press = null;
    if (!press) return;
    // A tap, not a drag to turn the camera.
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8 || performance.now() - press.time > 700) return;
    const sq = this.squareAt(e.clientX, e.clientY);
    if (sq) this.onSquareTap?.(sq);
  };

  private handleVisibility = () => {
    // Stop drawing while the tab is hidden, to save battery.
    this.renderer.setAnimationLoop(document.hidden || this.disposed ? null : this.frame);
  };

  private frame = () => {
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.1);
    const t = this.timer.getElapsed();
    const now = performance.now();

    this.animations = this.animations.filter((a) => {
      const k = Math.min(1, Math.max(0, (now - a.start) / a.duration));
      if (now < a.start) return true;
      const e = ease(k);
      a.object.position.lerpVectors(a.from, a.to, e);
      a.object.position.y += Math.sin(Math.PI * k) * a.hop;
      if (k < 1) return true;
      if (a.remove) {
        this.piecesGroup.remove(a.object);
      }
      return false;
    });

    if (this.cameraMove) {
      const k = Math.min(1, (now - this.cameraMove.start) / 650);
      const e = ease(k);
      // Swing around the board rather than through it: blend the angle and the distance.
      const a = this.cameraMove.from;
      const b = this.cameraMove.to;
      const ra = Math.hypot(a.x, a.z);
      const rb = Math.hypot(b.x, b.z);
      let angleA = Math.atan2(a.x, a.z);
      let angleB = Math.atan2(b.x, b.z);
      if (angleB - angleA > Math.PI) angleA += Math.PI * 2;
      if (angleA - angleB > Math.PI) angleB += Math.PI * 2;
      const angle = angleA + (angleB - angleA) * e;
      const r = ra + (rb - ra) * e;
      this.camera.position.set(Math.sin(angle) * r, a.y + (b.y - a.y) * e, Math.cos(angle) * r);
      if (k >= 1) this.cameraMove = null;
    }

    this.env.update(t, dt);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibility);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handleDown);
    canvas.removeEventListener('pointerup', this.handleUp);
    this.controls.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
          m.dispose();
        }
      }
    });
    this.renderer.dispose();
    canvas.remove();
  }
}
