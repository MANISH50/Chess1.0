import * as THREE from 'three';

/**
 * The 3D chess pieces, built from code (no model files): most are "turned" like a wooden set,
 * from a side profile spun around the vertical axis. One board square is 1 unit wide.
 */

type Profile = [number, number][]; // [radius, height] from the bottom up

/** Points on a circle arc, for rounded heads and collars. Angles in degrees, -90 = bottom, 90 = top. */
function arc(cy: number, r: number, from: number, to: number, steps: number, cx = 0): Profile {
  const pts: Profile = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    pts.push([Math.max(0, cx + r * Math.cos(a)), cy + r * Math.sin(a)]);
  }
  return pts;
}

/** The shared foot: a wide base with two rings, like a Staunton set. */
const FOOT: Profile = [
  [0, 0],
  [0.37, 0],
  [0.38, 0.03],
  [0.37, 0.07],
  [0.33, 0.09],
  [0.33, 0.12],
  [0.29, 0.14],
];

export const PROFILES: Record<'p' | 'r' | 'b' | 'q' | 'k', Profile> = {
  p: [...FOOT, [0.2, 0.2], [0.14, 0.34], [0.12, 0.42], [0.2, 0.44], [0.2, 0.47], [0.11, 0.5], ...arc(0.62, 0.145, -60, 90, 10)],
  r: [...FOOT, [0.25, 0.2], [0.22, 0.4], [0.21, 0.58], [0.28, 0.62], [0.28, 0.65], [0.26, 0.67], [0.27, 0.8], [0.19, 0.8], [0.19, 0.74], [0, 0.74]],
  b: [
    ...FOOT,
    [0.21, 0.2],
    [0.15, 0.4],
    [0.13, 0.56],
    [0.23, 0.6],
    [0.23, 0.63],
    [0.12, 0.66],
    ...arc(0.8, 0.17, -55, 70, 10),
    [0.03, 0.99],
    ...arc(1.03, 0.045, -90, 90, 6),
  ],
  q: [
    ...FOOT,
    [0.22, 0.2],
    [0.16, 0.45],
    [0.14, 0.66],
    [0.24, 0.7],
    [0.24, 0.73],
    [0.14, 0.77],
    [0.17, 0.85],
    [0.27, 0.98],
    [0.25, 1.0],
    [0.15, 1.02],
    ...arc(1.1, 0.07, -60, 90, 6),
  ],
  k: [
    ...FOOT,
    [0.23, 0.2],
    [0.17, 0.48],
    [0.15, 0.72],
    [0.25, 0.76],
    [0.25, 0.79],
    [0.15, 0.83],
    [0.18, 0.92],
    [0.26, 1.02],
    [0.24, 1.05],
    [0.13, 1.1],
    [0.1, 1.14],
    [0, 1.15],
  ],
};

/** Side view of the knight's horse head, facing +x. */
export const KNIGHT_HEAD: Profile = [
  [-0.2, 0.2],
  [-0.25, 0.5],
  [-0.2, 0.78],
  [-0.1, 0.94],
  [-0.03, 1.08],
  [0.03, 0.97],
  [0.12, 0.92],
  [0.26, 0.76],
  [0.35, 0.6],
  [0.36, 0.52],
  [0.3, 0.47],
  [0.16, 0.5],
  [0.06, 0.44],
  [0.1, 0.3],
  [0.2, 0.2],
];

/** Height of each piece, for tests and for placing the check glow. */
export const PIECE_HEIGHT = { p: 0.77, n: 1.14, b: 1.08, r: 0.9, q: 1.17, k: 1.39 } as const;

export interface PieceMaterials {
  w: THREE.Material;
  b: THREE.Material;
}

function lathe(profile: Profile): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    40,
  );
}

function shadowed(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Builds one piece, standing on y = 0 and centred on x = z = 0. Knights face the other side. */
export function buildPiece(
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k',
  color: 'w' | 'b',
  materials: PieceMaterials,
  /** Extra turn for a knight's head, in radians (positive turns it to its left). */
  knightTurn?: number,
): THREE.Group {
  const mat = materials[color];
  const group = new THREE.Group();
  group.name = `${color}${type.toUpperCase()}`;

  if (type === 'n') {
    group.add(shadowed(new THREE.Mesh(lathe([...FOOT, [0.24, 0.2], [0.22, 0.24], [0, 0.24]]), mat)));
    const shape = new THREE.Shape(KNIGHT_HEAD.map(([u, v]) => new THREE.Vector2(u, v)));
    const head = new THREE.ExtrudeGeometry(shape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.045,
      bevelSegments: 5,
      curveSegments: 8,
    });
    head.translate(0, 0, -0.1);
    const headMesh = shadowed(new THREE.Mesh(head, mat));
    // +x is the face. White knights look toward Black (-z), Black knights toward White (+z),
    // turned a little toward the centre of the board so the player sees the horse's profile.
    headMesh.rotation.y = (color === 'w' ? Math.PI / 2 : -Math.PI / 2) + (knightTurn ?? 0);
    group.add(headMesh);
    // Eyes: two small dark studs, one on each side.
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.3 }));
      eye.position.set(0.15, 0.82, side * 0.17);
      headMesh.add(eye);
    }
    return group;
  }

  group.add(shadowed(new THREE.Mesh(lathe(PROFILES[type]), mat)));

  if (type === 'r') {
    // Battlements: six stone blocks around the top rim.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const block = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.08), mat));
      block.position.set(Math.cos(a) * 0.23, 0.85, Math.sin(a) * 0.23);
      block.rotation.y = -a;
      group.add(block);
    }
  }
  if (type === 'q') {
    // A crown of small points around the cup.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat));
      ball.position.set(Math.cos(a) * 0.25, 1.02, Math.sin(a) * 0.25);
      group.add(ball);
    }
  }
  if (type === 'k') {
    const upright = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.06), mat));
    upright.position.y = 1.26;
    const bar = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.06), mat));
    bar.position.y = 1.29;
    group.add(upright, bar);
  }
  return group;
}

/** The bounding height of a built piece, measured from its meshes. */
export function measureHeight(group: THREE.Object3D): number {
  return new THREE.Box3().setFromObject(group).max.y;
}
