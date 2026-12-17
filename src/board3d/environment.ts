import * as THREE from 'three';
import {
  bannerTexture,
  flameTexture,
  fogTexture,
  glowTexture,
  groundTexture,
  moonTexture,
  seeded,
  stoneTexture,
} from './textures';

/**
 * The battlefield around the board: a night sky with a moon behind clouds, scorched ground,
 * ruined pillars and walls, dead trees, broken spears, torn banners, two burning braziers,
 * creeping fog, falling ash and rising embers.
 */

export const FOG_COLOR = 0x151a23;

export interface Environment {
  /** Moves everything that lives: fire, fog, ash, embers, banners. `t` is in seconds. */
  update(t: number, dt: number): void;
}

/** Smooth random hills, flattened near the board. */
function heightAt(x: number, z: number): number {
  const d = Math.hypot(x, z);
  const flat = THREE.MathUtils.smoothstep(d, 7, 13);
  const h = Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.9 + Math.sin(x * 0.07 + z * 0.11) * 1.6 + Math.cos(z * 0.33 + x * 0.05) * 0.35;
  return h * flat - 0.02;
}

function sky(scene: THREE.Scene) {
  const geo = new THREE.SphereGeometry(90, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x04060b) },
      horizon: { value: new THREE.Color(0x1c2331) },
    },
    vertexShader: `varying float vH; void main(){ vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying float vH; void main(){ float k = pow(clamp(vH,0.0,1.0),0.45); gl_FragColor = vec4(mix(horizon, top, k),1.0); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
}

function moonAndClouds(scene: THREE.Scene, high: boolean) {
  const moonPos = new THREE.Vector3(-26, 24, -62);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture('rgba(150,170,210,0.5)', 'rgba(150,170,210,0)'), fog: false, depthWrite: false, transparent: true }),
  );
  halo.position.copy(moonPos);
  halo.scale.setScalar(34);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture(), fog: false, depthWrite: false, transparent: true }));
  moon.position.copy(moonPos);
  moon.scale.setScalar(12);
  scene.add(halo, moon);

  const clouds: THREE.Sprite[] = [];
  const rand = seeded(21);
  const count = high ? 7 : 3;
  for (let i = 0; i < count; i++) {
    const cloud = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: fogTexture(30 + i), color: 0x2a3140, opacity: 0.85, fog: false, depthWrite: false, transparent: true }),
    );
    cloud.position.set(-60 + rand() * 80, 18 + rand() * 16, -66 + rand() * 6);
    cloud.scale.set(30 + rand() * 25, 10 + rand() * 6, 1);
    clouds.push(cloud);
    scene.add(cloud);
  }
  return (t: number) => {
    clouds.forEach((c, i) => {
      c.position.x = ((c.position.x + 40 + 0.004 * (1 + i * 0.3)) % 100) - 60;
    });
    void t;
  };
}

function mountains(scene: THREE.Scene) {
  const rand = seeded(8);
  const mat = new THREE.MeshBasicMaterial({ color: 0x0b0e14, fog: false });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.2;
    const r = 70 + rand() * 8;
    const h = 7 + rand() * 12;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(8 + rand() * 10, h, 5), mat);
    cone.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
    cone.rotation.y = rand() * Math.PI;
    scene.add(cone);
  }
}

function ground(scene: THREE.Scene) {
  const geo = new THREE.PlaneGeometry(160, 160, 160, 160);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)) - 0.6);
  geo.computeVertexNormals();
  const tex = groundTexture();
  tex.repeat.set(26, 26);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: 0x8a8070, roughness: 1, metalness: 0 }));
  mesh.receiveShadow = true;
  scene.add(mesh);
}

/** The stone base the board stands on, in two steps. */
function plinth(scene: THREE.Scene) {
  const tex = stoneTexture(4, '#2c2d31');
  tex.repeat.set(3, 3);
  const mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xb0b0b0, roughness: 0.92 });
  const upper = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.4, 10.6), mat);
  upper.position.y = -0.48;
  const lower = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 12), mat);
  lower.position.y = -0.85;
  for (const m of [upper, lower]) {
    m.receiveShadow = true;
    m.castShadow = true;
    scene.add(m);
  }
}

/** A broken pillar with a jagged top. */
function pillar(rand: () => number, mat: THREE.Material): THREE.Mesh {
  const h = 2 + rand() * 5;
  const geo = new THREE.CylinderGeometry(0.5, 0.62, h, 10, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > h / 2 - 0.01) pos.setY(i, y - rand() * 1.1); // break the top
    pos.setX(i, pos.getX(i) * (0.92 + rand() * 0.12));
    pos.setZ(i, pos.getZ(i) * (0.92 + rand() * 0.12));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = h / 2 - 0.4;
  mesh.rotation.z = (rand() - 0.5) * 0.25;
  mesh.rotation.x = (rand() - 0.5) * 0.2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A fragment of a fallen wall, ragged along the top. */
function wall(rand: () => number, mat: THREE.Material): THREE.Mesh {
  const w = 2.5 + rand() * 3.5;
  const h = 1.5 + rand() * 2.2;
  const geo = new THREE.BoxGeometry(w, h, 0.7, 8, 4, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (y > h / 2 - 0.01) pos.setY(i, y - Math.abs(Math.sin(x * 2.3 + w)) * h * 0.55 - rand() * 0.3);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = h / 2 - 0.5;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A dead tree: a trunk that splits into thinner and thinner bare branches. */
function deadTree(rand: () => number, mat: THREE.Material): THREE.Group {
  const tree = new THREE.Group();
  const grow = (parent: THREE.Object3D, length: number, radius: number, depth: number) => {
    const geo = new THREE.CylinderGeometry(radius * 0.6, radius, length, 6);
    geo.translate(0, length / 2, 0);
    const branch = new THREE.Mesh(geo, mat);
    branch.castShadow = true;
    parent.add(branch);
    if (depth === 0) return;
    const n = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i++) {
      const joint = new THREE.Group();
      joint.position.y = length * (0.6 + rand() * 0.35);
      joint.rotation.set((rand() - 0.5) * 1.4, rand() * Math.PI * 2, (rand() - 0.5) * 1.4);
      branch.add(joint);
      grow(joint, length * (0.55 + rand() * 0.2), radius * 0.6, depth - 1);
    }
  };
  grow(tree, 2.2 + rand() * 1.5, 0.22, 4);
  return tree;
}

/** A spear or broken sword stuck in the ground. */
function spear(rand: () => number, wood: THREE.Material, iron: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const len = 1.6 + rand() * 1.4;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, len, 5), wood);
  shaft.position.y = len / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 4), iron);
  tip.position.y = len + 0.12;
  g.add(shaft, tip);
  g.rotation.set((rand() - 0.5) * 0.9, rand() * Math.PI, (rand() - 0.5) * 0.9);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

interface Brazier {
  flames: THREE.Sprite[];
  light: THREE.PointLight;
  base: number;
  seed: number;
}

/** A stone brazier with a fire and its light. */
function brazier(scene: THREE.Scene, x: number, z: number, stone: THREE.Material, iron: THREE.Material, flameMap: THREE.Texture, high: boolean): Brazier {
  const g = new THREE.Group();
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 10), stone);
  column.position.y = 0.9;
  const bowl = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0, 0],
        [0.2, 0],
        [0.45, 0.25],
        [0.5, 0.42],
        [0.44, 0.42],
        [0.38, 0.3],
        [0, 0.3],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      20,
    ),
    iron,
  );
  bowl.position.y = 1.65;
  const coals = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), new THREE.MeshBasicMaterial({ color: 0xff5a1a }));
  coals.rotation.x = -Math.PI / 2;
  coals.position.y = 1.96;
  g.add(column, bowl, coals);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  const flames: THREE.Sprite[] = [];
  const count = high ? 4 : 2;
  for (let i = 0; i < count; i++) {
    const f = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: flameMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }),
    );
    f.position.set((i - (count - 1) / 2) * 0.12, 2.25, 0);
    f.scale.set(0.55, 1.0, 1);
    flames.push(f);
    g.add(f);
  }
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture('rgba(255,140,60,0.5)', 'rgba(255,90,20,0)'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  glow.position.y = 2.2;
  glow.scale.setScalar(3.2);
  g.add(glow);

  const light = new THREE.PointLight(0xff8a3c, 20, 16, 1.6);
  light.position.set(0, 2.6, 0);
  light.castShadow = false;
  g.add(light);
  g.position.set(x, -0.6, z); // stands on the ground beside the plinth
  scene.add(g);
  return { flames, light, base: 20, seed: x * 13.1 + z };
}

interface Banner {
  geo: THREE.PlaneGeometry;
  rest: Float32Array;
  phase: number;
}

/** A torn war banner on a pole. Its cloth sways in the wind. */
function banner(scene: THREE.Scene, x: number, z: number, cloth: string, emblem: string, seed: number, wood: THREE.Material): Banner {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6), wood);
  pole.position.set(x, 1.6, z);
  pole.castShadow = true;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), wood);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(x + 0.62, 3.55, z);
  const geo = new THREE.PlaneGeometry(1.2, 2.4, 10, 12);
  geo.translate(0.62, -1.2, 0);
  const mat = new THREE.MeshStandardMaterial({
    map: bannerTexture(cloth, emblem, seed),
    side: THREE.DoubleSide,
    transparent: true,
    alphaTest: 0.4,
    roughness: 0.95,
  });
  const cloth3d = new THREE.Mesh(geo, mat);
  cloth3d.position.set(x, 3.55, z);
  cloth3d.castShadow = true;
  scene.add(pole, bar, cloth3d);
  return { geo, rest: Float32Array.from(geo.attributes.position.array as Float32Array), phase: seed };
}

/** Particles: ash drifting down and embers rising from the braziers. */
function particles(scene: THREE.Scene, count: number, color: number, size: number, rising: boolean, spread: number, sources: THREE.Vector3[]) {
  const rand = seeded(rising ? 99 : 77);
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const reset = (i: number, anywhere: boolean) => {
    if (rising && sources.length) {
      const s = sources[i % sources.length];
      positions[i * 3] = s.x + (rand() - 0.5) * 0.5;
      positions[i * 3 + 1] = anywhere ? s.y + rand() * 5 : s.y;
      positions[i * 3 + 2] = s.z + (rand() - 0.5) * 0.5;
    } else {
      positions[i * 3] = (rand() - 0.5) * spread;
      positions[i * 3 + 1] = anywhere ? rand() * 9 : 9;
      positions[i * 3 + 2] = (rand() - 0.5) * spread;
    }
    speeds[i] = 0.25 + rand() * 0.6;
  };
  for (let i = 0; i < count; i++) reset(i, true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    map: glowTexture(),
    transparent: true,
    depthWrite: false,
    blending: rising ? THREE.AdditiveBlending : THREE.NormalBlending,
    opacity: rising ? 0.9 : 0.55,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  return (t: number, dt: number) => {
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      if (rising) {
        positions[k + 1] += speeds[i] * dt * 1.4;
        positions[k] += Math.sin(t * 1.3 + i) * dt * 0.25;
        if (positions[k + 1] > (sources[0]?.y ?? 0) + 5 + speeds[i] * 2) reset(i, false);
      } else {
        positions[k + 1] -= speeds[i] * dt * 0.35;
        positions[k] += Math.sin(t * 0.4 + i) * dt * 0.15;
        positions[k + 2] += dt * 0.12;
        if (positions[k + 1] < -0.2) reset(i, false);
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
}

/** Low banks of fog lying on the ground around the board (never over it), slowly turning. */
function groundFog(scene: THREE.Scene, high: boolean) {
  const rand = seeded(61);
  const holder = new THREE.Group();
  const count = high ? 16 : 7;
  const maps = [fogTexture(50), fogTexture(51), fogTexture(52)];
  for (let i = 0; i < count; i++) {
    const size = 10 + rand() * 10;
    const bank = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: maps[i % 3], color: 0xa3afc4, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    const a = (i / count) * Math.PI * 2 + rand() * 0.3;
    const r = 11 + rand() * 12;
    bank.rotation.x = -Math.PI / 2;
    bank.rotation.z = rand() * Math.PI;
    bank.position.set(Math.cos(a) * r, -0.35 + rand() * 0.6, Math.sin(a) * r);
    holder.add(bank);
  }
  scene.add(holder);
  return (t: number) => {
    holder.rotation.y = t * 0.004;
  };
}

/** A ruined arch: two pillars and a broken lintel. */
function arch(rand: () => number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const h = 4.2 + rand() * 1.2;
  for (const side of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, h, 0.9), mat);
    col.position.set(side * 1.7, h / 2 - 0.5, 0);
    g.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.7, 1.0), mat);
  lintel.position.set(-0.45, h - 0.15, 0);
  lintel.rotation.z = 0.08; // half fallen
  g.add(lintel);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function buildEnvironment(scene: THREE.Scene, high: boolean): Environment {
  scene.fog = new THREE.FogExp2(FOG_COLOR, 0.027);
  sky(scene);
  const moveClouds = moonAndClouds(scene, high);
  mountains(scene);
  ground(scene);
  plinth(scene);

  const rand = seeded(1234);
  const stoneTex = stoneTexture(9, '#3d3e43');
  stoneTex.repeat.set(2, 2);
  const stone = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xc4c4c8, roughness: 0.95, flatShading: true });
  const bark = new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 1 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.9 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.5, metalness: 0.8 });

  /** A spot around the board that does not block the players' views from either side. */
  const spot = (minR: number, maxR: number) => {
    for (;;) {
      const a = rand() * Math.PI * 2;
      const r = minR + rand() * (maxR - minR);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x) < 6 && Math.abs(z) < 14) continue; // keep both camera lines clear
      return { x, z, y: heightAt(x, z) - 0.6 };
    }
  };

  // A backdrop behind each player's opponent, where the top of the camera view lands:
  // an arch, broken walls, pillars and dead trees, fading into the fog.
  for (const side of [-1, 1]) {
    const at = (x: number, z: number) => ({ x, z: side * z, y: heightAt(x, side * z) - 0.6 });
    const place = (o: THREE.Object3D, x: number, z: number, turn = 0) => {
      const p = at(x, z);
      o.position.x = p.x;
      o.position.z = p.z;
      o.position.y += p.y;
      o.rotation.y += turn + (side < 0 ? 0 : Math.PI);
      scene.add(o);
    };
    place(arch(rand, stone), side * 3 - 1.5, 14.5, 0.2 * side);
    place(wall(rand, stone), -9.5 * side, 12.5, 0.5);
    place(wall(rand, stone), 10.5 * side, 16, -0.4);
    if (high) place(wall(rand, stone), 1 * side, 21, 0.1);
    const pillars: [number, number][] = high ? [[-6, 11], [7.5, 11.5], [-14, 17], [14, 12], [-4.5, 19], [17, 20]] : [[-6, 11], [7.5, 11.5], [14, 12]];
    for (const [x, z] of pillars) place(pillar(rand, stone), x, z);
    const trees: [number, number][] = high ? [[-17, 14], [9, 21], [-9, 24], [20, 16]] : [[-17, 14], [9, 21]];
    for (const [x, z] of trees) {
      const tree = deadTree(rand, bark);
      place(tree, x, z, rand() * Math.PI);
    }
    // Low ruins at the sides, around the braziers.
    place(pillar(rand, stone), side * 11, 2 + rand() * 4);
  }
  for (let i = 0; i < (high ? 14 : 6); i++) {
    const p = spot(7.2, 13);
    const s = spear(rand, wood, iron);
    s.position.set(p.x, p.y - 0.25, p.z);
    scene.add(s);
  }

  const flameMap = flameTexture();
  const braziers = [brazier(scene, -6.6, 0, stone, iron, flameMap, high), brazier(scene, 6.6, 0, stone, iron, flameMap, high)];
  const banners = [
    banner(scene, -7.2, -3.6, '#5a1414', '#1a1a1a', 41, wood), // a crimson banner
    banner(scene, 7.2, 3.6, '#161616', '#8f8a7c', 42, wood), // a black banner
  ];

  const updates: ((t: number, dt: number) => void)[] = [moveClouds, groundFog(scene, high)];
  if (high) {
    const sources = braziers.map((b) => new THREE.Vector3(b.light.parent!.position.x, 1.6, b.light.parent!.position.z));
    updates.push(particles(scene, 90, 0xff8a3a, 0.09, true, 0, sources));
    updates.push(particles(scene, 260, 0x9c9a96, 0.06, false, 26, []));
  }

  return {
    update(t, dt) {
      for (const b of braziers) {
        const n = Math.sin(t * 9 + b.seed) * 0.5 + Math.sin(t * 23.7 + b.seed * 2) * 0.3 + Math.sin(t * 4.1) * 0.2;
        b.light.intensity = b.base * (0.82 + 0.18 * n);
        b.flames.forEach((f, i) => {
          const k = Math.sin(t * (7 + i * 2.3) + b.seed + i) * 0.5 + 0.5;
          f.scale.set(0.45 + k * 0.2, 0.8 + k * 0.45, 1);
          f.position.y = 2.25 + k * 0.08;
          (f.material as THREE.SpriteMaterial).opacity = 0.7 + k * 0.3;
        });
      }
      for (const b of banners) {
        const pos = b.geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = b.rest[i * 3];
          const y = b.rest[i * 3 + 1];
          // The cloth hangs from the bar (y = 0): the lower it is, the more it moves.
          const free = Math.min(1, -y / 2.4);
          pos.setZ(i, Math.sin(t * 1.6 + x * 2.2 + y * 1.3 + b.phase) * 0.18 * free);
        }
        pos.needsUpdate = true;
      }
      for (const u of updates) u(t, dt);
    },
  };
}
