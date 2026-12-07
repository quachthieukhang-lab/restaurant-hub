import type * as THREE from "three";

/** Module `three` được import động ở component, truyền vào đây để không nằm trong bundle chính. */
type ThreeModule = typeof THREE;

export interface PhoScene {
  start: () => void;
  stop: () => void;
  /** Vị trí chuột chuẩn hoá về [-1, 1] để bát nghiêng theo. */
  setPointer: (x: number, y: number) => void;
  resize: () => void;
  dispose: () => void;
}

interface PhoSceneOptions {
  /** `false` khi người dùng bật giảm chuyển động: chỉ vẽ một khung tĩnh. */
  animate: boolean;
}

// Men đen bóng, viền vàng kim: hợp tông fine dining của landing (globals.css).
const COLOR = {
  ceramic: "#15110e",
  gold: "#c9a56b",
  caramel: "#c08a4f",
  wood: "#5e3820",
  broth: "#c7893a",
  beef: "#8a4535",
  noodle: "#f4ead8",
  scallion: "#7d9a45",
  herb: "#4f6b2c",
  steam: "#fff8ef",
  skyLight: "#fff4e6",
  groundLight: "#3a281c",
  keyLight: "#ffe2bf",
} as const;

const MAX_PIXEL_RATIO = 2;
const STEAM_COUNT = 70;
const BROTH_Y = 0.8;
const SPIN_SPEED = 0.18;
const TILT = { x: 0.14, z: 0.1 };
const EASE = 0.06;
const MAX_FRAME_DELTA = 0.1;

/** Mặt cắt bát (bán kính, chiều cao): mặt ngoài → miệng bát → mặt trong, quay quanh trục Y. */
const BOWL_PROFILE: [number, number][] = [
  [0, 0.02], [0.5, 0.02], [0.56, 0], [0.63, 0.07], [0.6, 0.14], [0.8, 0.2], [1.02, 0.38],
  [1.18, 0.62], [1.27, 0.88], [1.3, 0.98], [1.27, 1.03], [1.22, 1.0], [1.17, 0.9],
  [1.08, 0.66], [0.92, 0.44], [0.7, 0.3], [0.4, 0.24], [0, 0.22],
];

/** Số ngẫu nhiên có seed để cảnh giống nhau mỗi lần tải. */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function standard(three: ThreeModule, color: string, roughness: number): THREE.MeshStandardMaterial {
  return new three.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

/** Điểm ngẫu nhiên trên mặt nước dùng, tránh sát thành bát. */
function onBroth(rand: () => number, maxRadius: number): { x: number; z: number } {
  const r = Math.sqrt(rand()) * maxRadius;
  const a = rand() * Math.PI * 2;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r };
}

function buildBowl(three: ThreeModule): THREE.Group {
  const bowl = new three.Group();
  const profile = BOWL_PROFILE.map(([x, y]) => new three.Vector2(x, y));
  bowl.add(
    new three.Mesh(
      new three.LatheGeometry(profile, 96),
      new three.MeshPhysicalMaterial({
        color: COLOR.ceramic,
        roughness: 0.18,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        side: three.DoubleSide,
      }),
    ),
  );

  const bandMaterial = new three.MeshStandardMaterial({ color: COLOR.gold, roughness: 0.3, metalness: 0.6 });
  const bands: [radius: number, y: number, tube: number][] = [
    [1.285, 1.0, 0.02],
    [1.15, 0.55, 0.012],
    [1.105, 0.48, 0.008],
  ];
  for (const [radius, y, tube] of bands) {
    const band = new three.Mesh(new three.TorusGeometry(radius, tube, 10, 128), bandMaterial);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    bowl.add(band);
  }
  return bowl;
}

function buildBroth(three: ThreeModule): THREE.Group {
  const rand = seededRandom(7);
  const group = new three.Group();

  const broth = new three.Mesh(
    new three.CircleGeometry(1.13, 96),
    new three.MeshPhysicalMaterial({ color: COLOR.broth, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }),
  );
  broth.rotation.x = -Math.PI / 2;
  broth.position.y = BROTH_Y;
  group.add(broth);

  const noodleMaterial = standard(three, COLOR.noodle, 0.55);
  for (let i = 0; i < 16; i++) {
    const arc = Math.PI * (0.5 + rand() * 0.9);
    const noodle = new three.Mesh(new three.TorusGeometry(0.25 + rand() * 0.65, 0.02, 6, 48, arc), noodleMaterial);
    noodle.rotation.set(Math.PI / 2, 0, rand() * Math.PI * 2);
    noodle.position.y = BROTH_Y + 0.008 + rand() * 0.012;
    group.add(noodle);
  }

  const beefMaterial = standard(three, COLOR.beef, 0.75);
  for (let i = 0; i < 5; i++) {
    const { x, z } = onBroth(rand, 0.75);
    const slice = new three.Mesh(new three.CylinderGeometry(0.2, 0.2, 0.018, 20), beefMaterial);
    slice.scale.set(1.45, 1, 0.9 + rand() * 0.3);
    slice.position.set(x, BROTH_Y + 0.03, z);
    slice.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25);
    group.add(slice);
  }

  const scallionMaterial = standard(three, COLOR.scallion, 0.6);
  for (let i = 0; i < 22; i++) {
    const { x, z } = onBroth(rand, 0.95);
    const ring = new three.Mesh(new three.TorusGeometry(0.045, 0.014, 6, 14), scallionMaterial);
    ring.rotation.x = Math.PI / 2 + (rand() - 0.5) * 0.6;
    ring.position.set(x, BROTH_Y + 0.05, z);
    group.add(ring);
  }

  const herbMaterial = standard(three, COLOR.herb, 0.7);
  for (let i = 0; i < 9; i++) {
    const { x, z } = onBroth(rand, 0.8);
    const leaf = new three.Mesh(new three.SphereGeometry(1, 10, 6), herbMaterial);
    leaf.scale.set(0.1, 0.012, 0.065);
    leaf.position.set(x, BROTH_Y + 0.06, z);
    leaf.rotation.y = rand() * Math.PI;
    group.add(leaf);
  }
  return group;
}

function buildChopsticks(three: ThreeModule): THREE.Group {
  const group = new three.Group();
  const material = standard(three, COLOR.wood, 0.5);
  const sticks: [z: number, yaw: number][] = [
    [-0.12, 0.05],
    [0.06, -0.04],
  ];
  for (const [z, yaw] of sticks) {
    const stick = new three.Mesh(new three.CylinderGeometry(0.022, 0.034, 3.1, 12), material);
    stick.rotation.set(0, yaw, Math.PI / 2 - 0.1);
    stick.position.set(0.55, 1.12, z);
    group.add(stick);
  }
  return group;
}

/** Bóng mềm dưới bát, vẽ bằng gradient thay cho shadow map (rẻ hơn nhiều). */
function buildContactShadow(three: ThreeModule): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(0,0,0,0.55)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const shadow = new three.Mesh(
    new three.PlaneGeometry(3.4, 3.4),
    new three.MeshBasicMaterial({ map: new three.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.01;
  return shadow;
}

interface Steam {
  points: THREE.Points;
  update: (elapsed: number) => void;
}

/** Khói: hạt mềm bay lên, lắc nhẹ và mờ dần; shader nhỏ để mỗi hạt có độ mờ riêng. */
function buildSteam(three: ThreeModule, pixelRatio: number): Steam {
  const rand = seededRandom(42);
  const positions = new Float32Array(STEAM_COUNT * 3);
  const alphas = new Float32Array(STEAM_COUNT);
  const sizes = new Float32Array(STEAM_COUNT);
  const seeds = Array.from({ length: STEAM_COUNT }, () => ({
    phase: rand(),
    speed: 0.08 + rand() * 0.07,
    ...onBroth(rand, 0.75),
  }));

  const geometry = new three.BufferGeometry();
  geometry.setAttribute("position", new three.BufferAttribute(positions, 3));
  geometry.setAttribute("aAlpha", new three.BufferAttribute(alphas, 1));
  geometry.setAttribute("aSize", new three.BufferAttribute(sizes, 1));

  const material = new three.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uColor: { value: new three.Color(COLOR.steam) }, uPixelRatio: { value: pixelRatio } },
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      attribute float aSize;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (260.0 / -mvPosition.z);
        vAlpha = aAlpha;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vAlpha;
        if (a < 0.003) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  // Buffer của GPU: ghi đè tại chỗ mỗi khung hình là cách three.js cập nhật attribute.
  const update = (elapsed: number) => {
    seeds.forEach((s, i) => {
      const t = (elapsed * s.speed + s.phase) % 1;
      const sway = Math.sin(t * 5 + s.phase * 12) * 0.22 * t;
      positions[i * 3] = s.x * (1 - t * 0.4) + sway;
      positions[i * 3 + 1] = BROTH_Y + 0.1 + t * 2.4;
      positions[i * 3 + 2] = s.z * (1 - t * 0.4) + sway * 0.5;
      alphas[i] = Math.sin(t * Math.PI) * 0.32;
      sizes[i] = 0.5 + t * 1.6;
    });
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
  };
  update(0);
  return { points: new three.Points(geometry, material), update };
}

function addLights(three: ThreeModule, scene: THREE.Scene): void {
  scene.add(new three.HemisphereLight(COLOR.skyLight, COLOR.groundLight, 1.4));
  const key = new three.DirectionalLight(COLOR.keyLight, 2.4);
  key.position.set(3, 5, 4);
  scene.add(key);
  const rim = new three.DirectionalLight(COLOR.caramel, 1.6);
  rim.position.set(-3, 2.5, -4);
  scene.add(rim);
}

function disposeScene(scene: THREE.Scene): void {
  scene.traverse((object) => {
    if (!(object instanceof Object && "geometry" in object)) return;
    const mesh = object as THREE.Mesh;
    mesh.geometry.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      (material as THREE.MeshBasicMaterial).map?.dispose();
      material.dispose();
    }
  });
}

/**
 * Dựng cảnh "bát phở bốc khói" vào `container`. Ném lỗi nếu trình duyệt
 * không tạo được WebGL context (component sẽ hiện hình dự phòng).
 */
export function createPhoScene(three: ThreeModule, container: HTMLElement, options: PhoSceneOptions): PhoScene {
  const renderer = new three.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = three.ACESFilmicToneMapping;
  Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });
  container.appendChild(renderer.domElement);

  const scene = new three.Scene();
  const camera = new three.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 3.9, 5.6);
  camera.lookAt(0, 0.75, 0);

  const dish = new three.Group();
  dish.add(buildBowl(three), buildBroth(three), buildChopsticks(three), buildContactShadow(three));
  const steam = buildSteam(three, pixelRatio);
  scene.add(dish, steam.points);
  addLights(three, scene);

  const timer = new three.Timer();
  const pointer = { x: 0, y: 0 };
  let frame = 0;
  let running = false;

  const render = () => renderer.render(scene, camera);

  const tick = (timestamp: number) => {
    if (!running) return;
    timer.update(timestamp);
    const delta = Math.min(timer.getDelta(), MAX_FRAME_DELTA);
    dish.rotation.y += delta * SPIN_SPEED;
    dish.rotation.x += (pointer.y * TILT.x - dish.rotation.x) * EASE;
    dish.rotation.z += (-pointer.x * TILT.z - dish.rotation.z) * EASE;
    steam.update(timer.getElapsed());
    render();
    frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (!running) render();
  };

  resize();

  return {
    start: () => {
      if (running || !options.animate) return;
      running = true;
      frame = requestAnimationFrame(tick);
    },
    stop: () => {
      running = false;
      cancelAnimationFrame(frame);
    },
    setPointer: (x, y) => {
      pointer.x = x;
      pointer.y = y;
    },
    resize,
    dispose: () => {
      running = false;
      cancelAnimationFrame(frame);
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
