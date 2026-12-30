import * as THREE from 'three';

// Pre-Racing Track — procedural 3D racing engine, HDRI lighting, body kits & crash physics.
const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.12, 1600);
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
$('viewport').appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
let currentEnvRT = null;

// --- Track & Vehicle Configurations ---
const tracks = [
  {
    name: 'HARBOR DISTRICT',
    sub: 'DYNAMIC GP CIRCUIT',
    theme: 'city',
    skyTop: 0x245685,
    skyMid: 0x7da4c4,
    skyHorizon: 0xf4c392,
    sunColor: 0xffe4b8,
    sunDir: [-0.55, 0.36, -0.75],
    fog: 0xd6bfa8,
    fogNear: 210,
    fogFar: 980,
    exposure: 1.08,
    // Smooth continuous 5-sector 3D GP circuit (zero self-pinched corners!)
    waterRange: [0.47, 0.66],
    bridgeRange: [0.835, 0.955],
    speedBumps: [0.22, 0.97],
    points: [
      [-150, 0.0, -148], [-40, 0.0, -152], [75, 0.0, -148],
      // Section A: Smooth fast technical S-curves into sweeping corner
      [155, 0.2, -108], [185, 0.5, -38], [145, 0.4, 10], [188, 0.2, 62], [156, 0.0, 134],
      // Section B: Shallow water crossing ford (dips smoothly below water surface y = -0.05)
      [92, -0.34, 170], [10, -0.38, 182], [-74, -0.32, 166],
      // Section C: Wide high-speed acceleration straight & banked sweeper
      [-156, 0.0, 140], [-228, 0.9, 92], [-256, 2.5, 16],
      // Section D: Uphill ramp -> Elevated Bridge (+8.6m) -> Clean sweeping descent (NO spike!)
      [-252, 6.4, -62], [-235, 8.6, -135],
      // Section E: Wide smooth final turn dropping cleanly to Start/Finish straight!
      [-202, 4.6, -162], [-176, 0.4, -154]
    ]
  },
  {
    name: 'ALPINE PASS',
    sub: 'ELEVATED MOUNTAIN CIRCUIT',
    theme: 'mountain',
    skyTop: 0x1d58a0,
    skyMid: 0x67a1db,
    skyHorizon: 0xd8e8f4,
    sunColor: 0xfff5e4,
    sunDir: [-0.45, 0.58, -0.68],
    fog: 0xc2d5e5,
    fogNear: 240,
    fogFar: 1080,
    exposure: 1.06,
    waterRange: [0.47, 0.66],
    bridgeRange: [0.835, 0.955],
    speedBumps: [0.22, 0.97],
    points: [
      [-150, 0.0, -148], [-40, 0.0, -162], [72, 0.6, -148],
      [152, 2.0, -108], [186, 3.8, -38], [144, 2.4, 10], [188, 1.0, 64], [154, 0.2, 138],
      [88, -0.35, 174], [6, -0.38, 186], [-78, -0.30, 166],
      [-160, 0.0, 138], [-234, 1.4, 88], [-258, 3.8, 12],
      [-252, 7.8, -64], [-235, 10.6, -136],
      [-202, 5.4, -164], [-176, 0.4, -156]
    ]
  },
  {
    name: 'NEON EXPRESS',
    sub: 'MIDNIGHT ELEVATED CIRCUIT',
    theme: 'night',
    skyTop: 0x050916,
    skyMid: 0x101c3a,
    skyHorizon: 0x3a2457,
    sunColor: 0x8bb4ff,
    sunDir: [0.4, 0.52, -0.76],
    fog: 0x14192e,
    fogNear: 130,
    fogFar: 780,
    exposure: 1.24,
    waterRange: [0.47, 0.66],
    bridgeRange: [0.835, 0.955],
    speedBumps: [0.22, 0.97],
    points: [
      [-150, 0.0, -148], [-40, 0.0, -152], [75, 0.0, -148],
      [155, 0.6, -108], [185, 1.2, -38], [145, 0.8, 10], [188, 0.3, 62], [156, 0.0, 134],
      [92, -0.35, 170], [10, -0.38, 182], [-74, -0.32, 166],
      [-156, 0.0, 140], [-228, 1.0, 92], [-256, 2.8, 16],
      [-252, 6.8, -62], [-235, 9.6, -135],
      [-202, 4.8, -162], [-176, 0.4, -154]
    ]
  }
];

const cars = [
  {
    name: 'VORTEX GT',
    kind: 'PERFORMANCE COUPE',
    color: 0xb81d24,
    accent: 0x11151a,
    caliper: 0xe6352e,
    rim: 0xaab4bc,
    wing: 'ducktail',
    stripe: false,
    plate: 'PRT-01',
    top: 265, acc: 58, handling: 78, brake: 79
  },
  {
    name: 'APEX R',
    kind: 'TRACK SPECIAL',
    color: 0xe9e8df,
    accent: 0x14191f,
    caliper: 0xc7ff41,
    rim: 0x262d33,
    wing: 'gt',
    stripe: true,
    plate: 'APEX-R',
    top: 280, acc: 68, handling: 91, brake: 89
  },
  {
    name: 'NIGHTFALL X',
    kind: 'GRAND TOURER',
    color: 0x152f59,
    accent: 0x182028,
    caliper: 0x25c9f0,
    rim: 0xc7d1d9,
    wing: 'lip',
    stripe: false,
    plate: 'NFX-03',
    top: 270, acc: 63, handling: 72, brake: 82
  },
  {
    name: 'SCORCH RS',
    kind: 'TWIN TURBO SPORT',
    color: 0xe08e12,
    accent: 0x17191c,
    caliper: 0xd92626,
    rim: 0x5c4c34,
    wing: 'gt',
    stripe: true,
    plate: 'SCH-RS',
    top: 290, acc: 77, handling: 76, brake: 73
  },
  {
    name: 'ONYX GT-R',
    kind: 'ALL-WHEEL DRIVE',
    color: 0x3a454d,
    accent: 0x101316,
    caliper: 0xc7ff41,
    rim: 0x7b8891,
    wing: 'mid',
    stripe: false,
    plate: 'ONYX-5',
    top: 275, acc: 70, handling: 87, brake: 91
  }
];

const modeNames = {
  quick: 'QUICK RACE',
  career: 'CAREER',
  timetrial: 'TIME TRIAL',
  freedrive: 'FREE DRIVE'
};

// --- Global State ---
let selectedCar = 0, selectedTrack = 0, difficulty = 'normal', mode = 'quick', phase = 'menu';
let selectedBodyKit = 'street', selectedNeon = 'cyan';
const neonHexMap = { off: null, cyan: 0x00e5ff, acid: 0xc7ff41, magenta: 0xff2e88, amber: 0xff9c1a, rgb: 0x00e5ff };
let soundOn = true, qualitySetting = 'high';
let trackCurve, trackLength = 1, roadWidth = 13.6;
const worldGroup = new THREE.Group();
const carGroup = new THREE.Group();
scene.add(worldGroup, carGroup);

let player = null, opponents = [], traffic = [], nitro = 100;
let raceClock = 0, playerDist = 0, previousDist = 0, lap = 1, checkpoint = 0;
let startDelay = 0, steer = 0, vel = 0, drift = 0, shake = 0, lateralOffset = 0;
let playerLatVel = 0, playerYawKnock = 0, playerDamage = 0, playerCrashCooldown = 0, impactFlash = 0;
let playerAirY = 0, playerVelY = 0, lastRoadSlope = 0, lastBumpHit = -1, inWaterFlag = false;
let waterSplashClock = 0, waterRippleClock = 0, waterSurfaceMesh = null;
let barrierSparkClock = 0, skidClock = 0, hoodSmokeClock = 0;
let freeDrive = false, cameraMode = 'chase', cameraDistance = 7.4, currentGear = 1, smokeClock = 0;
let lastFov = 60, isBraking = false, isBoosting = false;

let pedestrians = [], pedParts = null;
let crowdArmLeft = null, crowdArmRight = null, crowdWaveData = [];
let windTrees = [], animatedBillboards = [], signalBulbs = [], cityClouds = [];
let startLightMats = [], oceanMesh = null, beaconMats = [];
let sunLight = null, hemiLight = null, fillLight = null, skyMesh = null, showroomPad = null;

// Dynamic red edge-flash element for heavy crash impact feedback
const impactFxEl = document.createElement('div');
impactFxEl.style.cssText = 'position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 48%,rgba(255,48,28,0.58) 100%);transition:opacity 0.08s linear;';
document.getElementById('game')?.appendChild(impactFxEl);

let last = performance.now();
let audio = null, engineOsc = null, engineGain = null, tireOsc = null, tireGain = null;
let musicOsc = null, musicGain = null, musicTimer = null, musicStep = 0;

// Reusable math objects to avoid per-frame GC churn
const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _rightTmp = new THREE.Vector3();

// --- Shared Utility Helpers ---
const wrap01 = t => ((t % 1) + 1) % 1;
const mat = (color, rough = 0.65, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

// --- Dynamic Track Surface Helpers (variable width, banking, elevation, water crossing) ---
function smoothBand(u, a, b, fade = 0.04) {
  const s1 = THREE.MathUtils.smoothstep(u, a - fade, a + fade);
  const s2 = 1 - THREE.MathUtils.smoothstep(u, b - fade, b + fade);
  return Math.max(0, Math.min(1, s1 * s2));
}

function roadWidthAt(t) {
  const u = wrap01(t);
  let w = 13.6;
  // Section A (technical S-curves & hairpin): tighter
  w -= 1.6 * smoothBand(u, 0.22, 0.39, 0.035);
  // Section C (high-speed acceleration straight): wider!
  w += 3.2 * smoothBand(u, 0.60, 0.72, 0.035);
  // Section E (difficult narrow final sector): tighter technical finish!
  w -= 2.0 * smoothBand(u, 0.91, 0.975, 0.025);
  return w;
}

function bankAt(t) {
  const u = wrap01(t);
  let bank = 0;
  bank += 0.145 * smoothBand(u, 0.63, 0.73, 0.035); // fast banked sweeper (~8.3 deg)
  bank -= 0.115 * smoothBand(u, 0.24, 0.36, 0.03);  // hairpin counter-bank (~6.6 deg)
  bank += 0.105 * smoothBand(u, 0.915, 0.965, 0.02); // banked final turn
  return bank;
}

function waterDepthAt(t) {
  const cfg = tracks[selectedTrack];
  const wr = cfg?.waterRange || [0.435, 0.585];
  return smoothBand(wrap01(t), wr[0], wr[1], 0.022);
}

function isBridgeAt(t) {
  const cfg = tracks[selectedTrack];
  const br = cfg?.bridgeRange || [0.72, 0.89];
  const u = wrap01(t);
  return u >= br[0] && u <= br[1];
}

// Track-wide XZ clearance cache so NO building, tree, or stadium stand can EVER overlap ANY road segment!
let _clearanceSamples = [];
function rebuildClearanceCache() {
  _clearanceSamples = [];
  const count = 200;
  for (let i = 0; i < count; i++) {
    const p = trackCurve.getPointAt(i / count);
    _clearanceSamples.push({ x: p.x, z: p.z, hw: roadWidthAt(i / count) * 0.5 });
  }
}

function isTooCloseToTrack(x, z, extraMargin = 10) {
  for (let i = 0; i < _clearanceSamples.length; i++) {
    const s = _clearanceSamples[i];
    const minDist = s.hw + extraMargin;
    const dx = x - s.x;
    const dz = z - s.z;
    if (dx * dx + dz * dz < minDist * minDist) return true;
  }
  return false;
}

function pointAt(t, side = 0, out = new THREE.Vector3()) {
  const u = wrap01(t);
  trackCurve.getPointAt(u, out);
  trackCurve.getTangentAt(u, _vecB).normalize();
  _rightTmp.set(-_vecB.z, 0, _vecB.x).normalize();
  const bank = bankAt(u);
  out.addScaledVector(_rightTmp, side * Math.cos(bank));
  out.y += Math.sin(bank) * side;
  return out;
}

// Ground-level point (y = 0) for buildings, stadium, trees, and pedestrians so they never float on bridges
function groundPointAt(t, side = 0, out = new THREE.Vector3()) {
  pointAt(t, side, out);
  out.y = 0;
  return out;
}

function tangentAt(t, out = new THREE.Vector3()) {
  return trackCurve.getTangentAt(wrap01(t), out).normalize();
}

function disposeObject(obj) {
  if (!obj) return;
  obj.traverse(node => {
    if (node.geometry) node.geometry.dispose();
    if (node.material) {
      const list = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of list) {
        for (const v of Object.values(m)) {
          if (v && v.isTexture && !v.userData?.shared) v.dispose();
        }
        m.dispose();
      }
    }
  });
}

function clearGroup(group) {
  while (group.children.length) {
    disposeObject(group.children.pop());
  }
}

// --- Shared Procedural Textures (generated once & reused) ---
function createSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(235,240,245,0.85)');
  g.addColorStop(0.45, 'rgba(205,212,218,0.42)');
  g.addColorStop(1, 'rgba(180,188,195,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.userData.shared = true;
  return tex;
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 256);
  ctx.save();
  ctx.translate(64, 128);
  ctx.scale(1, 2.0);
  const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
  g.addColorStop(0, 'rgba(0,0,0,0.82)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.48)');
  g.addColorStop(0.85, 'rgba(0,0,0,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.userData.shared = true;
  return tex;
}

function createGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.userData.shared = true;
  return tex;
}

function createHeadlightConeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, 'rgba(210,235,255,0.58)');
  g.addColorStop(0.45, 'rgba(180,220,255,0.2)');
  g.addColorStop(1, 'rgba(160,210,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(52, 256);
  ctx.lineTo(76, 256);
  ctx.lineTo(124, 0);
  ctx.lineTo(4, 0);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.userData.shared = true;
  return tex;
}

function createPlateTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7edf0';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#18448a';
  ctx.fillRect(0, 0, 26, 64);
  ctx.strokeStyle = '#181e24';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#11161c';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 140, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCarbonTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#15191e';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = alt ? '#232a32' : '#12161b';
      ctx.fillRect(x, y, 4, 4);
      ctx.fillRect(x + 4, y + 4, 4, 4);
      ctx.fillStyle = alt ? '#1a2026' : '#2a323b';
      ctx.fillRect(x + 4, y, 4, 4);
      ctx.fillRect(x, y + 4, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.userData.shared = true;
  return tex;
}

function createCheckeredTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const sq = 32;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 512; x += sq) {
      const w = ((x / sq) + (y / sq)) % 2 === 0;
      ctx.fillStyle = w ? '#eef2f5' : '#14191e';
      ctx.fillRect(x, y, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  return tex;
}

function createAsphaltTextures(theme) {
  const size = 512;
  const colorC = document.createElement('canvas');
  const roughC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  colorC.width = colorC.height = roughC.width = roughC.height = bumpC.width = bumpC.height = size;
  const cc = colorC.getContext('2d');
  const rc = roughC.getContext('2d');
  const bc = bumpC.getContext('2d');

  const cImg = cc.createImageData(size, size);
  const rImg = rc.createImageData(size, size);
  const bImg = bc.createImageData(size, size);

  const isNight = theme === 'night';
  const baseTone = isNight ? 34 : theme === 'mountain' ? 54 : 46;

  // Note: U goes along road length, V goes across road width (0..1)
  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Two darkened tire-wear tracks per lane across road width
    const wear =
      Math.exp(-Math.pow((v - 0.21) / 0.055, 2)) +
      Math.exp(-Math.pow((v - 0.34) / 0.055, 2)) +
      Math.exp(-Math.pow((v - 0.66) / 0.055, 2)) +
      Math.exp(-Math.pow((v - 0.79) / 0.055, 2));
    const edgeShade = Math.max(0, 1 - Math.abs(v - 0.5) * 1.95);

    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = Math.sin(x * 0.11 + y * 0.04) * Math.cos(y * 0.09 - x * 0.03);
      const grain = (Math.random() - 0.5) * 28;
      const speckle = Math.random() > 0.96 ? 26 : Math.random() < 0.04 ? -20 : 0;

      const cVal = THREE.MathUtils.clamp(baseTone + grain + n1 * 4 + speckle - wear * 12 + edgeShade * 4, 18, 120);
      cImg.data[idx] = cVal;
      cImg.data[idx + 1] = cVal + (isNight ? 3 : 1);
      cImg.data[idx + 2] = cVal + (isNight ? 9 : 2);
      cImg.data[idx + 3] = 255;

      // Wet patches at night give glossy reflections of neon & headlights
      const puddle = isNight ? Math.max(0, n1 - 0.12) * 1.25 : 0;
      const roughVal = THREE.MathUtils.clamp((isNight ? 148 : 210) - wear * 55 - puddle * 115 + grain * 0.7, 28, 245);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;

      const bumpVal = THREE.MathUtils.clamp(128 + grain * 1.8 + speckle * 1.4, 20, 240);
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bumpVal;
      bImg.data[idx + 3] = 255;
    }
  }
  cc.putImageData(cImg, 0, 0);
  rc.putImageData(rImg, 0, 0);
  bc.putImageData(bImg, 0, 0);

  // Subtle asphalt cracks & aggregate streaks
  cc.strokeStyle = 'rgba(10,12,15,0.22)';
  for (let i = 0; i < 18; i++) {
    cc.lineWidth = Math.random() * 1.4 + 0.5;
    let px = Math.random() * size, py = Math.random() * size;
    cc.beginPath();
    cc.moveTo(px, py);
    for (let s = 0; s < 5; s++) {
      px += (Math.random() - 0.5) * 32;
      py += (Math.random() - 0.5) * 28;
      cc.lineTo(px, py);
    }
    cc.stroke();
  }

  // Painted solid edge lines & subtle dashed center/lane lines right into the road texture
  const drawEdgeLine = (yPos, color, width) => {
    cc.fillStyle = color;
    cc.fillRect(0, yPos - width / 2, size, width);
    rc.fillStyle = '#c8c8c8';
    rc.fillRect(0, yPos - width / 2, size, width);
  };
  drawEdgeLine(size * 0.048, isNight ? 'rgba(40,215,255,0.92)' : 'rgba(232,230,224,0.92)', 7);
  drawEdgeLine(size * 0.952, isNight ? 'rgba(40,215,255,0.92)' : 'rgba(232,230,224,0.92)', 7);

  // Double center divider or dashed highway markings
  if (theme === 'mountain') {
    drawEdgeLine(size * 0.491, 'rgba(235,186,44,0.9)', 4.5);
    drawEdgeLine(size * 0.509, 'rgba(235,186,44,0.9)', 4.5);
  } else {
    cc.fillStyle = isNight ? 'rgba(255,214,102,0.85)' : 'rgba(236,236,230,0.82)';
    for (let x = 24; x < size; x += 128) {
      cc.fillRect(x, size * 0.5 - 3, 58, 6);
    }
    cc.fillStyle = isNight ? 'rgba(210,235,255,0.45)' : 'rgba(236,236,230,0.5)';
    for (let x = 10; x < size; x += 170) {
      cc.fillRect(x, size * 0.27 - 2, 46, 4);
      cc.fillRect(x, size * 0.73 - 2, 46, 4);
    }
  }

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const setup = (canvas, isColor) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = maxAniso;
    return t;
  };
  return {
    map: setup(colorC, true),
    roughnessMap: setup(roughC, false),
    bumpMap: setup(bumpC, false)
  };
}

function createGroundTexture(theme) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  // Base organic fill (NO periodic sin/cos stripes!)
  if (theme === 'night') {
    ctx.fillStyle = '#181e2c';
  } else if (theme === 'mountain') {
    ctx.fillStyle = '#4c6642';
  } else {
    ctx.fillStyle = '#505c4d';
  }
  ctx.fillRect(0, 0, size, size);

  // Soft natural blotches for grass/soil/concrete variation (zero moire striping!)
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 34;
    if (theme === 'night') {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(42,52,78,0.12)' : 'rgba(12,16,24,0.16)';
    } else if (theme === 'mountain') {
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(98,128,78,0.16)' : 'rgba(56,74,44,0.16)';
    } else {
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(102,116,92,0.15)' : 'rgba(62,72,58,0.15)';
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine tactile blade/pebble grain
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }
  if (theme === 'night') {
    ctx.strokeStyle = 'rgba(55,75,110,0.18)';
    ctx.lineWidth = 1;
    for (let p = 0; p < size; p += 128) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(18, 18);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

function createFacadeTextures(night) {
  const w = 512, h = 512;
  const colC = document.createElement('canvas');
  const emC = document.createElement('canvas');
  const rghC = document.createElement('canvas');
  colC.width = emC.width = rghC.width = w;
  colC.height = emC.height = rghC.height = h;
  const cc = colC.getContext('2d');
  const ec = emC.getContext('2d');
  const rc = rghC.getContext('2d');

  // Structural concrete/aluminum mullions
  cc.fillStyle = night ? '#263042' : '#6f7982';
  cc.fillRect(0, 0, w, h);
  ec.fillStyle = '#000000';
  ec.fillRect(0, 0, w, h);
  rc.fillStyle = '#d4d4d4';
  rc.fillRect(0, 0, w, h);

  const cols = 8, rows = 12;
  const cellW = w / cols, cellH = h / rows;
  let seed = night ? 4419 : 9213;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const warmPalette = ['#ffd594', '#ffe8be', '#ffb973', '#9ce6ff', '#ff80c4'];
  for (let r = 0; r < rows; r++) {
    // Horizontal floor spandrel band
    cc.fillStyle = night ? '#1b2230' : '#4f5a63';
    cc.fillRect(0, r * cellH, w, 7);
    for (let c = 0; c < cols; c++) {
      const px = c * cellW + 6;
      const py = r * cellH + 9;
      const pw = cellW - 12;
      const ph = cellH - 13;
      const litChance = night ? 0.38 : 0.14;
      const isLit = rand() < litChance;
      if (isLit) {
        const col = warmPalette[Math.floor(rand() * (night ? 5 : 2))];
        cc.fillStyle = night ? col : '#a8c2ce';
        cc.fillRect(px, py, pw, ph);
        ec.fillStyle = col;
        ec.globalAlpha = night ? (0.45 + rand() * 0.55) : (0.14 + rand() * 0.16);
        ec.fillRect(px, py, pw, ph);
        ec.globalAlpha = 1;
      } else {
        const g = cc.createLinearGradient(px, py, px, py + ph);
        if (night) {
          g.addColorStop(0, '#1e334f');
          g.addColorStop(1, '#101d30');
        } else {
          g.addColorStop(0, '#88a9bd');
          g.addColorStop(0.5, '#597689');
          g.addColorStop(1, '#394f5e');
        }
        cc.fillStyle = g;
        cc.fillRect(px, py, pw, ph);
      }
      // Subtle curtain / blind variation
      if (!isLit && rand() > 0.65) {
        cc.fillStyle = night ? 'rgba(10,16,28,0.45)' : 'rgba(220,232,240,0.22)';
        cc.fillRect(px, py, pw, ph * (0.25 + rand() * 0.45));
      }
      // Glossy glass roughness
      rc.fillStyle = '#242424';
      rc.fillRect(px, py, pw, ph);
    }
  }

  const setup = (canvas, isColor) => {
    const t = new THREE.CanvasTexture(canvas);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  };
  return {
    map: setup(colC, true),
    emissiveMap: setup(emC, true),
    roughnessMap: setup(rghC, false)
  };
}

function createTextPlane(text, fg = '#11180c', bg = null, width = 12, height = 1.1) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.fillStyle = fg;
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide })
  );
}

const sharedSmokeTex = createSmokeTexture();
const sharedShadowTex = createContactShadowTexture();
const sharedGlowTex = createGlowTexture();
const sharedHeadlightTex = createHeadlightConeTexture();
function createNeonPoolTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  ctx.save();
  ctx.translate(128, 256);
  ctx.scale(1.0, 2.05);
  const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 120);
  g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.22)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.userData.shared = true;
  return tex;
}

function createTireShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.95)');
  g.addColorStop(0.6, 'rgba(0,0,0,0.58)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.userData.shared = true;
  return tex;
}

const sharedCarbonTex = createCarbonTexture();
const sharedCheckerTex = createCheckeredTexture();
const sharedNeonPoolTex = createNeonPoolTexture();
const sharedTireShadowTex = createTireShadowTexture();

// Smoke Particle System (soft wispy radial sprites)
const smokeCapacity = 220;
const smokePositions = new Float32Array(smokeCapacity * 3);
const smokeGeometry = new THREE.BufferGeometry();
smokeGeometry.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3).setUsage(THREE.DynamicDrawUsage));
const smokePoints = new THREE.Points(
  smokeGeometry,
  new THREE.PointsMaterial({
    map: sharedSmokeTex,
    color: 0xd9e0e6,
    size: 2.3,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    sizeAttenuation: true
  })
);
scene.add(smokePoints);
// --- Fast 6-Tap GPU Shader Post-Process Motion Blur Pass (razor-sharp center + smooth edge streaks) ---
let postRT = null;
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uBlur: { value: 0.0 },
    uBoost: { value: 0.0 },
    uCenter: { value: new THREE.Vector2(0.5, 0.46) }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uBlur;
    uniform float uBoost;
    uniform vec2 uCenter;
    varying vec2 vUv;
    void main() {
      vec2 toEdge = vUv - uCenter;
      float dist = length(toEdge);
      float mask = smoothstep(0.24, 0.8, dist);
      float amt = uBlur * mask * 0.025;
      // Fast 6-tap radial zoom blur (cuts GPU texture fetches by >60% vs 10-tap RGB loop!)
      vec3 acc = vec3(0.0);
      for (float i = 0.0; i < 6.0; i++) {
        float f = i * 0.2;
        acc += texture2D(tDiffuse, vUv - toEdge * amt * f).rgb;
      }
      vec3 col = acc * 0.1666667;
      // Lightweight chromatic edge tint on boost/high speed (just 2 extra fetches)
      float ca = amt * 0.35 + uBoost * 0.0028 * mask;
      if (ca > 0.0004) {
        col.r = mix(col.r, texture2D(tDiffuse, vUv + toEdge * ca).r, 0.55);
        col.b = mix(col.b, texture2D(tDiffuse, vUv - toEdge * ca).b, 0.55);
      }
      col += vec3(0.05, 0.34, 0.52) * uBoost * mask * 0.24;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

function rebuildPostTarget() {
  if (postRT) postRT.dispose();
  const pr = Math.max(0.5, renderer.getPixelRatio() * 0.65);
  postRT = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(innerWidth * pr)),
    Math.max(1, Math.floor(innerHeight * pr)),
    {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType
    }
  );
  postMat.uniforms.tDiffuse.value = postRT.texture;
}
rebuildPostTarget();

const smokeParticles = [];

// Metallic Collision Sparks Particle System
const sparkCapacity = 160;
const sparkPositions = new Float32Array(sparkCapacity * 3);
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3).setUsage(THREE.DynamicDrawUsage));
const sparkPoints = new THREE.Points(
  sparkGeo,
  new THREE.PointsMaterial({
    map: sharedGlowTex,
    color: 0xffbe48,
    size: 0.72,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  })
);
scene.add(sparkPoints);
const sparkParticles = [];

// Flying Crash Debris Shards (small tumbling paint/carbon chips)
const debrisCapacity = 60;
const debrisMesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.14, 0.04, 0.18),
  new THREE.MeshStandardMaterial({ color: 0x333840, roughness: 0.5, metalness: 0.6 }),
  debrisCapacity
);
debrisMesh.count = 0;
debrisMesh.frustumCulled = false;
scene.add(debrisMesh);
const debrisItems = [];

// Persistent Asphalt Tire Skid Marks (ring buffer)
const skidCapacity = 360;
const skidMesh = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.32, 1.4),
  new THREE.MeshBasicMaterial({ color: 0x090b0d, transparent: true, opacity: 0.52, depthWrite: false }),
  skidCapacity
);
skidMesh.count = 0;
skidMesh.frustumCulled = false;
scene.add(skidMesh);
let skidWriteIdx = 0;

function spawnSparks(origin, baseVel, count = 18) {
  for (let i = 0; i < count; i++) {
    sparkParticles.push({
      p: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.45, Math.random() * 0.25, (Math.random() - 0.5) * 0.45)),
      v: new THREE.Vector3(
        baseVel.x + (Math.random() - 0.5) * 14,
        2.5 + Math.random() * 7.5,
        baseVel.z + (Math.random() - 0.5) * 14
      ),
      age: 0,
      life: 0.24 + Math.random() * 0.36
    });
  }
}

function spawnDebris(origin, colorHex, count = 8) {
  for (let i = 0; i < count; i++) {
    debrisItems.push({
      p: origin.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.2 + Math.random() * 0.35, (Math.random() - 0.5) * 0.6)),
      v: new THREE.Vector3((Math.random() - 0.5) * 16, 4 + Math.random() * 7, (Math.random() - 0.5) * 16),
      rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      spin: new THREE.Vector3((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18),
      color: i % 2 === 0 ? colorHex : 0x16191e,
      age: 0,
      life: 0.8 + Math.random() * 0.9
    });
  }
  while (debrisItems.length > debrisCapacity) debrisItems.shift();
}

function stampSkidPair(carObj) {
  const yaw = carObj.rotation.y;
  for (const side of [-0.98, 0.98]) {
    const wp = carObj.localToWorld(new THREE.Vector3(side, 0.036, 1.32));
    _dummy.position.set(wp.x, 0.036, wp.z);
    _dummy.rotation.set(-Math.PI / 2, 0, yaw);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    skidMesh.setMatrixAt(skidWriteIdx % skidCapacity, _dummy.matrix);
    skidWriteIdx++;
  }
  skidMesh.count = Math.min(skidCapacity, skidWriteIdx);
  skidMesh.instanceMatrix.needsUpdate = true;
}

function updateCrashVfx(dt) {
  // Sparks
  for (let i = sparkParticles.length - 1; i >= 0; i--) {
    const s = sparkParticles[i];
    s.age += dt;
    if (s.age >= s.life) {
      sparkParticles.splice(i, 1);
      continue;
    }
    s.v.y -= 20 * dt;
    s.p.addScaledVector(s.v, dt);
    if (s.p.y < 0.04) {
      s.p.y = 0.04;
      s.v.y *= -0.45;
      s.v.x *= 0.8;
      s.v.z *= 0.8;
    }
  }
  while (sparkParticles.length > sparkCapacity) sparkParticles.shift();
  for (let i = 0; i < sparkCapacity; i++) {
    const s = sparkParticles[i];
    sparkPositions[i * 3] = s ? s.p.x : 0;
    sparkPositions[i * 3 + 1] = s ? s.p.y : -100;
    sparkPositions[i * 3 + 2] = s ? s.p.z : 0;
  }
  sparkGeo.attributes.position.needsUpdate = true;
  sparkGeo.setDrawRange(0, sparkParticles.length);

  // Debris shards
  for (let i = debrisItems.length - 1; i >= 0; i--) {
    const d = debrisItems[i];
    d.age += dt;
    if (d.age >= d.life) {
      debrisItems.splice(i, 1);
      continue;
    }
    d.v.y -= 18 * dt;
    d.p.addScaledVector(d.v, dt);
    d.rot.x += d.spin.x * dt;
    d.rot.y += d.spin.y * dt;
    d.rot.z += d.spin.z * dt;
    if (d.p.y < 0.04) {
      d.p.y = 0.04;
      d.v.y *= -0.35;
      d.v.x *= 0.72;
      d.v.z *= 0.72;
    }
  }
  for (let i = 0; i < debrisItems.length; i++) {
    const d = debrisItems[i];
    _dummy.position.copy(d.p);
    _dummy.rotation.copy(d.rot);
    _dummy.scale.setScalar(Math.max(0.2, 1 - d.age / d.life));
    _dummy.updateMatrix();
    debrisMesh.setMatrixAt(i, _dummy.matrix);
    debrisMesh.setColorAt(i, new THREE.Color(d.color));
  }
  debrisMesh.count = debrisItems.length;
  debrisMesh.instanceMatrix.needsUpdate = true;
  if (debrisMesh.instanceColor && debrisItems.length > 0) debrisMesh.instanceColor.needsUpdate = true;
}

// --- Particle-Based Water Splash & Expanding Ripple Ring System ---
const waterSplashCapacity = 240;
const waterSplashPositions = new Float32Array(waterSplashCapacity * 3);
const waterSplashGeo = new THREE.BufferGeometry();
waterSplashGeo.setAttribute('position', new THREE.BufferAttribute(waterSplashPositions, 3).setUsage(THREE.DynamicDrawUsage));
const waterSplashPoints = new THREE.Points(
  waterSplashGeo,
  new THREE.PointsMaterial({
    map: sharedSmokeTex,
    color: 0xdff6ff,
    size: 1.55,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    sizeAttenuation: true
  })
);
scene.add(waterSplashPoints);
const waterSplashParticles = [];

const waterRippleCapacity = 56;
const waterRippleGeo = new THREE.RingGeometry(0.45, 0.72, 24);
const waterRippleMat = new THREE.MeshBasicMaterial({
  color: 0xe6f9ff,
  transparent: true,
  opacity: 0.48,
  depthWrite: false,
  side: THREE.DoubleSide
});
const waterRippleMesh = new THREE.InstancedMesh(waterRippleGeo, waterRippleMat, waterRippleCapacity);
waterRippleMesh.count = 0;
waterRippleMesh.frustumCulled = false;
scene.add(waterRippleMesh);
const waterRipples = [];

function spawnWaterSplashes(carObj, speedMs, perWheel = 3) {
  const intensity = THREE.MathUtils.clamp(speedMs / 48, 0.3, 1.35);
  const wheelLocals = [
    [-1.08, 0.16, -1.3],
    [ 1.08, 0.16, -1.3],
    [-1.12, 0.16,  1.25],
    [ 1.12, 0.16,  1.25]
  ];
  const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(carObj.quaternion);
  const backVec = new THREE.Vector3(0, 0, 1).applyQuaternion(carObj.quaternion);
  for (let w = 0; w < 4; w++) {
    const [lx, ly, lz] = wheelLocals[w];
    const sideDir = lx < 0 ? -1 : 1;
    const wp = carObj.localToWorld(new THREE.Vector3(lx, ly, lz));
    for (let k = 0; k < perWheel; k++) {
      const spread = (3.2 + Math.random() * 5.2) * intensity * sideDir;
      const lift = (2.8 + Math.random() * 4.8) * intensity;
      const trail = (1.5 + Math.random() * 4.0) * intensity;
      waterSplashParticles.push({
        p: wp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.05, (Math.random() - 0.5) * 0.3)),
        v: rightVec.clone().multiplyScalar(spread)
          .addScaledVector(backVec, trail)
          .add(new THREE.Vector3(0, lift, 0)),
        age: 0,
        life: 0.34 + Math.random() * 0.32
      });
    }
  }
  while (waterSplashParticles.length > waterSplashCapacity) waterSplashParticles.shift();
}

function spawnWaterRipple(x, y, z, baseScale = 1.0) {
  waterRipples.push({ x, y, z, scale: baseScale, age: 0, life: 0.72 + Math.random() * 0.3 });
  while (waterRipples.length > waterRippleCapacity) waterRipples.shift();
}

function updateWaterVfx(dt) {
  for (let i = waterSplashParticles.length - 1; i >= 0; i--) {
    const p = waterSplashParticles[i];
    p.age += dt;
    if (p.age >= p.life) {
      waterSplashParticles.splice(i, 1);
      continue;
    }
    p.v.y -= 15.5 * dt;
    p.p.addScaledVector(p.v, dt);
  }
  for (let i = 0; i < waterSplashCapacity; i++) {
    const p = waterSplashParticles[i];
    waterSplashPositions[i * 3] = p ? p.p.x : 0;
    waterSplashPositions[i * 3 + 1] = p ? p.p.y : -100;
    waterSplashPositions[i * 3 + 2] = p ? p.p.z : 0;
  }
  waterSplashGeo.attributes.position.needsUpdate = true;
  waterSplashGeo.setDrawRange(0, waterSplashParticles.length);

  for (let i = waterRipples.length - 1; i >= 0; i--) {
    const r = waterRipples[i];
    r.age += dt;
    if (r.age >= r.life) {
      waterRipples.splice(i, 1);
      continue;
    }
    const k = r.age / r.life;
    const sc = r.scale * (1 + k * 4.4);
    _dummy.position.set(r.x, r.y, r.z);
    _dummy.rotation.set(-Math.PI / 2, 0, 0);
    _dummy.scale.set(sc, sc, 1);
    _dummy.updateMatrix();
    waterRippleMesh.setMatrixAt(i, _dummy.matrix);
  }
  waterRippleMesh.count = waterRipples.length;
  waterRippleMesh.instanceMatrix.needsUpdate = true;
}

// --- Sky Dome & Dynamic Track-Matched IBL Environment ---
function makeSkyDome(cfg) {
  const sunDir = new THREE.Vector3(...cfg.sunDir).normalize();
  const isNight = cfg.theme === 'night';
  const matSky = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(cfg.skyTop) },
      midColor: { value: new THREE.Color(cfg.skyMid) },
      horizonColor: { value: new THREE.Color(cfg.skyHorizon) },
      sunDir: { value: sunDir },
      sunColor: { value: new THREE.Color(isNight ? 0xbcd4ff : 0xfff3d4) },
      isNight: { value: isNight ? 1.0 : 0.0 }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float isNight;
      varying vec3 vWorldDir;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, pow(h, 0.42));
        col = mix(col, topColor, pow(h, 1.15));
        float sunAmt = max(dot(d, sunDir), 0.0);
        if (isNight < 0.5) {
          col += sunColor * pow(sunAmt, 12.0) * 0.35;
          col += sunColor * pow(sunAmt, 360.0) * 1.45;
          // Warm horizon scattering glow
          col += vec3(1.0, 0.68, 0.38) * pow(1.0 - h, 5.0) * pow(sunAmt, 2.0) * 0.28;
        } else {
          // Subtle moon halo & starfield
          col += vec3(0.55, 0.7, 1.0) * pow(sunAmt, 48.0) * 0.3;
          col += vec3(0.95, 0.97, 1.0) * smoothstep(0.9985, 0.9994, sunAmt) * 1.25;
          float star = hash(floor(d * 320.0));
          float stars = step(0.9955, star) * smoothstep(0.08, 0.35, h);
          col += vec3(0.85, 0.9, 1.0) * stars * 0.9;
          // Distant city horizon neon glow
          col += mix(vec3(0.16, 0.36, 0.65), vec3(0.65, 0.18, 0.48), 0.5 + 0.5 * d.x) * pow(1.0 - h, 6.0) * 0.35;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(new THREE.SphereGeometry(1150, 32, 20), matSky);
}

// TRUE Procedural HDRI Equirectangular Float Environment Map (radiance > 1.0!)
function buildProceduralHDRI(cfg) {
  const W = 256, H = 128;
  const data = new Float32Array(W * H * 4);
  const top = new THREE.Color(cfg.skyTop);
  const mid = new THREE.Color(cfg.skyMid);
  const hor = new THREE.Color(cfg.skyHorizon);
  const sunCol = new THREE.Color(cfg.sunColor);
  const sunDir = new THREE.Vector3(...cfg.sunDir).normalize();
  const isNight = cfg.theme === 'night';
  const dir = new THREE.Vector3();

  for (let y = 0; y < H; y++) {
    const v = 1.0 - (y + 0.5) / H; // 1 = zenith, 0 = nadir
    const theta = (1.0 - v) * Math.PI;
    const sinT = Math.sin(theta), cosT = Math.cos(theta);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const phi = u * Math.PI * 2.0;
      dir.set(-sinT * Math.sin(phi), cosT, -sinT * Math.cos(phi));

      let r = 0, g = 0, b = 0;
      if (dir.y >= 0) {
        const h = dir.y;
        const kMid = Math.pow(h, 0.42);
        const kTop = Math.pow(h, 1.2);
        const base = isNight ? 0.5 : 1.05;
        r = (hor.r * (1 - kMid) + mid.r * kMid) * (1 - kTop) + top.r * kTop;
        g = (hor.g * (1 - kMid) + mid.g * kMid) * (1 - kTop) + top.g * kTop;
        b = (hor.b * (1 - kMid) + mid.b * kMid) * (1 - kTop) + top.b * kTop;
        r *= base; g *= base; b *= base;

        // HDR Solar Disc + Mie Halo (values >> 1.0 give crisp ACESFilmic specular glints!)
        const sd = Math.max(0, dir.dot(sunDir));
        const halo = Math.pow(sd, isNight ? 28 : 10) * (isNight ? 1.4 : 2.2);
        const disc = Math.pow(sd, isNight ? 240 : 180) * (isNight ? 5.5 : 16.0);
        r += sunCol.r * (halo + disc);
        g += sunCol.g * (halo + disc);
        b += sunCol.b * (halo + disc);

        // Soft studio-style overhead/side skylight bands for crisp automotive reflections
        if (Math.abs(dir.y - 0.55) < 0.08 && Math.abs(Math.sin(phi * 2.0)) > 0.65) {
          const boost = isNight ? 2.4 : 2.2;
          r += (isNight ? 0.0 : 1.0) * boost;
          g += (isNight ? 0.85 : 0.98) * boost;
          b += (isNight ? 1.0 : 0.95) * boost;
        }
        // Bright HDR neon city towers band near horizon on Neon Express
        if (isNight && dir.y < 0.24) {
          const wave = Math.sin(phi * 11.0) * Math.cos(phi * 7.0);
          if (wave > 0.48) {
            r += 4.2; g += 0.4; b += 2.6; // HDR magenta neon strip
          } else if (wave < -0.52) {
            r += 0.2; g += 3.5; b += 4.8; // HDR cyan neon strip
          }
        }
      } else {
        // Dark ground bounce with soft warm/cool horizon falloff
        const gd = Math.min(1, -dir.y * 3.0);
        r = (isNight ? 0.05 : 0.14) * (1 - gd * 0.45) + hor.r * 0.18 * (1 - gd);
        g = (isNight ? 0.06 : 0.16) * (1 - gd * 0.45) + hor.g * 0.18 * (1 - gd);
        b = (isNight ? 0.12 : 0.18) * (1 - gd * 0.45) + hor.b * 0.18 * (1 - gd);
      }

      const idx = (y * W + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function updateEnvironmentMap(cfg) {
  const hdri = buildProceduralHDRI(cfg);
  if (currentEnvRT) currentEnvRT.dispose();
  currentEnvRT = pmrem.fromEquirectangular(hdri);
  scene.environment = currentEnvRT.texture;
  scene.environmentIntensity = cfg.theme === 'night' ? 1.25 : 1.08;
  hdri.dispose();
}

// --- Core Scene Lighting ---
function makeSceneLights() {
  hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x3a423b, 1.35);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xffe8c2, 3.1);
  sunLight.position.set(-95, 110, -120);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.04;
  // Tight shadow frustum tracks the player car during racing for razor-sharp contact shadows
  const s = 38;
  sunLight.shadow.camera.left = -s;
  sunLight.shadow.camera.right = s;
  sunLight.shadow.camera.top = s;
  sunLight.shadow.camera.bottom = -s;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 380;
  scene.add(sunLight);
  scene.add(sunLight.target);

  fillLight = new THREE.DirectionalLight(0x7aa4d6, 0.85);
  fillLight.position.set(110, 48, 125);
  scene.add(fillLight);
}

// --- Track, Road, Curbs, Gantries & Environments ---
function buildTrack(index) {
  clearGroup(worldGroup);
  windTrees = [];
  animatedBillboards = [];
  signalBulbs = [];
  cityClouds = [];
  startLightMats = [];
  beaconMats = [];
  oceanMesh = null;

  const cfg = tracks[index];
  const isNight = cfg.theme === 'night';
  const isCity = cfg.theme === 'city';
  const isMountain = cfg.theme === 'mountain';

  // Sky dome & theme lighting
  skyMesh = makeSkyDome(cfg);
  worldGroup.add(skyMesh);
  scene.background = new THREE.Color(cfg.skyMid);
  scene.fog = new THREE.Fog(cfg.fog, cfg.fogNear, cfg.fogFar);
  renderer.toneMappingExposure = cfg.exposure;

  const sDir = new THREE.Vector3(...cfg.sunDir).normalize();
  sunLight.color.set(cfg.sunColor);
  sunLight.intensity = isNight ? 1.55 : isCity ? 3.2 : 3.0;
  sunLight.userData.dir = sDir;
  sunLight.position.copy(sDir).multiplyScalar(170);
  sunLight.target.position.set(0, 0, 0);
  hemiLight.color.set(isNight ? 0x3b589c : isMountain ? 0xb8dcff : 0xdde8f5);
  hemiLight.groundColor.set(isNight ? 0x1a152e : 0x3f433a);
  hemiLight.intensity = isNight ? 0.95 : 1.3;
  fillLight.color.set(isNight ? 0xd93898 : 0x8bb6e0);
  fillLight.intensity = isNight ? 0.9 : 0.72;
  updateEnvironmentMap(cfg);

  // 3D Spline curve with true elevation changes [x, y, z]
  trackCurve = new THREE.CatmullRomCurve3(
    cfg.points.map(([x, y, z]) => new THREE.Vector3(x * 1.15, y, z * 1.15)),
    true, 'catmullrom', 0.42
  );
  trackLength = trackCurve.getLength();
  rebuildClearanceCache();
  const N = 640;

  // High-detail variable-width, banked, 3D elevated asphalt road ribbon
  const roadVerts = [], roadUvs = [], roadIdx = [];
  const uvRepeatLen = Math.round(trackLength / 18);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const hw = roadWidthAt(t) * 0.5;
    for (let j = 0; j <= 4; j++) {
      const s = -hw + (j / 4) * (hw * 2);
      const rp = pointAt(t, s, _vecA);
      roadVerts.push(rp.x, rp.y + 0.02, rp.z);
      roadUvs.push((i / N) * uvRepeatLen, j / 4);
    }
    if (i < N) {
      const b = i * 5;
      for (let j = 0; j < 4; j++) {
        roadIdx.push(b + j, b + j + 1, b + 5 + j, b + j + 1, b + 6 + j, b + 5 + j);
      }
    }
  }
  const asphalt = createAsphaltTextures(cfg.theme);
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
  roadGeo.setIndex(roadIdx);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      roughnessMap: asphalt.roughnessMap,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.055,
      roughness: isNight ? 0.58 : 0.88,
      metalness: isNight ? 0.2 : 0.06,
      envMapIntensity: isNight ? 1.2 : 0.55
    })
  );
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);

  // Subtle paved apron/shoulder matching 3D elevation, variable width & banking
  const shoulderVerts = [], shoulderIdx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const shW = roadWidthAt(t) * 0.5 + 2.8;
    for (const s of [-shW, shW]) {
      const sp = pointAt(t, s, _vecA);
      shoulderVerts.push(sp.x, sp.y - 0.05, sp.z);
    }
    if (i < N) {
      const b = i * 2;
      shoulderIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const shGeo = new THREE.BufferGeometry();
  shGeo.setAttribute('position', new THREE.Float32BufferAttribute(shoulderVerts, 3));
  shGeo.setIndex(shoulderIdx);
  shGeo.computeVertexNormals();
  const shoulder = new THREE.Mesh(shGeo, mat(isNight ? 0x1a2030 : isMountain ? 0x5c5b55 : 0x5a5e60, 0.95));
  shoulder.receiveShadow = true;
  worldGroup.add(shoulder);

  // Underside concrete deck slab for elevated bridge & ramps so it looks solid from below
  const br = cfg.bridgeRange || [0.645, 0.775];
  const deckVerts = [], deckIdx = [];
  const deckSteps = 60;
  for (let i = 0; i <= deckSteps; i++) {
    const t = br[0] + (i / deckSteps) * (br[1] - br[0]);
    const hw = roadWidthAt(t) * 0.5 + 2.6;
    const pL = pointAt(t, -hw, _vecA);
    const pR = pointAt(t, hw, _vecC);
    deckVerts.push(pL.x, pL.y - 0.9, pL.z, pR.x, pR.y - 0.9, pR.z);
    if (i < deckSteps) {
      const b = i * 2;
      deckIdx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(deckVerts, 3));
  deckGeo.setIndex(deckIdx);
  deckGeo.computeVertexNormals();
  worldGroup.add(new THREE.Mesh(deckGeo, mat(isNight ? 0x222c3c : 0x626b72, 0.88, 0.15)));

  // Checkered Start/Finish paint strip on the asphalt at t = 0
  const sfCenter = pointAt(0);
  const sfTan = tangentAt(0);
  const sfYaw = Math.atan2(sfTan.x, sfTan.z);
  const checker = new THREE.Mesh(
    new THREE.PlaneGeometry(roadWidthAt(0) - 0.8, 2.8),
    new THREE.MeshStandardMaterial({ map: sharedCheckerTex, roughness: 0.82 })
  );
  checker.rotation.x = -Math.PI / 2;
  checker.rotation.z = sfYaw;
  checker.position.set(sfCenter.x, sfCenter.y + 0.036, sfCenter.z);
  checker.receiveShadow = true;
  worldGroup.add(checker);

  // Ground plane with procedural texture
  const groundTex = createGroundTexture(cfg.theme);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(isCity ? 820 : 1320, isCity ? 820 : 1320),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, metalness: 0.0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // --- SECTION B: REAL ANIMATED 3D SHALLOW WATER CROSSING SURFACE + CHANNEL WALLS ---
  waterSurfaceMesh = null;
  const wr = cfg.waterRange || [0.295, 0.388];
  const wSteps = 64;
  const wVerts = [], wUvs = [], wIdx = [];
  for (let i = 0; i <= wSteps; i++) {
    const u = i / wSteps;
    const t = wr[0] + u * (wr[1] - wr[0]);
    const hw = roadWidthAt(t) * 0.5 + 1.8;
    const pL = pointAt(t, -hw, _vecA);
    const pR = pointAt(t, hw, _vecC);
    // Water sits cleanly at y = -0.05m (shallow ~0.30m depth over submerged asphalt dip y = -0.35m!)
    const wy = -0.05;
    wVerts.push(pL.x, wy, pL.z, pR.x, wy, pR.z);
    wUvs.push(u * 10, 0, u * 10, 2);
    if (i < wSteps) {
      const b = i * 2;
      wIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wVerts, 3));
  wGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUvs, 2));
  wGeo.setIndex(wIdx);
  wGeo.computeVertexNormals();
  const wMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(isNight ? 0x0b4b6e : 0x1a82b5) },
      uSpecColor: { value: new THREE.Color(isNight ? 0x62e5ff : 0xeefaff) }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uSpecColor;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        float wave1 = sin(vUv.x * 14.0 - uTime * 3.1 + sin(vUv.y * 8.0 + uTime * 1.4)) * 0.5 + 0.5;
        float wave2 = sin(vUv.y * 20.0 + uTime * 2.4 - vUv.x * 6.0) * 0.5 + 0.5;
        float ripple = wave1 * 0.6 + wave2 * 0.4;
        float foamEdge = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
        float glint = pow(ripple, 5.0) * 0.65;
        vec3 col = mix(uBaseColor, uSpecColor, glint * 0.8 + (1.0 - foamEdge) * 0.22);
        float alpha = (0.38 + ripple * 0.2 + (1.0 - foamEdge) * 0.14) * foamEdge;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
      }
    `
  });
  waterSurfaceMesh = new THREE.Mesh(wGeo, wMat);
  worldGroup.add(waterSurfaceMesh);

  // Decorative concrete water-channel retaining walls + side channels flanking the ford
  const chanWallMat = mat(isNight ? 0x22384a : 0x708088, 0.72, 0.2);
  for (let i = 0; i <= 18; i++) {
    const t = wr[0] + (i / 18) * (wr[1] - wr[0]);
    const hw = roadWidthAt(t) * 0.5 + 2.4;
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    for (const s of [-1, 1]) {
      const wp = pointAt(t, s * hw, _vecA);
      const cw = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.0, 4.4), chanWallMat);
      cw.position.set(wp.x, wp.y + 0.42, wp.z);
      cw.rotation.y = yaw;
      worldGroup.add(cw);
    }
  }

  // Water crossing & Bridge warning signs right before entry
  const addRoadSign = (t, side, title, fg, bg) => {
    const p = pointAt(t, side * (roadWidthAt(t) * 0.5 + 2.7));
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = yaw;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), mat(0x28323b, 0.5, 0.6));
    pole.position.y = 1.8;
    g.add(pole);
    const board = createTextPlane(title, fg, bg, 4.2, 1.05);
    board.position.set(0, 3.7, -0.06);
    board.rotation.y = Math.PI;
    g.add(board);
    worldGroup.add(g);
  };
  addRoadSign(wrap01(wr[0] - 0.025), 1, 'WATER CROSSING', '#0a1820', '#38d8ff');
  addRoadSign(wrap01(wr[0] - 0.025), -1, 'SLIPPERY WET', '#0a1820', '#ffd028');
  addRoadSign(wrap01(br[0] - 0.028), 1, 'BRIDGE RAMP', '#101418', '#ffd028');
  addRoadSign(0.825, -1, 'SHARP CHICANE', '#101418', '#ff6428');

  // Distant coastal ocean shimmering around Harbor District
  if (isCity) {
    const oceanGeo = new THREE.PlaneGeometry(2400, 2400, 1, 1);
    oceanMesh = new THREE.Mesh(
      oceanGeo,
      new THREE.MeshStandardMaterial({
        color: 0x154769,
        roughness: 0.18,
        metalness: 0.35,
        envMapIntensity: 1.25
      })
    );
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.y = -0.92;
    worldGroup.add(oceanMesh);
  }

  // Painted alternating racing curbs (rumble strips) following 3D elevation, variable width & banking!
  const curbGeo = new THREE.BoxGeometry(0.95, 0.12, 2.45);
  const curbMatA = mat(isNight ? 0x05d8ff : 0xcc2626, 0.72, isNight ? 0.25 : 0.05);
  const curbMatB = mat(isNight ? 0x1a2636 : 0xe9e8e2, 0.78);
  if (isNight) {
    curbMatA.emissive = new THREE.Color(0x008cb0);
    curbMatA.emissiveIntensity = 0.85;
  }
  const curbCountMax = N * 2;
  const curbA = new THREE.InstancedMesh(curbGeo, curbMatA, curbCountMax);
  const curbB = new THREE.InstancedMesh(curbGeo, curbMatB, curbCountMax);
  curbA.receiveShadow = curbB.receiveShadow = true;
  let ca = 0, cb = 0;

  // Continuous connected Jersey barriers along trackside (following 3D slope & banking!)
  const barStep = 2;
  const barSegLen = (trackLength / N) * barStep + 0.35;
  const barrierGeo = new THREE.BoxGeometry(0.46, 0.88, barSegLen);
  const barrierCapGeo = new THREE.BoxGeometry(0.5, 0.14, Math.min(1.6, barSegLen * 0.4));
  const barrierMat = mat(isNight ? 0x2c3c4f : 0x8f9699, 0.82, 0.15);
  const stripeMat = isNight
    ? new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00b8d4, emissiveIntensity: 1.3 })
    : mat(0xe3dfd5, 0.55);
  const barMax = Math.ceil(N / barStep) * 2;
  const barriers = new THREE.InstancedMesh(barrierGeo, barrierMat, barMax);
  const stripes = new THREE.InstancedMesh(barrierCapGeo, stripeMat, barMax);
  barriers.castShadow = false;
  barriers.receiveShadow = true;
  let bi = 0, si = 0;

  // Elevated bridge concrete support piers + steel side truss rails
  const pierGeo = new THREE.BoxGeometry(2.2, 1.0, 2.2);
  const pierMat = mat(isNight ? 0x263242 : 0x6e777e, 0.9);
  const bridgeTrussMat = mat(isNight ? 0x1e3852 : 0x394b59, 0.45, 0.65);

  for (let i = 0; i < N; i++) {
    const t = i / N;
    const hw = roadWidthAt(t) * 0.5;
    const bank = bankAt(t);
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const slopePitch = -Math.asin(THREE.MathUtils.clamp(tan.y, -0.5, 0.5));
    for (const s of [-1, 1]) {
      const cp = pointAt(t, s * (hw + 0.44), _vecA);
      _dummy.position.set(cp.x, cp.y + 0.05, cp.z);
      _dummy.rotation.set(slopePitch, yaw, s * 0 + bank);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) curbA.setMatrixAt(ca++, _dummy.matrix);
      else curbB.setMatrixAt(cb++, _dummy.matrix);

      if (i % barStep === 0 && bi < barMax) {
        const bp = pointAt(t, s * (hw + 2.05), _vecA);
        _dummy.position.set(bp.x, bp.y + 0.42, bp.z);
        _dummy.rotation.set(slopePitch, yaw, bank);
        _dummy.updateMatrix();
        barriers.setMatrixAt(bi++, _dummy.matrix);
        if (i % (barStep * 4) === 0 && si < barMax) {
          _dummy.position.set(bp.x, bp.y + 0.76, bp.z);
          _dummy.updateMatrix();
          stripes.setMatrixAt(si++, _dummy.matrix);
        }
      }
    }

    // Elevated Bridge Support Piers & Side Trusses
    if (isBridgeAt(t)) {
      if (i % 14 === 0) {
        const pCenter = pointAt(t, 0, _vecA);
        const pierH = Math.max(1.0, pCenter.y - 0.2);
        const pier = new THREE.Mesh(pierGeo, pierMat);
        pier.scale.set(hw * 0.18 + 1.0, pierH, 0.9);
        pier.position.set(pCenter.x, pierH * 0.5 - 0.35, pCenter.z);
        pier.rotation.y = yaw;
        worldGroup.add(pier);
      }
      if (i % 7 === 0) {
        for (const s of [-1, 1]) {
          const tp = pointAt(t, s * (hw + 2.2), _vecA);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), bridgeTrussMat);
          post.position.set(tp.x, tp.y + 1.9, tp.z);
          post.rotation.y = yaw;
          worldGroup.add(post);
        }
      }
    }
  }
  curbA.count = ca; curbB.count = cb;
  barriers.count = bi; stripes.count = si;
  for (const m of [curbA, curbB, barriers, stripes]) {
    m.instanceMatrix.needsUpdate = true;
    worldGroup.add(m);
  }

  // --- Dynamic Trackside Props: Tire Barriers, Traffic Cones, Chevron Signs & Speed Bumps ---
  // 1) Red & white tire barrier stacks cleanly behind the curbs around dangerous corners
  const tireGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12);
  const tireRMat = mat(0xd12626, 0.85);
  const tireWMat = mat(0xecece6, 0.85);
  const tireRanges = [[0.20, 0.34], [0.89, 0.965]];
  const tireA = new THREE.InstancedMesh(tireGeo, tireRMat, 140);
  const tireB = new THREE.InstancedMesh(tireGeo, tireWMat, 140);
  let ta = 0, tb = 0;
  for (const [a, b] of tireRanges) {
    for (let i = 0; i < 14; i++) {
      const t = a + (i / 14) * (b - a);
      const hw = roadWidthAt(t) * 0.5 + 1.85;
      const side = i % 2 === 0 ? 1 : -1;
      const tp = pointAt(t, side * hw, _vecA);
      for (let stack = 0; stack < 2; stack++) {
        _dummy.position.set(tp.x, tp.y + 0.2 + stack * 0.4, tp.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        if ((i + stack) % 2 === 0 && ta < 140) tireA.setMatrixAt(ta++, _dummy.matrix);
        else if (tb < 140) tireB.setMatrixAt(tb++, _dummy.matrix);
      }
    }
  }
  tireA.count = ta; tireB.count = tb;
  tireA.instanceMatrix.needsUpdate = tireB.instanceMatrix.needsUpdate = true;
  worldGroup.add(tireA, tireB);

  // 2) Traffic cones lining narrow technical edges (outside normal driving line!)
  const coneGeo = new THREE.ConeGeometry(0.24, 0.68, 8);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6218, roughness: 0.5 });
  const cones = new THREE.InstancedMesh(coneGeo, coneMat, 60);
  let ci = 0;
  for (const [a, b] of [[0.18, 0.28], [0.89, 0.955]]) {
    for (let i = 0; i < 10; i++) {
      const t = a + (i / 10) * (b - a);
      const hw = roadWidthAt(t) * 0.5 + 0.05;
      const cp = pointAt(t, (i % 2 ? 1 : -1) * hw, _vecA);
      _dummy.position.set(cp.x, cp.y + 0.34, cp.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      cones.setMatrixAt(ci++, _dummy.matrix);
    }
  }
  cones.count = ci;
  cones.instanceMatrix.needsUpdate = true;
  worldGroup.add(cones);

  // 3) Grounded yellow/black corner chevron arrow signs (mounted on vertical poles behind barriers!)
  const chevGeo = new THREE.BoxGeometry(1.3, 0.72, 0.12);
  const chevPoleGeo = new THREE.CylinderGeometry(0.06, 0.07, 1.5, 6);
  const chevPoleMat = mat(0x28323b, 0.5, 0.6);
  const chevMat = new THREE.MeshStandardMaterial({ color: 0xffcc1a, emissive: 0x3b2c00, roughness: 0.35 });
  for (const [a, b, side] of [[0.22, 0.32, 1], [0.62, 0.71, -1], [0.90, 0.96, 1]]) {
    for (let i = 0; i < 5; i++) {
      const t = a + (i / 5) * (b - a);
      const p = pointAt(t, side * (roadWidthAt(t) * 0.5 + 2.95));
      const tan = tangentAt(t);
      const yaw = Math.atan2(tan.x, tan.z);
      const pole = new THREE.Mesh(chevPoleGeo, chevPoleMat);
      pole.position.set(p.x, p.y + 0.75, p.z);
      worldGroup.add(pole);
      const board = new THREE.Mesh(chevGeo, chevMat);
      board.position.set(p.x, p.y + 1.52, p.z);
      board.rotation.y = yaw + (side > 0 ? -0.35 : 0.35);
      worldGroup.add(board);
    }
  }

  // 4) Painted yellow/black speed bumps in selected technical approaches
  const bumpMat = mat(0xe8b824, 0.72);
  for (const bt of (cfg.speedBumps || [])) {
    const bp = pointAt(bt, 0);
    const tan = tangentAt(bt);
    const yaw = Math.atan2(tan.x, tan.z);
    const hump = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, roadWidthAt(bt) - 1.2, 10, 1, false, 0, Math.PI), bumpMat);
    hump.rotation.z = Math.PI / 2;
    hump.rotation.y = yaw;
    hump.scale.set(1, 1, 2.2);
    hump.position.set(bp.x, bp.y + 0.01, bp.z);
    worldGroup.add(hump);
  }

  // Crosswalks on Harbor District (placed on flat sections only)
  if (isCity) {
    const cwGeo = new THREE.PlaneGeometry(0.55, 3.2);
    const cwMat = new THREE.MeshStandardMaterial({ color: 0xeceae2, roughness: 0.85 });
    const cwMesh = new THREE.InstancedMesh(cwGeo, cwMat, 2 * 9);
    let cwi = 0;
    for (const t of [0.06, 0.45]) {
      const tan = tangentAt(t);
      const yaw = Math.atan2(tan.x, tan.z);
      for (let k = -4; k <= 4; k++) {
        const p = pointAt(t, k * 1.25);
        _dummy.position.set(p.x, p.y + 0.036, p.z);
        _dummy.rotation.set(-Math.PI / 2, 0, yaw);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        cwMesh.setMatrixAt(cwi++, _dummy.matrix);
      }
    }
    cwMesh.count = cwi;
    cwMesh.instanceMatrix.needsUpdate = true;
    cwMesh.receiveShadow = true;
    worldGroup.add(cwMesh);
  }

  // Theme scenery
  if (isCity || isNight) buildBuildings(cfg);
  if (isCity) {
    buildStadium();
    buildCityDetails(false);
    buildShopSigns(false);
    buildTrafficSignals();
    buildCityClouds();
    buildPedestrians();
  } else if (isNight) {
    buildCityDetails(true);
    buildShopSigns(true);
    buildNeonArches();
    pedestrians = [];
    pedParts = null;
    crowdArmLeft = crowdArmRight = null;
    crowdWaveData = [];
  } else {
    buildMountains();
    buildPineForest();
    buildCityClouds();
    pedestrians = [];
    pedParts = null;
    crowdArmLeft = crowdArmRight = null;
    crowdWaveData = [];
  }

  // Properly aligned Start / Finish Truss Gantry + 5 Starting Lights Pod
  buildStartGantry(cfg);

  // Checkpoint Gates (properly aligned perpendicular to 3D track tangent, width & elevation!)
  for (const [t, label] of [[0.25, 'CHECKPOINT 01'], [0.5, 'CHECKPOINT 02'], [0.75, 'CHECKPOINT 03']]) {
    const p = pointAt(t);
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const rw = roadWidthAt(t);
    const hw = rw * 0.5;
    const gate = new THREE.Group();
    gate.position.set(p.x, p.y, p.z);
    gate.rotation.y = yaw;
    const postMat = mat(isNight ? 0x182538 : 0x22303a, 0.4, 0.65);
    const glowColor = isNight ? 0xff2f92 : 0x1ddcf4;
    const beamMat = new THREE.MeshStandardMaterial({
      color: glowColor,
      emissive: glowColor,
      emissiveIntensity: isNight ? 1.8 : 1.0,
      roughness: 0.3
    });
    for (const s of [-hw - 1.4, hw + 1.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.2, 0.42), postMat);
      post.position.set(s, 2.6, 0);
      post.castShadow = true;
      gate.add(post);
    }
    const arch = new THREE.Mesh(new THREE.BoxGeometry(rw + 3.2, 0.42, 0.48), postMat);
    arch.position.set(0, 5.05, 0);
    gate.add(arch);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(rw + 2.4, 0.14, 0.52), beamMat);
    strip.position.set(0, 4.78, 0);
    gate.add(strip);
    const lbl = createTextPlane(label, '#f2f7fa', isNight ? '#1b0d26' : '#0f2730', 6.8, 0.65);
    lbl.position.set(0, 5.15, -0.28);
    lbl.rotation.y = Math.PI;
    gate.add(lbl);
    worldGroup.add(gate);
  }
}

function buildStartGantry(cfg) {
  const rw = roadWidthAt(0);
  const halfW = rw * 0.5;
  const p = pointAt(0);
  const tan = tangentAt(0);
  const yaw = Math.atan2(tan.x, tan.z);
  const gantry = new THREE.Group();
  gantry.position.set(p.x, p.y, p.z);
  gantry.rotation.y = yaw;

  const steel = mat(0x202933, 0.38, 0.72);
  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.theme === 'night' ? 0x00e5ff : 0xc7ff41,
    emissive: cfg.theme === 'night' ? 0x007e9e : 0x3f5e0c,
    emissiveIntensity: cfg.theme === 'night' ? 1.5 : 0.6,
    roughness: 0.3
  });
  for (const s of [-halfW - 1.6, halfW + 1.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.75, 7.6, 0.9), steel);
    leg.position.set(s, 3.8, 0);
    leg.castShadow = true;
    gantry.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.3), mat(0x4b555e, 0.85));
    foot.position.set(s, 0.27, 0);
    gantry.add(foot);
  }
  const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 4.4, 1.25, 1.05), steel);
  mainBeam.position.set(0, 7.25, 0);
  mainBeam.castShadow = true;
  gantry.add(mainBeam);

  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 4.5, 0.16, 1.12), accentMat);
  trimBar.position.set(0, 6.58, 0);
  gantry.add(trimBar);

  const signFront = createTextPlane('START / FINISH', '#11180e', '#c7ff41', 9.2, 0.95);
  signFront.position.set(0, 7.3, -0.55);
  signFront.rotation.y = Math.PI;
  gantry.add(signFront);

  const signBack = createTextPlane('PRE-RACING TRACK', '#eef4f7', '#131d26', 9.6, 0.95);
  signBack.position.set(0, 7.3, 0.55);
  gantry.add(signBack);

  // 5 realistic FIA-style countdown starting light pods
  const pod = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.62, 0.42), mat(0x101418, 0.4, 0.5));
  pod.position.set(0, 6.1, -0.2);
  gantry.add(pod);
  const bulbGeo = new THREE.CircleGeometry(0.18, 16);
  for (let i = 0; i < 5; i++) {
    const lm = new THREE.MeshBasicMaterial({ color: 0x331414 });
    const bulb = new THREE.Mesh(bulbGeo, lm);
    bulb.position.set((i - 2) * 0.72, 6.1, -0.43);
    bulb.rotation.y = Math.PI;
    gantry.add(bulb);
    startLightMats.push(lm);
  }
  worldGroup.add(gantry);
}

function buildBuildings(cfg) {
  const isNight = cfg.theme === 'night';
  const facade = createFacadeTextures(isNight);
  const wallTints = isNight
    ? [0x9fb0cc, 0x7c8ca8, 0xa89bc7, 0x6c88a8, 0x90a0b5]
    : [0xcfd4d9, 0xd8d0c4, 0x99a6b0, 0xbec7ce, 0xaa9f92, 0x8d9ca6];

  // Shared cached facade materials (huge FPS win: 6 materials instead of ~120 unique shader binds!)
  const sharedBuildingMats = wallTints.map(tint => new THREE.MeshStandardMaterial({
    color: tint,
    map: facade.map,
    emissive: isNight ? new THREE.Color(0xffffff) : new THREE.Color(0xffe9c7),
    emissiveMap: facade.emissiveMap,
    emissiveIntensity: isNight ? 1.15 : 0.24,
    roughnessMap: facade.roughnessMap,
    roughness: 0.72,
    metalness: isNight ? 0.38 : 0.24
  }));
  const parapetMat = mat(isNight ? 0x1a2232 : 0x5d6770, 0.7, 0.3);
  const neonBandMats = [0x00e5ff, 0xff2e88, 0x7b5cff, 0xc7ff41].map(c => new THREE.MeshBasicMaterial({ color: c }));

  const tStart = isNight ? 0.0 : 0.44;
  const tEnd = isNight ? 0.99 : 0.985;
  const steps = isNight ? 68 : 44;
  let seed = isNight ? 5517 : 8127;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const roofUnitGeo = new THREE.BoxGeometry(1.8, 1.35, 2.2);
  const roofUnitMat = mat(isNight ? 0x263142 : 0x525d66, 0.7, 0.35);
  const roofUnits = new THREE.InstancedMesh(roofUnitGeo, roofUnitMat, 450);
  const antennaGeo = new THREE.CylinderGeometry(0.06, 0.11, 7.5, 6);
  const antennas = new THREE.InstancedMesh(antennaGeo, mat(0x3a4652, 0.45, 0.65), 160);
  const beaconGeo = new THREE.SphereGeometry(0.28, 8, 6);
  let rui = 0, anti = 0;

  for (let i = 0; i < steps; i++) {
    const t = tStart + (i / steps) * (tEnd - tStart);
    if (rand() < 0.08) continue;
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);

    for (const side of [-1, 1]) {
      if (rand() < 0.12) continue;
      const w = 10 + rand() * 11;
      const d = 10 + rand() * 12;
      const footprintRadius = Math.max(w, d) * 0.5 + 10;
      const radial = Math.max(36, roadWidthAt(t) * 0.5 + footprintRadius + 6) + rand() * 24;
      const center = groundPointAt(t, side * radial);
      // STRICT mathematical check: NEVER place a building near ANY part of the curved road!
      if (isTooCloseToTrack(center.x, center.z, footprintRadius)) continue;
      const floors = 6 + Math.floor(rand() * (isNight ? 24 : 20));
      const h = 10 + floors * 2.8;
      const bMat = sharedBuildingMats[Math.floor(rand() * sharedBuildingMats.length)];

      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
      tower.position.set(center.x, h / 2 - 0.1, center.z);
      tower.rotation.y = yaw;
      // Keep full-tower shadow casting OFF for buttery smooth FPS (car, barriers, gantry & trees cast crisp shadows!)
      tower.castShadow = false;
      tower.receiveShadow = false;
      worldGroup.add(tower);

      if (h > 36) {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 6 + rand() * 8, d * 0.74), bMat);
        crown.position.set(center.x, h + (6 + 4) * 0.35, center.z);
        crown.rotation.y = yaw;
        worldGroup.add(crown);
      }

      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.9, d + 0.5), parapetMat);
      parapet.position.set(center.x, h + 0.35, center.z);
      parapet.rotation.y = yaw;
      worldGroup.add(parapet);

      if (isNight && rand() > 0.35) {
        const neonBand = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.62, 0.38, d + 0.62),
          neonBandMats[Math.floor(rand() * neonBandMats.length)]
        );
        neonBand.position.set(center.x, h - 0.2, center.z);
        neonBand.rotation.y = yaw;
        worldGroup.add(neonBand);
      }

      // HVAC rooftop boxes
      if (rui < 450) {
        _dummy.position.set(center.x + (rand() - 0.5) * w * 0.4, h + 0.95, center.z + (rand() - 0.5) * d * 0.4);
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(0.8 + rand() * 0.6, 0.8 + rand() * 0.7, 0.8 + rand() * 0.6);
        _dummy.updateMatrix();
        roofUnits.setMatrixAt(rui++, _dummy.matrix);
      }

      // Tall tower spire + blinking red aviation beacon
      if (h > 48 && anti < 160 && rand() > 0.42) {
        _dummy.position.set(center.x, h + 6.5, center.z);
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        antennas.setMatrixAt(anti++, _dummy.matrix);

        const bm = new THREE.MeshBasicMaterial({ color: 0xff2626 });
        const beacon = new THREE.Mesh(beaconGeo, bm);
        beacon.position.set(center.x, h + 10.3, center.z);
        worldGroup.add(beacon);
        beaconMats.push({ mat: bm, phase: rand() * 6 });
      }
    }
  }
  roofUnits.count = rui;
  antennas.count = anti;
  roofUnits.instanceMatrix.needsUpdate = true;
  antennas.instanceMatrix.needsUpdate = true;
  worldGroup.add(roofUnits, antennas);
}

function buildStadium() {
  const concrete = mat(0x636e76, 0.9);
  const risers = mat(0x28343e, 0.85);
  const wallMat = mat(0x202c36, 0.72, 0.3);
  const roofMat = mat(0x16212a, 0.42, 0.58);
  const rail = mat(0xc2ced4, 0.35, 0.65);

  // Tightly-spaced continuous grandstand along the straightaway (ZERO gaps, ZERO floating canopies!)
  const segCount = 24;
  const tStart = 0.035;
  const tStep = 0.0044;
  const segLen = tStep * trackLength + 0.9; // overlaps slightly so stands look 100% solid & continuous!

  const stepGeo = new THREE.BoxGeometry(1.5, 0.56, segLen);
  const stepA = new THREE.InstancedMesh(stepGeo, concrete, 300);
  const stepB = new THREE.InstancedMesh(stepGeo, risers, 300);
  stepA.receiveShadow = stepB.receiveShadow = true;

  // Articulated seated human spectators sitting tightly on continuous solid tiers
  const maxCrowd = 1200;
  const torsoGeo = new THREE.BoxGeometry(0.36, 0.46, 0.22);
  const thighGeo = new THREE.BoxGeometry(0.33, 0.14, 0.36);
  const shinGeo = new THREE.BoxGeometry(0.31, 0.36, 0.14);
  const headGeo = new THREE.SphereGeometry(0.125, 9, 7);
  const hairGeo = new THREE.SphereGeometry(0.132, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const armGeo = new THREE.BoxGeometry(0.1, 0.38, 0.1);

  const crowdTorso = new THREE.InstancedMesh(torsoGeo, mat(0xffffff, 0.78), maxCrowd);
  const crowdThigh = new THREE.InstancedMesh(thighGeo, mat(0xffffff, 0.88), maxCrowd);
  const crowdShin = new THREE.InstancedMesh(shinGeo, mat(0xffffff, 0.88), maxCrowd);
  const crowdHead = new THREE.InstancedMesh(headGeo, mat(0xffffff, 0.72), maxCrowd);
  const crowdHair = new THREE.InstancedMesh(hairGeo, mat(0xffffff, 0.82), maxCrowd);
  crowdArmLeft = new THREE.InstancedMesh(armGeo, mat(0xffffff, 0.76), maxCrowd);
  crowdArmRight = new THREE.InstancedMesh(armGeo, mat(0xffffff, 0.76), maxCrowd);
  crowdWaveData = [];

  const jacketColors = [0xd6343c, 0xebedf0, 0x1e6ea8, 0xe8a825, 0x262d38, 0x3b8c60, 0x7c3e9e, 0xd46a2c, 0x19232c, 0xc7ff41];
  const pantsColors = [0x1c2530, 0x2d3540, 0x4b463d, 0x181c24, 0x364a66, 0x2b2420];
  const skinTones = [0xf2c8a8, 0xe2ae86, 0xc68e66, 0xa16a48, 0x70452e, 0xebbc98];
  const hairColors = [0x1c1512, 0x3b2618, 0x6b4b2a, 0xc29b5b, 0x111317, 0xb8352a, 0x224b8a];
  let ca = 0, cb = 0, count = 0;
  let seed = 3191;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const _fTmp = new THREE.Vector3();
  const _rTmp = new THREE.Vector3();
  for (let seg = 0; seg < segCount; seg++) {
    const t = tStart + seg * tStep;
    const hw = roadWidthAt(t) * 0.5;
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    for (const side of [-1, 1]) {
      const frontP = groundPointAt(t, side * (hw + 4.4));
      if (isTooCloseToTrack(frontP.x, frontP.z, 2.5)) continue;

      // Solid front retaining wall + acid/cyan trackside fascia banner
      const frontWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, segLen), wallMat);
      frontWall.position.set(frontP.x, 0.68, frontP.z);
      frontWall.rotation.y = yaw;
      worldGroup.add(frontWall);

      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.42, segLen),
        new THREE.MeshBasicMaterial({ color: seg % 2 === 0 ? 0xc7ff41 : 0x14b8d4 })
      );
      banner.position.set(frontP.x, 1.05, frontP.z);
      banner.rotation.y = yaw;
      worldGroup.add(banner);

      // Solid back wall & continuous sloped roof canopy grounded firmly on back columns!
      const backP = groundPointAt(t, side * (hw + 12.2));
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, segLen), wallMat);
      backWall.position.set(backP.x, 3.1, backP.z);
      backWall.rotation.y = yaw;
      worldGroup.add(backWall);

      const roofP = groundPointAt(t, side * (hw + 8.6));
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.36, segLen), roofMat);
      canopy.position.set(roofP.x, 6.3, roofP.z);
      canopy.rotation.set(0, yaw, side > 0 ? 0.12 : -0.12);
      worldGroup.add(canopy);

      if (seg % 3 === 0) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.3, 0.4), rail);
        post.position.set(backP.x, 3.15, backP.z);
        worldGroup.add(post);
      }

      // 5 solid terraced seating rows
      for (let row = 0; row < 5; row++) {
        const radial = hw + 5.3 + row * 1.48;
        const base = 0.55 + row * 0.62;
        const q = groundPointAt(t, side * radial);
        _dummy.position.set(q.x, base, q.z);
        _dummy.rotation.set(0, yaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        if (row % 2) stepA.setMatrixAt(ca++, _dummy.matrix);
        else stepB.setMatrixAt(cb++, _dummy.matrix);

        const faceYaw = yaw + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
        _fTmp.set(Math.sin(faceYaw), 0, Math.cos(faceYaw));
        _rTmp.set(Math.cos(faceYaw), 0, -Math.sin(faceYaw));

        for (let seatNo = 0; seatNo < 4; seatNo++) {
          if (count >= maxCrowd) break;
          if (rand() < 0.08) continue;
          const along = (seatNo - 1.5) * 1.5 + (rand() - 0.5) * 0.12;
          const sp = groundPointAt(t + along / trackLength, side * (radial - 0.45));
          const hScale = 0.92 + rand() * 0.16;
          const seatY = base + 0.34;
          const jacket = new THREE.Color(jacketColors[Math.floor(rand() * jacketColors.length)]);
          const pants = new THREE.Color(pantsColors[Math.floor(rand() * pantsColors.length)]);
          const skin = new THREE.Color(skinTones[Math.floor(rand() * skinTones.length)]);
          const hair = new THREE.Color(hairColors[Math.floor(rand() * hairColors.length)]);
          const yawJitter = faceYaw + (rand() - 0.5) * 0.2;

          _dummy.position.set(sp.x, seatY + 0.3 * hScale, sp.z);
          _dummy.rotation.set(0.08, yawJitter, 0);
          _dummy.scale.set(0.95 + rand() * 0.14, hScale, 0.95);
          _dummy.updateMatrix();
          crowdTorso.setMatrixAt(count, _dummy.matrix);
          crowdTorso.setColorAt(count, jacket);

          _dummy.position.set(sp.x + _fTmp.x * 0.16, seatY + 0.08, sp.z + _fTmp.z * 0.16);
          _dummy.rotation.set(0, yawJitter, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          crowdThigh.setMatrixAt(count, _dummy.matrix);
          crowdThigh.setColorAt(count, pants);

          _dummy.position.set(sp.x + _fTmp.x * 0.31, seatY - 0.12, sp.z + _fTmp.z * 0.31);
          _dummy.rotation.set(0, yawJitter, 0);
          _dummy.updateMatrix();
          crowdShin.setMatrixAt(count, _dummy.matrix);
          crowdShin.setColorAt(count, pants);

          _dummy.position.set(sp.x + _fTmp.x * 0.03, seatY + 0.68 * hScale, sp.z + _fTmp.z * 0.03);
          _dummy.rotation.set(0, yawJitter, 0);
          _dummy.scale.set(0.96, 1.06, 0.96);
          _dummy.updateMatrix();
          crowdHead.setMatrixAt(count, _dummy.matrix);
          crowdHead.setColorAt(count, skin);

          _dummy.position.set(sp.x + _fTmp.x * 0.03, seatY + 0.715 * hScale, sp.z + _fTmp.z * 0.03);
          _dummy.rotation.set(-0.08, yawJitter, 0);
          _dummy.scale.set(1.02, 1.0, 1.08);
          _dummy.updateMatrix();
          crowdHair.setMatrixAt(count, _dummy.matrix);
          crowdHair.setColorAt(count, hair);

          crowdWaveData.push({
            x: sp.x, y: seatY + 0.44 * hScale, z: sp.z,
            rx: _rTmp.x, rz: _rTmp.z,
            yaw: yawJitter,
            phase: seg * 0.35 + row * 0.4 + rand() * 3.0,
            active: rand() > 0.45,
            scaleY: hScale
          });
          crowdArmLeft.setColorAt(count, jacket);
          crowdArmRight.setColorAt(count, jacket);
          count++;
        }
      }
    }
  }
  stepA.count = ca; stepB.count = cb;
  for (const m of [crowdTorso, crowdThigh, crowdShin, crowdHead, crowdHair, crowdArmLeft, crowdArmRight]) {
    m.count = count;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    worldGroup.add(m);
  }
  stepA.instanceMatrix.needsUpdate = stepB.instanceMatrix.needsUpdate = true;
  worldGroup.add(stepA, stepB);
  updateCrowdArms(0);
}

let lastCrowdAnim = -1000;
function updateCrowdArms(now) {
  if (!crowdArmLeft || !crowdArmRight || !crowdWaveData.length) return;
  // Throttle to ~15 Hz to eliminate GPU matrix upload lag while keeping the wave super smooth!
  if (now > 0 && now - lastCrowdAnim < 66) return;
  lastCrowdAnim = now;
  for (let i = 0; i < crowdWaveData.length; i++) {
    const c = crowdWaveData[i];
    const wave = c.active ? Math.sin(now * 0.0045 + c.phase) : 0;
    const raiseL = c.active ? (2.35 + wave * 0.35) : 0.25;
    const raiseR = c.active ? (2.35 - wave * 0.35) : 0.25;
    const armY = c.active ? c.y + 0.14 : c.y - 0.12;

    _dummy.position.set(c.x - c.rx * 0.22, armY, c.z - c.rz * 0.22);
    _dummy.rotation.set(raiseL, c.yaw, 0.15);
    _dummy.scale.set(1, c.scaleY, 1);
    _dummy.updateMatrix();
    crowdArmLeft.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(c.x + c.rx * 0.22, armY, c.z + c.rz * 0.22);
    _dummy.rotation.set(raiseR, c.yaw, -0.15);
    _dummy.updateMatrix();
    crowdArmRight.setMatrixAt(i, _dummy.matrix);
  }
  crowdArmLeft.instanceMatrix.needsUpdate = true;
  crowdArmRight.instanceMatrix.needsUpdate = true;
}

function buildCityDetails(isNight) {
  const lampMat = mat(0x253039, 0.42, 0.68);
  const bulbColor = isNight ? 0xa5e8ff : 0xffe6a8;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: bulbColor,
    emissive: bulbColor,
    emissiveIntensity: isNight ? 3.2 : 1.1
  });
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 6.4, 8);
  const armGeo = new THREE.BoxGeometry(2.1, 0.12, 0.14);
  const headGeo = new THREE.BoxGeometry(0.68, 0.16, 0.36);

  const count = Math.floor(520 / 22);
  const poles = new THREE.InstancedMesh(poleGeo, lampMat, count * 2);
  const arms = new THREE.InstancedMesh(armGeo, lampMat, count * 2);
  const heads = new THREE.InstancedMesh(headGeo, bulbMat, count * 2);
  let pi = 0;

  // Natural clustered street trees (Harbor District)
  const barkMat = mat(0x524234, 0.96);
  const leafMat = mat(0x3a6e4c, 0.88);
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.7, 7);
  const crownGeo = new THREE.IcosahedronGeometry(1.35, 1);

  for (let i = 10; i < 520; i += 22) {
    const t = i / 560;
    const hw = roadWidthAt(t) * 0.5;
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    for (const side of [-1, 1]) {
      const p = pointAt(t, side * (hw + 3.4));
      _dummy.position.set(p.x, p.y + 3.2, p.z);
      _dummy.rotation.set(0, yaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poles.setMatrixAt(pi, _dummy.matrix);

      const armOff = pointAt(t, side * (hw + 2.4));
      _dummy.position.set(armOff.x, armOff.y + 6.35, armOff.z);
      _dummy.updateMatrix();
      arms.setMatrixAt(pi, _dummy.matrix);

      const headOff = pointAt(t, side * (hw + 1.55));
      _dummy.position.set(headOff.x, headOff.y + 6.22, headOff.z);
      _dummy.updateMatrix();
      heads.setMatrixAt(pi, _dummy.matrix);
      pi++;

      if (isNight) {
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: sharedGlowTex,
            color: 0x72dbff,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        glow.position.set(headOff.x, headOff.y + 6.1, headOff.z);
        glow.scale.set(6.5, 6.5, 1);
        worldGroup.add(glow);
      }

      if (!isNight && !isBridgeAt(t) && waterDepthAt(t) < 0.05 && i % 44 === 10) {
        const tp = groundPointAt(t + 0.015, side * (hw + 6.4));
        const trunk = new THREE.Mesh(trunkGeo, barkMat);
        trunk.position.set(tp.x, 1.35, tp.z);
        trunk.castShadow = true;
        worldGroup.add(trunk);

        const crownGroup = new THREE.Group();
        crownGroup.position.set(tp.x, 3.3, tp.z);
        const mainC = new THREE.Mesh(crownGeo, leafMat);
        mainC.scale.set(1.05, 1.18, 1.0);
        mainC.castShadow = true;
        crownGroup.add(mainC);
        const subC = new THREE.Mesh(crownGeo, leafMat);
        subC.position.set(0.65, -0.3, 0.4);
        subC.scale.set(0.7, 0.72, 0.7);
        crownGroup.add(subC);
        worldGroup.add(crownGroup);
        windTrees.push({ mesh: crownGroup, phase: i * 0.7 });
      }
    }
  }
  poles.count = arms.count = heads.count = pi;
  for (const m of [poles, arms, heads]) {
    m.instanceMatrix.needsUpdate = true;
    worldGroup.add(m);
  }
}

function buildNeonArches() {
  const neonColors = [0x00e5ff, 0xff2e88, 0x7c5cff, 0xc7ff41];
  for (let i = 0; i < 8; i++) {
    const t = 0.08 + i * 0.115;
    const rw = roadWidthAt(t);
    const halfW = rw * 0.5;
    const p = pointAt(t);
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const col = neonColors[i % neonColors.length];
    const g = new THREE.Group();
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = yaw;
    const nm = new THREE.MeshBasicMaterial({ color: col });
    const dark = mat(0x111722, 0.35, 0.7);
    for (const s of [-halfW - 2.3, halfW + 2.3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), dark);
      leg.position.set(s, 3.8, 0);
      g.add(leg);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 7.2, 0.5), nm);
      strip.position.set(s * 0.96, 3.8, 0);
      g.add(strip);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(rw + 5.2, 0.48, 0.5), dark);
    bar.position.set(0, 7.5, 0);
    g.add(bar);
    const glowBar = new THREE.Mesh(new THREE.BoxGeometry(rw + 4.8, 0.18, 0.54), nm);
    glowBar.position.set(0, 7.25, 0);
    g.add(glowBar);
    worldGroup.add(g);
  }
}

function buildShopSigns(isNight) {
  const names = ['APEX MOTOR', 'NITRO CLUB', 'GRID CAFE', 'TURBO WORKS', 'RACE SUPPLY', 'NIGHT SHIFT', 'PIT LANE', 'TRACKSIDE'];
  const colors = isNight ? [0xff2e88, 0x00e5ff, 0x9b5cff, 0xc7ff41] : [0xff4d68, 0x18c7e5, 0xc7ff41, 0xf4a22d];
  for (let i = 0; i < names.length; i++) {
    const t = (isNight ? 0.12 : 0.48) + i * (isNight ? 0.105 : 0.056);
    const side = i % 2 ? 1 : -1;
    const p = pointAt(t, side * 16.5);
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const face = yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
    const m = new THREE.MeshStandardMaterial({
      color: colors[i % colors.length],
      emissive: colors[i % colors.length],
      emissiveIntensity: isNight ? 1.35 : 0.55,
      roughness: 0.4
    });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 0.18), m);
    panel.position.set(p.x, 3.6, p.z);
    panel.rotation.y = face;
    worldGroup.add(panel);
    animatedBillboards.push({ material: m, phase: i * 0.9, base: isNight ? 1.15 : 0.5 });

    const sign = createTextPlane(names[i], '#10161e', null, 5.4, 0.92);
    sign.position.set(p.x, 3.6, p.z);
    sign.rotation.y = face + Math.PI;
    sign.translateZ(0.11);
    worldGroup.add(sign);
  }
}

function buildTrafficSignals() {
  const dark = mat(0x1b262e, 0.38, 0.58);
  const housingGeo = new THREE.BoxGeometry(0.54, 1.66, 0.44);
  const bulbGeo = new THREE.SphereGeometry(0.16, 10, 8);
  for (let i = 0; i < 6; i++) {
    const t = 0.5 + i * 0.08;
    const side = i % 2 ? 1 : -1;
    const p = pointAt(t, side * 11.2);
    const tan = tangentAt(t);
    const yaw = Math.atan2(tan.x, tan.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.9, 8), dark);
    pole.position.set(p.x, 2.45, p.z);
    worldGroup.add(pole);
    const box = new THREE.Mesh(housingGeo, dark);
    box.position.set(p.x, 4.7, p.z);
    box.rotation.y = yaw;
    worldGroup.add(box);
    const bulbs = [];
    for (let j = 0; j < 3; j++) {
      const color = [0xff2739, 0xffc928, 0x36f18a][j];
      const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.15, roughness: 0.25 });
      const b = new THREE.Mesh(bulbGeo, m);
      b.position.set(p.x + Math.sin(yaw) * 0.24, 5.2 - j * 0.5, p.z + Math.cos(yaw) * 0.24);
      worldGroup.add(b);
      bulbs.push(m);
    }
    signalBulbs.push({ bulbs, offset: i * 0.7 });
  }
}

function buildCityClouds() {
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 1,
    transparent: true,
    opacity: 0.76,
    depthWrite: false
  });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const x = (i % 4 - 1.5) * 195;
    const z = (Math.floor(i / 4) - 1) * 235;
    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(11 + ((i + j) % 4) * 3, 10, 7), cloudMat);
      puff.position.set(j * 12 - 24, (j % 2) * 3.5, ((j * 9) % 11) - 5);
      puff.scale.y = 0.36;
      g.add(puff);
    }
    g.position.set(x, 118 + (i % 3) * 20, z);
    worldGroup.add(g);
    cityClouds.push(g);
  }
}

function buildMountains() {
  // Multi-tier snow-capped Alpine peaks using vertex colors (rock -> pine -> crisp snow)
  const peakMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = 275 + (i % 5) * 38;
    const h = 48 + ((i * 37) % 115);
    const rad = 32 + (i % 6) * 11;
    const geo = new THREE.ConeGeometry(rad, h, 7, 3);
    const pos = geo.attributes.position;
    const colors = [];
    for (let v = 0; v < pos.count; v++) {
      const py = pos.getY(v);
      const px = pos.getX(v);
      const pz = pos.getZ(v);
      // Slight rocky irregularity
      if (py < h * 0.45) {
        const j = 1 + Math.sin(px * 0.14 + pz * 0.11 + i) * 0.16;
        pos.setX(v, px * j);
        pos.setZ(v, pz * j);
      }
      const normH = (py + h / 2) / h;
      if (normH > 0.68) colors.push(0.92, 0.95, 0.98); // Snow cap
      else if (normH > 0.32) colors.push(0.38, 0.41, 0.45); // Alpine granite
      else colors.push(0.24, 0.34, 0.25); // Forest base
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const peak = new THREE.Mesh(geo, peakMat);
    peak.position.set(Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r);
    peak.rotation.y = i * 0.5;
    worldGroup.add(peak);
  }
}

function buildPineForest() {
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6);
  const foliageGeo = new THREE.ConeGeometry(1.85, 5.2, 7);
  const foliageGeo2 = new THREE.ConeGeometry(1.35, 4.0, 7);
  const count = 180;
  const trunks = new THREE.InstancedMesh(trunkGeo, mat(0x4a392c, 0.95), count);
  const lower = new THREE.InstancedMesh(foliageGeo, mat(0x284d36, 0.9), count);
  const upper = new THREE.InstancedMesh(foliageGeo2, mat(0x315c41, 0.88), count);
  lower.castShadow = upper.castShadow = true;

  let seed = 2049, idx = 0;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const side = i % 2 ? 1 : -1;
    const dist = 16 + rand() * 52;
    const p = pointAt(t, side * dist);
    const sc = 0.85 + rand() * 0.85;
    _dummy.position.set(p.x, 1.1 * sc, p.z);
    _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    _dummy.scale.setScalar(sc);
    _dummy.updateMatrix();
    trunks.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(p.x, 3.9 * sc, p.z);
    _dummy.updateMatrix();
    lower.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(p.x, 6.3 * sc, p.z);
    _dummy.updateMatrix();
    upper.setMatrixAt(idx, _dummy.matrix);
    idx++;
  }
  for (const m of [trunks, lower, upper]) {
    m.count = idx;
    m.instanceMatrix.needsUpdate = true;
    worldGroup.add(m);
  }
}

function buildPedestrians() {
  pedestrians = [];
  const count = 28;
  const torso = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.52, 0.2), mat(0xffffff, 0.78), count);
  const legL = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.68, 0.14), mat(0xffffff, 0.88), count);
  const legR = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.68, 0.14), mat(0xffffff, 0.88), count);
  const armL = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), mat(0xffffff, 0.78), count);
  const armR = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), mat(0xffffff, 0.78), count);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.125, 10, 8), mat(0xffffff, 0.74), count);
  const hair = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0xffffff, 0.85), count);

  const tops = [0x2c4656, 0x8f3330, 0xd9b63c, 0x2f6e50, 0x5d4c75, 0xd0d6da, 0x1b7ea8];
  const pants = [0x1c2430, 0x2e3540, 0x454138, 0x151820];
  const skins = [0xf0c6a4, 0xdda77f, 0xc0865c, 0x99623e, 0x6b4029];
  const hairs = [0x1a1411, 0x3f2918, 0x70512d, 0xb8352a, 0x12161b];

  for (let i = 0; i < count; i++) {
    const dir = i % 2 ? 1 : -1;
    pedestrians.push({ t: 0.46 + i * 0.018, side: dir, speed: (0.0000014 + (i % 3) * 0.0000003) * dir, phase: i * 0.85 });
    const topC = new THREE.Color(tops[i % tops.length]);
    const pantC = new THREE.Color(pants[i % pants.length]);
    torso.setColorAt(i, topC);
    armL.setColorAt(i, topC);
    armR.setColorAt(i, topC);
    legL.setColorAt(i, pantC);
    legR.setColorAt(i, pantC);
    head.setColorAt(i, new THREE.Color(skins[i % skins.length]));
    hair.setColorAt(i, new THREE.Color(hairs[i % hairs.length]));
  }
  pedParts = { torso, legL, legR, armL, armR, head, hair };
  for (const m of Object.values(pedParts)) {
    m.count = count;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    worldGroup.add(m);
  }
  updatePedestrians(0);
}

let lastPedAnim = -1000;
function updatePedestrians(time) {
  if (!pedestrians.length || !pedParts) return;
  if (time > 0 && time - lastPedAnim < 33) return;
  lastPedAnim = time;
  for (let i = 0; i < pedestrians.length; i++) {
    const ped = pedestrians[i];
    const t = wrap01(ped.t + time * ped.speed);
    pointAt(t, ped.side * 10.7, _vecA);
    tangentAt(t, _vecC);
    const yaw = Math.atan2(ped.side > 0 ? _vecC.x : -_vecC.x, ped.side > 0 ? _vecC.z : -_vecC.z);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const stride = Math.sin(time * 0.0072 + ped.phase);
    const bob = Math.abs(stride) * 0.045;

    _dummy.position.set(_vecA.x, 1.0 + bob, _vecA.z);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    pedParts.torso.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(_vecA.x, 1.42 + bob, _vecA.z);
    _dummy.scale.set(0.96, 1.06, 0.96);
    _dummy.updateMatrix();
    pedParts.head.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(_vecA.x, 1.455 + bob, _vecA.z);
    _dummy.scale.set(1.02, 1.0, 1.08);
    _dummy.updateMatrix();
    pedParts.hair.setMatrixAt(i, _dummy.matrix);

    _dummy.scale.set(1, 1, 1);
    _dummy.position.set(_vecA.x - rx * 0.1, 0.42 + bob * 0.3, _vecA.z - rz * 0.1);
    _dummy.rotation.set(stride * 0.45, yaw, 0);
    _dummy.updateMatrix();
    pedParts.legL.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(_vecA.x + rx * 0.1, 0.42 + bob * 0.3, _vecA.z + rz * 0.1);
    _dummy.rotation.set(-stride * 0.45, yaw, 0);
    _dummy.updateMatrix();
    pedParts.legR.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(_vecA.x - rx * 0.23, 0.98 + bob, _vecA.z - rz * 0.23);
    _dummy.rotation.set(-stride * 0.5, yaw, 0.06);
    _dummy.updateMatrix();
    pedParts.armL.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(_vecA.x + rx * 0.23, 0.98 + bob, _vecA.z + rz * 0.23);
    _dummy.rotation.set(stride * 0.5, yaw, -0.06);
    _dummy.updateMatrix();
    pedParts.armR.setMatrixAt(i, _dummy.matrix);
  }
  for (const m of Object.values(pedParts)) m.instanceMatrix.needsUpdate = true;
}

function updateCityAnimation(now) {
  updateCrowdArms(now);
  for (const tree of windTrees) tree.mesh.rotation.z = Math.sin(now * 0.0007 + tree.phase) * 0.04;
  for (const b of animatedBillboards) b.material.emissiveIntensity = b.base + Math.sin(now * 0.0022 + b.phase) * 0.25;
  for (const bm of beaconMats) bm.mat.color.setHex(Math.sin(now * 0.0038 + bm.phase) > 0.35 ? 0xff2222 : 0x3b0909);
  for (const s of signalBulbs) {
    const ph = ((now * 0.00055 + s.offset) % 3 + 3) % 3;
    const active = ph < 1 ? 0 : ph < 1.4 ? 1 : 2;
    s.bulbs.forEach((m, i) => (m.emissiveIntensity = i === active ? 2.6 : 0.12));
  }
  for (let i = 0; i < cityClouds.length; i++) {
    const c = cityClouds[i];
    c.position.x += 0.012;
    if (c.position.x > 380) c.position.x = -380;
  }
  if (oceanMesh) {
    oceanMesh.position.y = -0.92 + Math.sin(now * 0.0007) * 0.08;
  }
  if (waterSurfaceMesh?.material?.uniforms?.uTime) {
    waterSurfaceMesh.material.uniforms.uTime.value = now * 0.001;
  }
}

// --- Sculpted AAA-Style Procedural Supercar ---
function buildWheelAssembly(radius, width, rimHex, caliperHex, isFront, isRight) {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();
  pivot.add(spin);

  // Curved sidewall + flat contact patch performance tire via LatheGeometry
  const hw = width * 0.5;
  const rInner = radius * 0.68;
  const rMid = radius * 0.88;
  const pts = [
    new THREE.Vector2(rInner, -hw * 0.88),
    new THREE.Vector2(rMid, -hw),
    new THREE.Vector2(radius * 0.985, -hw * 0.88),
    new THREE.Vector2(radius, -hw * 0.62),
    new THREE.Vector2(radius, hw * 0.62),
    new THREE.Vector2(radius * 0.985, hw * 0.88),
    new THREE.Vector2(rMid, hw),
    new THREE.Vector2(rInner, hw * 0.88)
  ];
  const tireGeo = new THREE.LatheGeometry(pts, 28);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(
    tireGeo,
    new THREE.MeshStandardMaterial({ color: 0x13161a, roughness: 0.82, metalness: 0.06 })
  );
  tire.castShadow = true;
  spin.add(tire);

  // Deep-dish metallic outer barrel lip
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimHex,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.35
  });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rInner + 0.015, rInner + 0.015, width * 0.82, 24, 1, true), rimMat);
  barrel.rotation.z = Math.PI / 2;
  spin.add(barrel);

  // Outer alloy ring face
  const faceX = isRight ? hw * 0.78 : -hw * 0.78;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rInner - 0.005, 0.022, 10, 28), rimMat);
  lip.rotation.y = Math.PI / 2;
  lip.position.x = faceX;
  spin.add(lip);

  // 5-split-spoke (10 forged Y-spokes)
  for (let k = 0; k < 5; k++) {
    const baseAngle = (k / 5) * Math.PI * 2;
    for (const sOff of [-0.14, 0.14]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.026, rInner * 0.94, 0.028), rimMat);
      const a = baseAngle + sOff;
      sp.position.set(faceX * 0.92, Math.cos(a) * rInner * 0.49, Math.sin(a) * rInner * 0.49);
      sp.rotation.x = a;
      spin.add(sp);
    }
  }

  // Center-lock anodized hub nut
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.072, 0.055, 16),
    new THREE.MeshStandardMaterial({ color: caliperHex, roughness: 0.25, metalness: 0.85 })
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.x = faceX * 0.98;
  spin.add(hub);

  // Drilled steel brake rotor (spins with wheel)
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(rInner * 0.82, rInner * 0.82, 0.032, 22),
    new THREE.MeshStandardMaterial({ color: 0x6f777f, roughness: 0.32, metalness: 0.9 })
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = faceX * 0.38;
  spin.add(rotor);

  // Painted multi-piston Brembo-style brake caliper (stationary relative to wheel spin!)
  const cal = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, isFront ? 0.19 : 0.16, 0.11),
    new THREE.MeshPhysicalMaterial({ color: caliperHex, roughness: 0.28, metalness: 0.45, clearcoat: 0.9 })
  );
  cal.position.set(faceX * 0.42, 0.04, isFront ? rInner * 0.56 : -rInner * 0.56);
  pivot.add(cal);

  return { pivot, spin };
}

function createCar(data, scale = 1, isPlayer = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Automotive metallic clearcoat paint (heavy physical shader ONLY on player car!)
  const paint = isPlayer
    ? new THREE.MeshPhysicalMaterial({
        color: data.color,
        metalness: 0.78,
        roughness: 0.21,
        clearcoat: 1.0,
        clearcoatRoughness: 0.055,
        envMapIntensity: 1.5
      })
    : new THREE.MeshStandardMaterial({
        color: data.color,
        metalness: 0.78,
        roughness: 0.24,
        envMapIntensity: 1.25
      });
  const carbon = isPlayer
    ? new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: sharedCarbonTex,
        roughness: 0.36,
        metalness: 0.38,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12
      })
    : new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: sharedCarbonTex,
        roughness: 0.4,
        metalness: 0.35
      });
  const darkTrim = mat(data.accent || 0x111519, 0.46, 0.42);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9e1e6, roughness: 0.15, metalness: 0.96, envMapIntensity: 1.4 });

  // 1) TWO-PART SCULPTED SUPERCAR: Wide Lower Body + Pinched Tapered Glass Greenhouse!
  // Note: shape +X rotates to car FRONT (-Z), shape -X rotates to car REAR (+Z)
  const lowerProfile = new THREE.Shape();
  lowerProfile.moveTo(-2.22, 0.23); // rear diffuser kick-up
  lowerProfile.lineTo(-2.24, 0.72); // crisp vertical rear fascia
  lowerProfile.quadraticCurveTo(-2.06, 0.85, -1.58, 0.84); // sculpted rear deck
  lowerProfile.quadraticCurveTo(-1.05, 0.86, -0.45, 0.81); // muscular haunch drop to door
  lowerProfile.lineTo(0.86, 0.76); // sleek waist beltline
  lowerProfile.quadraticCurveTo(1.58, 0.71, 2.22, 0.46); // low dipping front hood
  lowerProfile.quadraticCurveTo(2.37, 0.31, 2.29, 0.2); // razor-sharp nose tip
  lowerProfile.lineTo(1.88, 0.16); // front undertray
  lowerProfile.lineTo(-1.78, 0.16); // low flat floor
  lowerProfile.closePath();

  const lowerGeo = new THREE.ExtrudeGeometry(lowerProfile, {
    depth: 1.54,
    bevelEnabled: true,
    bevelSegments: isPlayer ? 3 : 2,
    steps: 1,
    bevelSize: 0.09,
    bevelThickness: 0.1
  });
  lowerGeo.translate(0, 0, -0.77);
  lowerGeo.rotateY(Math.PI / 2);
  const lowerMesh = new THREE.Mesh(lowerGeo, paint);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = isPlayer;
  body.add(lowerMesh);

  // Sculpted hood power bulge / crease + metallic nose emblem
  const hoodCrease = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 1.05), paint);
  hoodCrease.position.set(0, 0.75, -1.58);
  hoodCrease.rotation.x = -0.21;
  body.add(hoodCrease);
  const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), chrome);
  badge.scale.set(1.1, 0.28, 1.35);
  badge.position.set(0, 0.56, -2.26);
  badge.rotation.x = -0.28;
  body.add(badge);

  // Sculpted arched widebody fender flares cleanly framing all 4 wheels (zero tire clipping!)
  for (const s of [-1, 1]) {
    const archF = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.062, 10, 20, Math.PI), paint);
    archF.rotation.y = Math.PI / 2;
    archF.position.set(s * 0.99, 0.37, -1.38);
    archF.castShadow = isPlayer;
    body.add(archF);

    const archR = new THREE.Mesh(new THREE.TorusGeometry(0.435, 0.072, 10, 20, Math.PI), paint);
    archR.rotation.y = Math.PI / 2;
    archR.position.set(s * 1.01, 0.39, 1.32);
    archR.castShadow = isPlayer;
    body.add(archR);

    // Sculpted side-body shoulder panel bridging front & rear arches
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.43, 1.72), paint);
    sidePanel.position.set(s * 0.9, 0.48, -0.04);
    sidePanel.castShadow = false;
    body.add(sidePanel);

    // Sculpted carbon side skirt aero blade between wheel arches
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.068, 1.66), carbon);
    skirt.position.set(s * 0.98, 0.175, -0.04);
    body.add(skirt);

    // Recessed side cooling intake with horizontal aero strakes
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.29, 0.52), mat(0x090b0f, 0.85));
    intake.position.set(s * 0.975, 0.5, 0.45);
    body.add(intake);
    const strake = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.46), paint);
    strake.position.set(s * 0.98, 0.5, 0.45);
    body.add(strake);

    // Flush metallic door handle & door seam crease
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.038, 0.19), chrome);
    handle.position.set(s * 0.996, 0.65, 0.16);
    body.add(handle);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.4, 0.018), darkTrim);
    seam.position.set(s * 0.995, 0.5, -0.56);
    body.add(seam);

    // Inner dark wheel-well backing plates (kept strictly behind the wheels)
    const wellF = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.08, 16), mat(0x090c10, 0.96));
    wellF.rotation.z = Math.PI / 2;
    wellF.position.set(s * 0.85, 0.37, -1.38);
    body.add(wellF);

    const wellR = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.08, 16), mat(0x090c10, 0.96));
    wellR.rotation.z = Math.PI / 2;
    wellR.position.set(s * 0.85, 0.39, 1.32);
    body.add(wellR);
  }

  // Fuel filler cap on rear-left quarter panel
  const fuelCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 16), chrome);
  fuelCap.rotation.z = Math.PI / 2;
  fuelCap.position.set(-0.92, 0.78, 1.56);
  body.add(fuelCap);

  // Optional center racing stripe (Apex R & Scorch RS) — exact slope angles matching lower + canopy!
  if (data.stripe) {
    const stripeMat = mat(data.color === 0xe9e8df ? 0x1a2026 : 0x14161a, 0.25, 0.45);
    const stHood = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 1.12), stripeMat);
    stHood.position.set(0, 0.77, -1.68);
    stHood.rotation.x = -0.21;
    body.add(stHood);
    const stRoof = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.028, 0.86), stripeMat);
    stRoof.position.set(0, 1.305, -0.09);
    body.add(stRoof);
    const stDeck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.68), stripeMat);
    stDeck.position.set(0, 0.935, 1.84);
    stDeck.rotation.x = 0.03;
    body.add(stDeck);
  }

  // 2) Pinched Tapered Aerodynamic Glass Greenhouse Canopy + Real Interior & Racing Driver!
  const canopyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x0b1622,
    metalness: 0.18,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.56,
    envMapIntensity: 1.85
  });

  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.38, 0.84); // rear fastback base
  cabinShape.quadraticCurveTo(-0.78, 1.18, -0.45, 1.2); // swept fastback glass
  cabinShape.lineTo(0.38, 1.19); // low athletic roofline
  cabinShape.quadraticCurveTo(0.76, 1.0, 1.02, 0.77); // steep raked windshield
  cabinShape.lineTo(-1.38, 0.8);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.06,
    bevelEnabled: true,
    bevelSegments: isPlayer ? 3 : 1,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.11
  });
  cabinGeo.translate(0, 0, -0.53);
  cabinGeo.rotateY(Math.PI / 2);
  const cabinMesh = new THREE.Mesh(cabinGeo, canopyGlass);
  cabinMesh.castShadow = isPlayer;
  body.add(cabinMesh);

  // Dark gloss/carbon roof panel sitting flush atop the tapered greenhouse
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.045, 0.86),
    data.wing === 'gt' ? carbon : paint
  );
  roofCap.position.set(0, 1.275, -0.06);
  body.add(roofCap);

  // A-pillars framing the windshield cleanly
  for (const s of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.78), darkTrim);
    aPillar.position.set(s * 0.56, 1.05, -0.68);
    aPillar.rotation.x = -0.58;
    aPillar.rotation.z = s * 0.12;
    body.add(aPillar);

    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 1.02), paint);
    cPillar.position.set(s * 0.56, 1.09, 0.84);
    cPillar.rotation.x = 0.34;
    body.add(cPillar);

    // Sculpted aero side-view mirrors on stalks
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.038, 0.05), darkTrim);
    stalk.position.set(s * 0.86, 0.92, -0.72);
    stalk.rotation.z = s * 0.18;
    body.add(stalk);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 0.16), data.wing === 'gt' ? carbon : paint);
    mirror.position.set(s * 1.01, 0.96, -0.7);
    body.add(mirror);
  }

  // Shark-fin roof antenna
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.22), darkTrim);
  fin.position.set(0, 1.335, 0.22);
  body.add(fin);

  // Interior Cockpit: dark dash, glowing gauge cluster, bucket seats, steering wheel & DRIVER!
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 0.36), mat(0x11151b, 0.88));
  dash.position.set(0, 0.88, -0.6);
  body.add(dash);
  const gauge = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.09), new THREE.MeshBasicMaterial({ color: 0x35d6ff }));
  gauge.position.set(-0.28, 0.93, -0.415);
  body.add(gauge);

  for (const s of [-0.28, 0.28]) {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.11), mat(0x2e1214, 0.85));
    seatBack.position.set(s, 0.96, 0.18);
    seatBack.rotation.x = 0.2;
    body.add(seatBack);
  }

  // Sport flat-bottom steering wheel
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 16), mat(0x181c22, 0.65));
  wheelRim.position.set(-0.28, 0.95, -0.34);
  wheelRim.rotation.x = 0.35;
  body.add(wheelRim);

  // Seated racing driver in suit & full-face helmet + tinted visor!
  const driverTorso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.18), mat(0xe3e7eb, 0.65));
  driverTorso.position.set(-0.28, 0.96, 0.03);
  driverTorso.rotation.x = 0.12;
  body.add(driverTorso);
  const driverHead = new THREE.Group();
  driverHead.position.set(-0.28, 1.155, -0.02);
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.112, 12, 10),
    new THREE.MeshPhysicalMaterial({ color: data.caliper || 0xffffff, roughness: 0.18, metalness: 0.35, clearcoat: 1.0 })
  );
  helmet.scale.set(0.95, 1.0, 1.12);
  driverHead.add(helmet);
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.17, 0.068, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0x0b1118, roughness: 0.06, metalness: 0.9, clearcoat: 1.0 })
  );
  visor.position.set(0, 0.01, -0.095);
  driverHead.add(visor);
  body.add(driverHead);

  // Dark louvers across rear engine deck
  for (let i = 0; i < 4; i++) {
    const lv = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.026, 0.09), darkTrim);
    lv.position.set(0, 1.19 - i * 0.065, 0.72 + i * 0.19);
    lv.rotation.x = 0.28;
    body.add(lv);
  }

  // 3) Aggressive Front Fascia (positioned cleanly outside nose bevel at z ≈ -2.35 .. -2.48!)
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.065, 0.5), carbon);
  splitter.position.set(0, 0.145, -2.31);
  body.add(splitter);

  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 0.14), mat(0x090b0d, 0.8, 0.3));
  frontGrille.position.set(0, 0.3, -2.37);
  body.add(frontGrille);

  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xf4fbff,
    emissive: 0xcbeaff,
    emissiveIntensity: 3.8,
    roughness: 0.08
  });
  for (const s of [-1, 1]) {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.17, 0.32), carbon);
    endplate.position.set(s * 1.02, 0.21, -2.33);
    body.add(endplate);

    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.14), mat(0x090b0d, 0.78));
    vent.position.set(s * 0.72, 0.29, -2.34);
    body.add(vent);

    // Angular dark headlight housing with dual glowing projector lenses + sharp DRL eyebrow
    const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.115, 0.18), darkTrim);
    hlHousing.position.set(s * 0.65, 0.53, -2.24);
    hlHousing.rotation.y = s * -0.18;
    body.add(hlHousing);

    const hlBlade = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.032, 0.08), hlMat);
    hlBlade.position.set(s * 0.65, 0.56, -2.32);
    hlBlade.rotation.y = s * -0.18;
    body.add(hlBlade);

    for (const px of [-0.09, 0.09]) {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), hlMat);
      lens.position.set(s * 0.65 + px, 0.515, -2.31);
      body.add(lens);
    }

    const hVent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.42), darkTrim);
    hVent.position.set(s * 0.46, 0.75, -1.62);
    hVent.rotation.x = -0.21;
    body.add(hVent);

    if (isPlayer) {
      const cone = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 17.5),
        new THREE.MeshBasicMaterial({
          map: sharedHeadlightTex,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(s * 0.78, 0.06, -10.8);
      body.add(cone);
      body.userData[`hlCone${s > 0 ? 'R' : 'L'}`] = cone;
    }
  }

  // 4) Rear Fascia: LED Lightbar, F1 Rain Light, Multi-Fin Diffuser, Quad Exhausts & Plate
  const tailBarMat = new THREE.MeshStandardMaterial({
    color: 0xff2218,
    emissive: 0xff0f08,
    emissiveIntensity: 2.6,
    roughness: 0.14
  });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.085, 0.1), tailBarMat);
  tailBar.position.set(0, 0.74, 2.33);
  body.add(tailBar);

  for (const s of [-0.62, 0.62]) {
    const tGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sharedGlowTex,
        color: 0xff2014,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    tGlow.position.set(s, 0.74, 2.43);
    tGlow.scale.set(1.2, 0.58, 1);
    body.add(tGlow);
  }

  const rearGrille = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.12), mat(0x0a0d10, 0.8));
  rearGrille.position.set(0, 0.44, 2.32);
  body.add(rearGrille);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.22, 0.26), carbon);
  diffuser.position.set(0, 0.22, 2.29);
  body.add(diffuser);
  for (let i = -2; i <= 2; i++) {
    const dFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.34), carbon);
    dFin.position.set(i * 0.34, 0.22, 2.32);
    body.add(dFin);
  }

  // Center F1 rain / brake LED beacon at rear diffuser
  const f1LightMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
  const f1Light = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.05), f1LightMat);
  f1Light.position.set(0, 0.25, 2.44);
  body.add(f1Light);

  const plateTex = createPlateTexture(data.plate || 'PRT-01');
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.145), new THREE.MeshBasicMaterial({ map: plateTex }));
  plate.position.set(0, 0.59, 2.39);
  body.add(plate);

  for (const s of [-0.58, -0.4, 0.4, 0.58]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.22, 14), chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s, 0.32, 2.36);
    body.add(pipe);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.052, 12), mat(0x050506, 1));
    hole.position.set(s, 0.32, 2.475);
    body.add(hole);
  }

  // --- NEXT-GEN CUSTOM BODY KIT SYSTEM (Dramatic live 3D aero builds!) ---
  const activeKit = isPlayer ? selectedBodyKit : (data.wing === 'gt' ? 'gt3' : 'stock');
  const effectiveWing =
    activeKit === 'gt3' ? 'gt' :
    activeKit === 'drift' ? 'drift' :
    activeKit === 'street' ? 'ducktail' :
    data.wing;
  const accentPinMat = new THREE.MeshBasicMaterial({ color: neonHexMap[selectedNeon] ?? data.caliper ?? 0xc7ff41 });

  if (activeKit === 'street') {
    // Lowered carbon street splitter + neon/accent pinstripe + side winglets + louvered rear glass
    const extLip = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.06, 0.3), carbon);
    extLip.position.set(0, 0.12, -2.52);
    body.add(extLip);
    const lipPin = new THREE.Mesh(new THREE.BoxGeometry(2.19, 0.018, 0.03), accentPinMat);
    lipPin.position.set(0, 0.125, -2.67);
    body.add(lipPin);

    for (const s of [-1, 1]) {
      const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.22, 0.48), carbon);
      winglet.position.set(s * 1.12, 0.25, 0.72);
      body.add(winglet);
      const skirtPin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 1.66), accentPinMat);
      skirtPin.position.set(s * 1.115, 0.175, -0.04);
      body.add(skirtPin);
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.038, 0.26), carbon);
      canard.position.set(s * 1.03, 0.36, -2.22);
      canard.rotation.x = -0.25;
      canard.rotation.z = s * 0.22;
      body.add(canard);
      // Smoked side rear window louver slats
      for (let l = 0; l < 3; l++) {
        const sl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.32), darkTrim);
        sl.position.set(s * 0.65, 1.12 + l * 0.05, 0.32 + l * 0.08);
        sl.rotation.z = s * 0.16;
        body.add(sl);
      }
    }
  } else if (activeKit === 'gt3') {
    // Full FIA GT3 Endurance Widebody: riveted over-fenders, tie-rod splitter, triple canards,
    // hood heat extractor, roof snorkel, number roundel, endurance diffuser & tow hooks!
    const raceSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.065, 0.62), carbon);
    raceSplitter.position.set(0, 0.115, -2.52);
    raceSplitter.castShadow = isPlayer;
    body.add(raceSplitter);
    for (const s of [-0.56, 0.56]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.38, 8), chrome);
      rod.position.set(s, 0.29, -2.5);
      rod.rotation.x = -0.35;
      body.add(rod);
    }
    // Carbon hood heat-extractor vent
    const hoodExt = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.54), carbon);
    hoodExt.position.set(0, 0.78, -1.62);
    hoodExt.rotation.x = -0.21;
    body.add(hoodExt);
    // Roof endurance air-intake snorkel
    const snorkel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.62), carbon);
    snorkel.position.set(0, 1.35, 0.04);
    body.add(snorkel);
    const snorkelHole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.05), mat(0x06080b, 1));
    snorkelHole.position.set(0, 1.35, -0.27);
    body.add(snorkelHole);

    for (const s of [-1, 1]) {
      // Wide bolted GT3 over-fenders + chrome rivet studs
      const overF = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.11, 10, 22, Math.PI), paint);
      overF.rotation.y = Math.PI / 2;
      overF.position.set(s * 1.11, 0.37, -1.38);
      overF.castShadow = isPlayer;
      body.add(overF);
      const overR = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 10, 22, Math.PI), paint);
      overR.rotation.y = Math.PI / 2;
      overR.position.set(s * 1.13, 0.39, 1.32);
      overR.castShadow = isPlayer;
      body.add(overR);
      for (let rv = 0; rv < 5; rv++) {
        const a = 0.28 + rv * 0.64;
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), chrome);
        stud.position.set(s * 1.19, 0.37 + Math.sin(a) * 0.49, -1.38 + Math.cos(a) * 0.49);
        body.add(stud);
        const studR = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), chrome);
        studR.position.set(s * 1.22, 0.39 + Math.sin(a) * 0.52, 1.32 + Math.cos(a) * 0.52);
        body.add(studR);
      }
      // Triple-stack dive-plane canards
      for (const cy of [0.26, 0.38, 0.5]) {
        const cn = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.028, 0.28), carbon);
        cn.position.set(s * 1.09, cy, -2.18);
        cn.rotation.x = -0.32;
        cn.rotation.z = s * 0.22;
        body.add(cn);
      }
      // Side endurance aero skirt barge-board
      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 1.88), carbon);
      barge.position.set(s * 1.12, 0.14, -0.02);
      body.add(barge);
      // White racing number-plate roundel on door
      const roundel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 18), new THREE.MeshBasicMaterial({ color: 0xf4f6f8 }));
      roundel.rotation.z = Math.PI / 2;
      roundel.position.set(s * 0.996, 0.5, -0.14);
      body.add(roundel);
    }
    const hookMat = new THREE.MeshBasicMaterial({ color: 0xff2626 });
    const fHook = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 16), hookMat);
    fHook.rotation.x = Math.PI / 2;
    fHook.position.set(0.42, 0.26, -2.6);
    body.add(fHook);
    const rHook = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 16), hookMat);
    rHook.rotation.x = Math.PI / 2;
    rHook.position.set(-0.44, 0.26, 2.5);
    body.add(rHook);
  } else if (activeKit === 'drift') {
    // Street-Drift Build: supercharger carbon hood blower, windshield sunstrip banner,
    // exposed rear bash-bar, titanium angled blast pipes & acid-lime front tow strap!
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.17, 0.78), carbon);
    scoop.position.set(0, 0.86, -1.42);
    scoop.rotation.x = -0.18;
    body.add(scoop);
    const scoopHole = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.08), mat(0x06080b, 1));
    scoopHole.position.set(0, 0.86, -1.81);
    body.add(scoopHole);
    // Windshield top drift sunstrip banner
    const banner = createTextPlane('PRT DRIFT', '#101610', '#c7ff41', 1.24, 0.14);
    banner.position.set(0, 1.22, -0.52);
    banner.rotation.x = -0.52;
    body.add(banner);
    // Rear exposed aluminum bash bar
    const bash = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.09, 0.1), chrome);
    bash.position.set(0, 0.42, 2.44);
    body.add(bash);
    for (const s of [-1, 1]) {
      const sideF = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.76), carbon);
      sideF.position.set(s * 1.11, 0.15, -0.02);
      body.add(sideF);
      // Extended titanium blast pipes with subtle cyan-burnt tip
      const blast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.64, 12), chrome);
      blast.rotation.x = Math.PI / 2 - 0.2;
      blast.rotation.z = s * -0.18;
      blast.position.set(s * 0.64, 0.38, 2.66);
      body.add(blast);
      const tipRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.088, 0.012, 8, 16),
        new THREE.MeshBasicMaterial({ color: 0x3ec8ff })
      );
      tipRing.position.set(s * 0.69, 0.44, 2.97);
      body.add(tipRing);
    }
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.32), new THREE.MeshBasicMaterial({ color: 0xc7ff41 }));
    strap.position.set(-0.48, 0.22, -2.56);
    strap.rotation.x = 0.28;
    body.add(strap);
  }

  // Distinct rear aero wing per body kit / model
  if (effectiveWing === 'gt') {
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.068, 0.46), carbon);
    wingBlade.position.set(0, 1.38, 2.1);
    wingBlade.rotation.x = 0.1;
    wingBlade.castShadow = true;
    body.add(wingBlade);
    for (const s of [-1, 1]) {
      const endP = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.54), carbon);
      endP.position.set(s * 1.17, 1.36, 2.1);
      body.add(endP);
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.18), darkTrim);
      pylon.position.set(s * 0.52, 1.15, 1.98);
      pylon.rotation.x = 0.22;
      body.add(pylon);
    }
  } else if (effectiveWing === 'drift') {
    // Tall chassis-mounted drift wing angled aggressively!
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.065, 0.44), carbon);
    wingBlade.position.set(0, 1.56, 2.28);
    wingBlade.rotation.x = 0.22;
    wingBlade.castShadow = true;
    body.add(wingBlade);
    for (const s of [-1, 1]) {
      const endP = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.52), paint);
      endP.position.set(s * 1.2, 1.54, 2.28);
      body.add(endP);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.92, 0.16), darkTrim);
      strut.position.set(s * 0.62, 1.08, 2.24);
      strut.rotation.x = 0.1;
      body.add(strut);
    }
  } else if (effectiveWing === 'mid') {
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.06, 0.3), paint);
    wingBlade.position.set(0, 1.12, 2.1);
    body.add(wingBlade);
    for (const s of [-0.68, 0.68]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.16), darkTrim);
      pylon.position.set(s, 0.99, 2.04);
      body.add(pylon);
    }
  } else {
    // Sleek ducktail / integrated active lip spoiler
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.125, 0.24), effectiveWing === 'ducktail' ? paint : carbon);
    lip.position.set(0, 0.94, 2.18);
    lip.rotation.x = -0.36;
    body.add(lip);
  }

  // Nitro afterburner flames + bright dynamic flash light
  const flames = new THREE.Group();
  for (const s of [-0.53, 0.53]) {
    const outerJet = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.95, 12),
      new THREE.MeshBasicMaterial({ color: 0x35d4ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    outerJet.rotation.x = Math.PI / 2;
    outerJet.position.set(s, 0.32, 2.86);
    flames.add(outerJet);
    const coreJet = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.65, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    coreJet.rotation.x = Math.PI / 2;
    coreJet.position.set(s, 0.32, 2.7);
    flames.add(coreJet);
  }
  // Only allocate nitro PointLight on the PLAYER car (removes 13 hidden PointLights evaluated on EVERY pixel!)
  const nitroLight = isPlayer ? new THREE.PointLight(0x3ad6ff, 0, 9, 2) : null;
  if (nitroLight) {
    nitroLight.position.set(0, 0.45, 2.8);
    flames.add(nitroLight);
  }
  flames.visible = false;
  body.add(flames);

  // 5) Detailed Multi-Piece Wheels & Stationary Brake Calipers
  const wheels = [];
  const wheelCoords = [
    [-1.01, 0.37, -1.38, 0.37, 0.28, true, false],
    [ 1.01, 0.37, -1.38, 0.37, 0.28, true, true],
    [-1.03, 0.39,  1.32, 0.39, 0.32, false, false],
    [ 1.03, 0.39,  1.32, 0.39, 0.32, false, true]
  ];
  for (const [wx, wy, wz, rad, w, isFront, isRight] of wheelCoords) {
    const { pivot, spin } = buildWheelAssembly(rad, w, data.rim, data.caliper, isFront, isRight);
    pivot.position.set(wx, wy, wz);
    body.add(pivot);
    wheels.push({ pivot, spin, isFront });
  }

  // 6) Multi-Layer Precision Contact Shadows (chassis umbra + 4 individual tire patches!)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.95, 5.45),
    new THREE.MeshBasicMaterial({
      map: sharedShadowTex,
      transparent: true,
      opacity: 0.86,
      depthWrite: false
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.025, 0.02);
  root.add(contactShadow);

  const penumbraShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 5.9),
    new THREE.MeshBasicMaterial({
      map: sharedShadowTex,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    })
  );
  penumbraShadow.rotation.x = -Math.PI / 2;
  penumbraShadow.position.set(0.18, 0.021, 0.14);
  root.add(penumbraShadow);

  // Dedicated tire contact shadow discs directly beneath each tire (zero floating!)
  const tireShadowMat = new THREE.MeshBasicMaterial({
    map: sharedTireShadowTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });
  for (const [wx, , wz, rad, w] of wheelCoords) {
    const tShadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.2, rad * 2.15), tireShadowMat);
    tShadow.rotation.x = -Math.PI / 2;
    tShadow.position.set(wx, 0.029, wz);
    root.add(tShadow);
  }

  // 7) Neon Underglow (ground glow pool + 4 emissive LED tube strips + dynamic PointLight bounce!)
  let neonGroup = null;
  if (isPlayer) {
    neonGroup = new THREE.Group();
    const nCol = neonHexMap[selectedNeon] ?? 0x00e5ff;
    const poolMat = new THREE.MeshBasicMaterial({
      map: sharedNeonPoolTex,
      color: nCol,
      transparent: true,
      opacity: selectedNeon === 'off' ? 0 : 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 6.95), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.033, 0.0);
    neonGroup.add(pool);

    const tubeMat = new THREE.MeshBasicMaterial({ color: nCol });
    for (const s of [-0.94, 0.94]) {
      const sideTube = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 2.25), tubeMat);
      sideTube.position.set(s, 0.145, -0.02);
      neonGroup.add(sideTube);
    }
    const frontTube = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.035, 0.055), tubeMat);
    frontTube.position.set(0, 0.14, -2.05);
    neonGroup.add(frontTube);
    const rearTube = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.035, 0.055), tubeMat);
    rearTube.position.set(0, 0.14, 1.98);
    neonGroup.add(rearTube);

    const neonLight = new THREE.PointLight(nCol, selectedNeon === 'off' ? 0 : 8.5, 9.5, 2);
    neonLight.position.set(0, 0.28, 0);
    neonGroup.add(neonLight);

    neonGroup.visible = selectedNeon !== 'off';
    neonGroup.userData = { poolMat, tubeMat, neonLight };
    root.add(neonGroup);
  }

  root.scale.setScalar(scale);
  root.userData = { wheels, body, flames, nitroLight, tailBarMat, driverHead, f1LightMat, neonGroup, color: data.color };
  return root;
}

// --- Car & Opponent Management ---
function setCar() {
  if (player) disposeObject(player);
  player = createCar(cars[selectedCar], 1, true);
  carGroup.add(player);
  const p = pointAt(0.015, 0);
  const tan = tangentAt(0.015);
  player.position.set(p.x, p.y + 0.02, p.z);
  player.rotation.order = 'YXZ';
  player.rotation.set(Math.asin(THREE.MathUtils.clamp(tan.y, -0.5, 0.5)), Math.atan2(-tan.x, -tan.z), bankAt(0.015));
  playerDist = 0.015;
  lateralOffset = 0;
  playerAirY = playerVelY = 0;
  applyThemeCarLights();
}

function applyThemeCarLights() {
  if (!player) return;
  const isNight = tracks[selectedTrack].theme === 'night';
  const cones = [player.userData.body.userData.hlConeL, player.userData.body.userData.hlConeR];
  for (const c of cones) {
    if (c) c.material.opacity = isNight ? 0.62 : 0.0;
  }
}

function placeRoadCar(o) {
  const p = pointAt(o.t, o.lane);
  const tan = tangentAt(o.t);
  o.mesh.position.set(p.x, p.y + 0.02, p.z);
  o.mesh.rotation.order = 'YXZ';
  o.mesh.rotation.set(Math.asin(THREE.MathUtils.clamp(tan.y, -0.5, 0.5)), Math.atan2(-tan.x, -tan.z), bankAt(o.t));
}

function resetOpponents() {
  for (const o of opponents) disposeObject(o.mesh);
  for (const o of traffic) disposeObject(o.mesh);
  opponents = [];
  traffic = [];

  const palette = [0x1c9fc4, 0xd8dce0, 0x2ca368, 0x8d48b8, 0xe84d23];
  const aiMult = difficulty === 'hard' ? 1.13 : difficulty === 'easy' ? 0.84 : 1.0;

  if (mode !== 'freedrive' && mode !== 'timetrial') {
    for (let i = 0; i < 5; i++) {
      const carDef = cars[(selectedCar + i + 1) % cars.length];
      const mesh = createCar({ ...carDef, color: palette[i], stripe: i % 2 === 0 }, 0.96, false);
      carGroup.add(mesh);
      const startT = wrap01(0.015 - i * 0.0045);
      const baseLane = i % 2 ? 2.6 : -2.6;
      const baseSpeed = (43 + i * 2.2) * aiMult;
      const o = {
        mesh,
        t: startT,
        prevT: startT,
        lap: i > 0 && startT > 0.5 ? 0 : 1,
        lane: baseLane,
        baseLane,
        speed: baseSpeed,
        baseSpeed,
        speedKnock: 0,
        latVel: 0,
        yawKnock: 0,
        damage: 0,
        hitFlash: 0,
        hitCooldown: 0,
        color: palette[i],
        length: trackLength,
        isOpponent: true
      };
      placeRoadCar(o);
      opponents.push(o);
    }
  }

  if (tracks[selectedTrack].theme === 'city' || tracks[selectedTrack].theme === 'night') {
    const trafficPalette = [0xe8ecee, 0x455a73, 0xb86d28, 0x266e5e, 0x7d3d48, 0xc9cbd0, 0x202732, 0x2d5488];
    for (let i = 0; i < 8; i++) {
      const carDef = cars[(i + selectedCar) % cars.length];
      const mesh = createCar({ ...carDef, color: trafficPalette[i], wing: 'lip', stripe: false }, 0.85, false);
      carGroup.add(mesh);
      const baseLane = i % 2 ? 4.4 : -4.4;
      const baseSpeed = 33 + i * 1.9;
      const o = {
        mesh,
        t: 0.11 + i * 0.105,
        lane: baseLane,
        baseLane,
        speed: baseSpeed,
        baseSpeed,
        speedKnock: 0,
        latVel: 0,
        yawKnock: 0,
        damage: 0,
        hitFlash: 0,
        hitCooldown: 0,
        color: trafficPalette[i],
        length: trackLength,
        isOpponent: false
      };
      placeRoadCar(o);
      traffic.push(o);
    }
  }
}

// --- Audio & FX Clean Reset ---
function silenceRaceEffects() {
  if (engineGain && audio) engineGain.gain.setTargetAtTime(0.0, audio.currentTime, 0.06);
  if (tireGain && audio) tireGain.gain.setTargetAtTime(0.0, audio.currentTime, 0.05);
  const fx = $('speedFx');
  if (fx) {
    fx.style.opacity = '0';
    fx.classList.remove('boosting');
  }
  if (player?.userData?.flames) player.userData.flames.visible = false;
  if (player?.userData?.nitroLight) player.userData.nitroLight.intensity = 0;
  impactFlash = 0;
  impactFxEl.style.opacity = '0';
  document.body.classList.remove('racing');
}

function setStartLights(count) {
  // count: 1..5 red lights on, 0 = all off, -1 = all green GO!
  for (let i = 0; i < startLightMats.length; i++) {
    if (count === -1) startLightMats[i].color.setHex(0x22ff66);
    else if (i < count) startLightMats[i].color.setHex(0xff1e1e);
    else startLightMats[i].color.setHex(0x331414);
  }
}

function setupRace() {
  mode = mode || 'quick';
  freeDrive = mode === 'freedrive';
  if (showroomPad) showroomPad.visible = false;
  buildTrack(selectedTrack);
  setCar();
  resetOpponents();
  phase = 'countdown';
  startDelay = 3.4;
  raceClock = 0;
  lap = 1;
  checkpoint = 0;
  previousDist = playerDist;
  vel = steer = drift = shake = lateralOffset = 0;
  playerLatVel = playerYawKnock = playerDamage = playerCrashCooldown = impactFlash = 0;
  playerAirY = playerVelY = lastRoadSlope = 0;
  lastBumpHit = -1;
  inWaterFlag = false;
  waterSplashClock = waterRippleClock = 0;
  barrierSparkClock = skidClock = hoodSmokeClock = 0;
  nitro = 100;
  currentGear = 1;
  isBraking = isBoosting = false;
  smokeParticles.length = 0;
  sparkParticles.length = 0;
  waterSplashParticles.length = 0;
  waterRipples.length = 0;
  waterRippleMesh.count = 0;
  debrisItems.length = 0;
  debrisMesh.count = 0;
  skidWriteIdx = 0;
  skidMesh.count = 0;
  setStartLights(3);

  document.body.classList.add('racing');
  $('menu').classList.add('hidden');
  $('garage').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('results').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('modeLabel').textContent = modeNames[mode];
  $('trackLabel').textContent = tracks[selectedTrack].name;
  $('lapText').textContent = freeDrive ? 'FREE DRIVE' : `LAP 1 / ${mode === 'timetrial' ? 1 : 3}`;
  $('countdown').classList.remove('hidden');
  $('countdown').textContent = '3';
  $('toast').classList.add('hidden');
  $('opponents').innerHTML = '';
  for (let i = 0; i < opponents.length; i++) {
    $('opponents').appendChild(document.createElement('i'));
  }
  updateCamera(0);
}

// --- Input & Web Audio ---
const keys = {};
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.code === 'Escape') {
    if (phase === 'race') pauseGame();
    else if (phase === 'paused') resumeGame();
  }
  if (e.code === 'KeyC' && !e.repeat) {
    cameraMode = cameraMode === 'chase' ? 'cockpit' : 'chase';
    showToast(cameraMode === 'chase' ? 'CHASE CAMERA' : 'COCKPIT CAMERA');
  }
  if (e.code === 'KeyV' && !e.repeat && cameraMode === 'chase') {
    cameraDistance = cameraDistance === 7.4 ? 10.8 : cameraDistance === 10.8 ? 5.6 : 7.4;
    showToast(`CAMERA DISTANCE ${cameraDistance.toFixed(1)}M`);
  }
});
addEventListener('keyup', e => (keys[e.code] = false));

// Multi-touch mobile driving controls (maps directly into keyboard state!)
let touchDriftToggle = false;
document.querySelectorAll('.touch-btn[data-key]').forEach(btn => {
  const code = btn.dataset.key;
  const press = e => {
    e.preventDefault();
    startAudio();
    keys[code] = true;
    btn.classList.add('active');
    try { btn.setPointerCapture?.(e.pointerId); } catch {}
  };
  const release = e => {
    e.preventDefault();
    keys[code] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
});
// Tap-to-toggle DRIFT button on mobile (easy to use with one right thumb!)
const touchDriftBtn = $('touchDriftBtn');
if (touchDriftBtn) {
  touchDriftBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    touchDriftToggle = !touchDriftToggle;
    keys.Space = touchDriftToggle;
    touchDriftBtn.classList.toggle('active', touchDriftToggle);
    showToast(touchDriftToggle ? 'DRIFT MODE ON' : 'DRIFT MODE OFF');
  });
}
const touchCamBtn = $('touchCamBtn');
if (touchCamBtn) {
  touchCamBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    cameraMode = cameraMode === 'chase' ? 'hood' : cameraMode === 'hood' ? 'far' : 'chase';
    showToast(cameraMode === 'chase' ? 'CHASE CAMERA' : cameraMode === 'hood' ? 'HOOD CAMERA' : 'FAR CAMERA');
  });
}

function startAudio() {
  if (audio || !soundOn) return;
  audio = new (window.AudioContext || window.webkitAudioContext)();
  const master = audio.createGain();
  master.gain.value = 0.16;
  master.connect(audio.destination);

  engineOsc = audio.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 55;
  engineGain = audio.createGain();
  engineGain.gain.value = 0;
  const engFilter = audio.createBiquadFilter();
  engFilter.type = 'lowpass';
  engFilter.frequency.value = 460;
  engineOsc.connect(engFilter);
  engFilter.connect(engineGain);
  engineGain.connect(master);
  engineOsc.start();

  tireOsc = audio.createOscillator();
  tireOsc.type = 'sawtooth';
  tireGain = audio.createGain();
  tireGain.gain.value = 0;
  const tireFilter = audio.createBiquadFilter();
  tireFilter.type = 'highpass';
  tireFilter.frequency.value = 920;
  tireOsc.connect(tireFilter);
  tireFilter.connect(tireGain);
  tireGain.connect(master);
  tireOsc.start();

  musicOsc = audio.createOscillator();
  musicOsc.type = 'triangle';
  musicOsc.frequency.value = 110;
  musicGain = audio.createGain();
  musicGain.gain.value = 0.011;
  const musicFilter = audio.createBiquadFilter();
  musicFilter.type = 'lowpass';
  musicFilter.frequency.value = 680;
  musicOsc.connect(musicFilter);
  musicFilter.connect(musicGain);
  musicGain.connect(master);
  musicOsc.start();

  const notes = [110, 164.81, 220, 164.81, 130.81, 196, 261.63, 196];
  musicTimer = setInterval(() => {
    if (audio && soundOn) {
      musicOsc.frequency.setTargetAtTime(notes[musicStep++ % notes.length], audio.currentTime, 0.035);
      musicGain.gain.setTargetAtTime(musicStep % 4 === 0 ? 0.006 : 0.012, audio.currentTime, 0.05);
    }
  }, 440);
  audio.master = master;
}

function blip(freq = 240, dur = 0.12, type = 'sine', vol = 0.12) {
  if (!audio || !soundOn) return;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, audio.currentTime);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.55), audio.currentTime + dur);
  g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  o.connect(g);
  g.connect(audio.master);
  o.start();
  o.stop(audio.currentTime + dur);
}

// Realistic multi-layer car crash sound (sub-bass body thud + filtered noise metallic crunch)
function playCrashSound(severity = 0.7) {
  if (!audio || !soundOn) return;
  const sev = THREE.MathUtils.clamp(severity, 0.18, 1.0);
  const now = audio.currentTime;

  const thud = audio.createOscillator();
  const thudG = audio.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(125 + sev * 40, now);
  thud.frequency.exponentialRampToValueAtTime(28, now + 0.24 + sev * 0.12);
  thudG.gain.setValueAtTime(0.34 * sev, now);
  thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.26 + sev * 0.12);
  thud.connect(thudG);
  thudG.connect(audio.master);
  thud.start(now);
  thud.stop(now + 0.4);

  const dur = 0.16 + sev * 0.24;
  const bufLen = Math.floor(audio.sampleRate * dur);
  const buf = audio.createBuffer(1, bufLen, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.34));
  }
  const src = audio.createBufferSource();
  src.buffer = buf;
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(650 + sev * 900, now);
  bp.Q.value = 1.4;
  const ng = audio.createGain();
  ng.gain.setValueAtTime(0.3 * sev, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(bp);
  bp.connect(ng);
  ng.connect(audio.master);
  src.start(now);
}

function toggleSound() {
  soundOn = !soundOn;
  $('soundToggle').innerHTML = `♪ <span>SOUND ${soundOn ? 'ON' : 'OFF'}</span>`;
  if (soundOn) {
    startAudio();
    if (audio) audio.master.gain.setTargetAtTime(0.16, audio.currentTime, 0.05);
  } else if (audio) {
    audio.master.gain.setTargetAtTime(0, audio.currentTime, 0.05);
  }
}

function showToast(message) {
  const t = $('toast');
  t.textContent = message;
  t.classList.remove('hidden');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => t.classList.add('hidden'), 1200);
}

function pauseGame() {
  if (phase !== 'race') return;
  phase = 'paused';
  silenceRaceEffects();
  document.body.classList.add('racing');
  $('pause').classList.remove('hidden');
}

function resumeGame() {
  if (phase !== 'paused') return;
  phase = 'race';
  $('pause').classList.add('hidden');
  last = performance.now();
}

function position() {
  const playerTotal = lap + playerDist;
  return 1 + opponents.filter(o => (o.lap + o.t) > playerTotal).length;
}

function formatTime(t) {
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor(t * 10) % 10}`;
}

function showResults() {
  phase = 'results';
  silenceRaceEffects();
  $('results').classList.remove('hidden');
  const pos = position();
  const suffix = pos === 1 ? 'ST' : pos === 2 ? 'ND' : pos === 3 ? 'RD' : 'TH';
  const kitLabel = { stock: 'STOCK', street: 'STREET KIT', gt3: 'GT3 WIDEBODY', drift: 'DRIFT SPEC' }[selectedBodyKit] || 'STOCK';
  $('resultTitle').innerHTML = pos === 1 ? 'RACE<br><em>WON.</em>' : 'RACE<br><em>FINISHED.</em>';
  $('resultText').textContent = `${pos}${suffix} · ${formatTime(raceClock)} · ${cars[selectedCar].name} (${kitLabel}) · ${tracks[selectedTrack].name}`;
}

// Live 2D HUD Minimap Radar (draws real track spline, start line, player, opponents & traffic)
const minimapCanvas = $('minimap');
const minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
let minimapTrackCache = null;

function drawMinimap() {
  if (!minimapCtx || !trackCurve) return;
  const w = minimapCanvas.width, h = minimapCanvas.height;
  if (!minimapTrackCache || minimapTrackCache.idx !== selectedTrack) {
    const pts = [];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const samples = 96;
    for (let i = 0; i < samples; i++) {
      const p = pointAt(i / samples, 0);
      pts.push({ x: p.x, z: p.z });
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const pad = 16;
    const scale = Math.min((w - pad * 2) / (maxX - minX || 1), (h - pad * 2) / (maxZ - minZ || 1));
    const cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
    minimapTrackCache = { idx: selectedTrack, pts, cx, cz, scale };
  }
  const { pts, cx, cz, scale } = minimapTrackCache;
  const toX = x => w * 0.5 + (x - cx) * scale;
  const toY = z => h * 0.5 + (z - cz) * scale;

  minimapCtx.clearRect(0, 0, w, h);

  // Track outline & surface
  minimapCtx.lineJoin = 'round';
  minimapCtx.lineCap = 'round';
  minimapCtx.beginPath();
  pts.forEach((p, i) => (i === 0 ? minimapCtx.moveTo(toX(p.x), toY(p.z)) : minimapCtx.lineTo(toX(p.x), toY(p.z))));
  minimapCtx.closePath();
  minimapCtx.strokeStyle = 'rgba(255,255,255,0.16)';
  minimapCtx.lineWidth = 7;
  minimapCtx.stroke();
  minimapCtx.strokeStyle = 'rgba(180,205,220,0.68)';
  minimapCtx.lineWidth = 2.5;
  minimapCtx.stroke();

  // Start / Finish line marker
  const sf = pts[0];
  minimapCtx.fillStyle = '#c7ff41';
  minimapCtx.fillRect(toX(sf.x) - 3, toY(sf.z) - 3, 6, 6);

  // Traffic dots
  minimapCtx.fillStyle = 'rgba(180,190,200,0.55)';
  for (const o of traffic) {
    minimapCtx.beginPath();
    minimapCtx.arc(toX(o.mesh.position.x), toY(o.mesh.position.z), 2, 0, Math.PI * 2);
    minimapCtx.fill();
  }
  // Opponent dots
  minimapCtx.fillStyle = '#24d5ff';
  for (const o of opponents) {
    minimapCtx.beginPath();
    minimapCtx.arc(toX(o.mesh.position.x), toY(o.mesh.position.z), 3.1, 0, Math.PI * 2);
    minimapCtx.fill();
  }
  // Player marker
  if (player) {
    minimapCtx.fillStyle = '#c7ff41';
    minimapCtx.beginPath();
    minimapCtx.arc(toX(player.position.x), toY(player.position.z), 4.2, 0, Math.PI * 2);
    minimapCtx.fill();
    minimapCtx.strokeStyle = '#0a120a';
    minimapCtx.lineWidth = 1.4;
    minimapCtx.stroke();
  }
}

// --- Simulation Tick ---
function raceTick(dt) {
  drawMinimap();
  if (phase === 'countdown') {
    const prevN = Math.ceil(startDelay);
    startDelay -= dt;
    const n = Math.ceil(startDelay);
    $('countdown').textContent = n > 0 ? String(n) : 'GO!';
    if (n > 0) setStartLights(Math.min(5, 6 - n));
    if (n <= 0) {
      setStartLights(-1);
      if (startDelay < -0.55) {
        phase = 'race';
        setStartLights(0);
        $('countdown').classList.add('hidden');
        blip(560, 0.24, 'triangle', 0.18);
      }
    } else if (n !== prevN) {
      blip(300 + n * 70, 0.11, 'sine', 0.08);
    }
    return;
  }
  if (phase !== 'race') return;

  raceClock += dt;
  const kitBonuses = {
    stock: { top: 0, acc: 0, handling: 0, brake: 0 },
    street: { top: 6, acc: 4, handling: 3, brake: 2 },
    gt3: { top: 4, acc: 3, handling: 10, brake: 8 },
    drift: { top: 2, acc: 8, handling: 6, brake: 2 }
  };
  const kb = kitBonuses[selectedBodyKit] || kitBonuses.stock;
  const baseSpec = cars[selectedCar];
  const spec = {
    ...baseSpec,
    top: baseSpec.top + kb.top,
    acc: baseSpec.acc + kb.acc,
    handling: baseSpec.handling + kb.handling,
    brake: baseSpec.brake + kb.brake
  };
  const accel = keys.KeyW || keys.ArrowUp;
  const brake = keys.KeyS || keys.ArrowDown;
  const turn = (keys.KeyA || keys.ArrowLeft ? -1 : 0) + (keys.KeyD || keys.ArrowRight ? 1 : 0);
  const boost = Boolean((keys.ShiftLeft || keys.ShiftRight) && nitro > 0 && accel);
  const hand = Boolean(keys.Space);
  isBraking = Boolean(brake);
  isBoosting = boost;

  const max = spec.top / 3.6;
  const nitroMax = Math.min(305, spec.top * 1.12) / 3.6;
  const traction = Math.max(0.24, 1 - 0.74 * (vel / max));
  const curTanSlope = tangentAt(playerDist, _vecC);
  const slopeSin = THREE.MathUtils.clamp(curTanSlope.y, -0.45, 0.45);
  const waterDepth = waterDepthAt(playerDist);
  const isInWater = waterDepth > 0.08;
  const gripFactor = isInWater ? 0.8 : 1.0;

  // Natural uphill gravity drag & downhill acceleration boost + shallow water drag
  let a = accel ? (5.9 + spec.acc * 0.044) * traction * (isInWater ? 0.92 : 1.0) : 0;
  a -= slopeSin * 5.8;
  if (brake) a -= (12.8 + spec.brake * 0.058) * gripFactor;
  if (boost) {
    a += 8.0;
    nitro = Math.max(0, nitro - 24 * dt);
  } else {
    nitro = Math.min(100, nitro + 8.5 * dt);
  }
  if (!accel && !brake) a -= vel * (0.02 + 0.036 * Math.pow(vel / max, 2));
  if (isInWater && vel > 14) a -= (vel - 14) * 0.095 * waterDepth;
  if (hand && vel > 12) a -= 1.85;
  vel = THREE.MathUtils.clamp(vel + a * dt, 0, boost ? nitroMax : max);

  const kph = vel * 3.6;
  const turnRate = (0.54 + spec.handling / 150) * Math.min(1.28, 0.28 + kph / 122) * (isInWater ? 0.9 : 1.0);
  steer = THREE.MathUtils.damp(steer, turn * turnRate, isInWater ? 3.8 : 5.4, dt);
  const targetDrift = (hand && kph > 40 ? Math.abs(steer) * Math.min(1, kph / 95) : 0) + (isInWater && kph > 55 ? Math.abs(steer) * 0.28 : 0);
  drift = THREE.MathUtils.damp(drift, targetDrift, isInWater ? 3.4 : 4.6, dt);

  // One-time toast on water crossing entry
  if (isInWater && !inWaterFlag) {
    showToast('WATER CROSSING');
  }
  inWaterFlag = isInWater;

  // Track-space integration with variable road width, lateral knockback physics & SOLID barrier bounce
  playerCrashCooldown = Math.max(0, playerCrashCooldown - dt);
  playerLatVel = THREE.MathUtils.damp(playerLatVel, 0, isInWater ? 3.9 : 5.2, dt);
  playerYawKnock = THREE.MathUtils.damp(playerYawKnock, 0, 5.0, dt);
  impactFlash = THREE.MathUtils.damp(impactFlash, 0, 5.5, dt);
  impactFxEl.style.opacity = String(impactFlash.toFixed(3));

  const curRoadW = roadWidthAt(playerDist);
  lateralOffset += (steer * vel * (hand ? 0.054 : 0.037) * (isInWater ? 1.12 : 1.0) + playerLatVel) * dt;
  const laneLimit = curRoadW * 0.5 - 1.1;
  const off = Math.abs(lateralOffset) > laneLimit;
  barrierSparkClock += dt;
  if (off) {
    const sign = Math.sign(lateralOffset);
    const impactLat = Math.abs(playerLatVel) + Math.abs(steer * vel * 0.04);
    lateralOffset = sign * laneLimit;
    playerLatVel = -sign * Math.max(2.2, impactLat * 0.58);
    playerYawKnock += -sign * Math.min(0.28, 0.06 + impactLat * 0.02);
    vel *= Math.max(0.88, 1 - 1.15 * dt - Math.min(0.08, impactLat * 0.01));
    shake = Math.min(1, shake + 0.14 + Math.min(0.35, impactLat * 0.03));
    if (vel > 12 && barrierSparkClock > 0.05) {
      barrierSparkClock = 0;
      const wallPos = pointAt(playerDist, sign * (curRoadW * 0.5 + 0.3), new THREE.Vector3());
      wallPos.y += 0.45;
      const back = tangentAt(playerDist, new THREE.Vector3()).multiplyScalar(-vel * 0.25);
      spawnSparks(wallPos, back, 10);
      if (playerCrashCooldown <= 0) {
        playCrashSound(Math.min(0.65, 0.22 + impactLat * 0.04));
        playerCrashCooldown = 0.2;
      }
    }
  } else if (Math.abs(lateralOffset) > laneLimit - 0.7) {
    shake = Math.min(1, shake + 0.035 * dt * 10);
  }

  const forward = vel * dt * (hand ? 1.015 : 1);
  playerDist = wrap01(playerDist + forward / trackLength);
  const center = pointAt(playerDist, lateralOffset, _vecA);
  const tan = tangentAt(playerDist, _vecC);
  const roadPitch = Math.asin(THREE.MathUtils.clamp(tan.y, -0.5, 0.5));
  const roadBank = bankAt(playerDist);

  // Ramp crest launch & gravity landing physics (natural vertical hop over bridge crest!)
  const slopeDrop = lastRoadSlope - roadPitch;
  if (playerAirY <= 0.01 && slopeDrop > 0.014 && vel > 28) {
    playerVelY = Math.min(8.2, slopeDrop * vel * 3.1);
  }
  lastRoadSlope = roadPitch;

  // Speed bump suspension hop & rumble
  const bumps = tracks[selectedTrack]?.speedBumps || [];
  for (let b = 0; b < bumps.length; b++) {
    if (Math.abs(playerDist - bumps[b]) < 0.004 && lastBumpHit !== b && vel > 6) {
      lastBumpHit = b;
      playerVelY = Math.max(playerVelY, Math.min(3.4, vel * 0.095));
      shake = Math.min(1, shake + 0.16);
      blip(88, 0.1, 'triangle', 0.12);
    } else if (Math.abs(playerDist - bumps[b]) > 0.018 && lastBumpHit === b) {
      lastBumpHit = -1;
    }
  }

  if (playerAirY > 0 || playerVelY > 0) {
    playerVelY -= 19.5 * dt;
    playerAirY += playerVelY * dt;
    if (playerAirY <= 0) {
      // Soft natural landing with suspension squat!
      if (playerVelY < -2.6) {
        shake = Math.min(1, shake + Math.min(0.45, Math.abs(playerVelY) * 0.06));
        player.userData.body.rotation.x += 0.05;
        playCrashSound(Math.min(0.38, Math.abs(playerVelY) * 0.045));
      }
      playerAirY = 0;
      playerVelY = 0;
    }
  }

  player.position.set(
    center.x,
    center.y + 0.02 + playerAirY + Math.sin(raceClock * 15) * (vel > 10 && playerAirY < 0.05 ? 0.008 : 0.0),
    center.z
  );
  player.rotation.order = 'YXZ';
  player.rotation.set(
    roadPitch + (playerAirY > 0.05 ? playerVelY * 0.02 : 0),
    Math.atan2(-tan.x, -tan.z) + steer * 0.16 + (hand ? steer * 0.13 : 0) + playerYawKnock,
    roadBank
  );

  // Speed-dependent Water Splash particles & expanding Ripple Rings!
  if (isInWater && vel > 4 && playerAirY < 0.25) {
    waterSplashClock += dt;
    waterRippleClock += dt;
    if (waterSplashClock > Math.max(0.022, 0.065 - vel * 0.0008)) {
      waterSplashClock = 0;
      spawnWaterSplashes(player, vel, vel > 35 ? 3 : 2);
    }
    if (waterRippleClock > 0.09) {
      waterRippleClock = 0;
      spawnWaterRipple(center.x, -0.04, center.z, 1.0 + Math.min(0.9, vel * 0.015));
    }
  }

  // Wheel spin, front steering pivot, body roll, pitch squat/dive, damage tilt, driver lean & lights
  player.userData.wheels.forEach(({ pivot, spin, isFront }) => {
    spin.rotation.x -= vel * dt * 2.55;
    if (isFront) pivot.rotation.y = steer * 0.24;
  });
  player.userData.body.rotation.z = THREE.MathUtils.damp(
    player.userData.body.rotation.z,
    -steer * 0.042 - drift * steer * 0.045 + playerDamage * Math.sin(raceClock * 2.2) * 0.012,
    5.5, dt
  );
  player.userData.body.rotation.x = THREE.MathUtils.damp(
    player.userData.body.rotation.x,
    isBraking && vel > 4 ? 0.028 : boost ? -0.026 : accel ? -0.01 : 0,
    6.0, dt
  );
  if (player.userData.driverHead) {
    player.userData.driverHead.rotation.z = THREE.MathUtils.damp(player.userData.driverHead.rotation.z, -steer * 0.22, 6, dt);
    player.userData.driverHead.rotation.y = THREE.MathUtils.damp(player.userData.driverHead.rotation.y, steer * 0.28, 6, dt);
  }
  if (player.userData.tailBarMat) {
    player.userData.tailBarMat.emissiveIntensity = isBraking ? 5.6 : 2.3;
  }
  if (player.userData.f1LightMat) {
    const blink = isBraking || Math.sin(raceClock * 18) > 0.2;
    player.userData.f1LightMat.color.setHex(blink ? 0xff2818 : 0x550808);
  }
  if (player.userData.flames) {
    player.userData.flames.visible = boost;
    if (boost) {
      player.userData.flames.scale.set(1, 1, 0.85 + Math.random() * 0.35);
      if (player.userData.nitroLight) player.userData.nitroLight.intensity = 10 + Math.random() * 4;
    } else if (player.userData.nitroLight) {
      player.userData.nitroLight.intensity = 0;
    }
  }

  // Light engine-hood smoke wisp when player car has sustained heavy damage
  if (playerDamage > 0.3) {
    hoodSmokeClock += dt;
    if (hoodSmokeClock > Math.max(0.06, 0.22 - playerDamage * 0.14)) {
      hoodSmokeClock = 0;
      const wp = player.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.85, -1.6));
      smokeParticles.push({
        p: wp,
        v: new THREE.Vector3((Math.random() - 0.5) * 1.4, 2.2 + Math.random() * 1.4, (Math.random() - 0.5) * 1.4),
        age: 0,
        life: 0.65 + Math.random() * 0.45
      });
    }
  }

  // --- SOLID CAR-TO-CAR RIGID COLLISION PHYSICS (Zero ghosting through cars!) ---
  const halfLen = 2.3; // physical half-length for solid bumper contact
  const halfWid = 1.06; // physical half-width for solid door-to-door contact
  const allOtherCars = [...opponents, ...traffic];
  for (const o of allOtherCars) {
    o.hitCooldown = Math.max(0, o.hitCooldown - dt);
    o.hitFlash = Math.max(0, o.hitFlash - dt);

    // Recover knocked opponents/traffic smoothly back toward their racing lane & speed
    o.speedKnock = THREE.MathUtils.damp(o.speedKnock, 0, 1.85, dt);
    o.latVel = THREE.MathUtils.damp(o.latVel, 0, 3.6, dt);
    o.yawKnock = THREE.MathUtils.damp(o.yawKnock, 0, 3.8, dt);
    o.speed = THREE.MathUtils.clamp(o.baseSpeed + o.speedKnock, 6, 82);
    o.lane += o.latVel * dt;
    // Gently steer back toward baseLane once knockback subsides
    if (Math.abs(o.latVel) < 1.2) {
      o.lane = THREE.MathUtils.damp(o.lane, o.baseLane, 1.35, dt);
    }
    // Keep knocked cars bouncing off variable-width side barriers with sparks!
    const oLimit = roadWidthAt(o.t) * 0.5 - 1.15;
    if (Math.abs(o.lane) > oLimit) {
      const s = Math.sign(o.lane);
      o.lane = s * oLimit;
      if (Math.abs(o.latVel) > 1.5) {
        const wPos = pointAt(o.t, s * (roadWidthAt(o.t) * 0.5 + 0.25), new THREE.Vector3());
        wPos.y += 0.5;
        spawnSparks(wPos, new THREE.Vector3(0, 1, 0), 14);
        playCrashSound(0.45);
      }
      o.latVel *= -0.55;
      o.speedKnock -= 6;
      o.yawKnock += -s * 0.14;
      stampSkidPair(o.mesh);
    }

    if (o.isOpponent) o.prevT = o.t;
    o.t = wrap01(o.t + (o.speed * dt) / o.length);
    if (o.isOpponent && o.prevT > 0.9 && o.t < 0.1) o.lap++;

    placeRoadCar(o);
    // Opponents & traffic also kick up real water splash particles when crossing the ford!
    if (waterDepthAt(o.t) > 0.15 && o.speed > 10 && Math.random() < 0.22) {
      spawnWaterSplashes(o.mesh, o.speed, 1);
    }
    o.mesh.rotation.y += o.yawKnock;
    o.mesh.userData.body.rotation.z = THREE.MathUtils.damp(
      o.mesh.userData.body.rotation.z,
      -o.latVel * 0.02 + o.damage * Math.sin(raceClock * 3) * 0.015,
      6, dt
    );
    if (o.mesh.userData.tailBarMat) {
      o.mesh.userData.tailBarMat.emissiveIntensity = o.hitFlash > 0 ? 6.0 : 2.1;
    }
    o.mesh.userData.wheels.forEach(({ spin }) => (spin.rotation.x -= o.speed * dt * 2.55));

    // Signed wrapped track-space separation (meters)
    let dtWrap = o.t - playerDist;
    if (dtWrap > 0.5) dtWrap -= 1;
    if (dtWrap < -0.5) dtWrap += 1;
    const ds = dtWrap * trackLength; // + means other car is AHEAD of player
    const dl = o.lane - lateralOffset; // + means other car is RIGHT of player

    const overlapLen = halfLen * 2 - Math.abs(ds);
    const overlapWid = halfWid * 2 - Math.abs(dl);

    if (overlapLen > 0 && overlapWid > 0) {
      // Exact world-space contact point between the two cars
      const contactPt = player.position.clone().lerp(o.mesh.position, 0.5);
      contactPt.y += 0.55;
      const carTan = tangentAt(playerDist, new THREE.Vector3());

      if (overlapLen < overlapWid) {
        // FRONT-TO-REAR / REAR-END CRASH!
        const dir = ds >= 0 ? 1 : -1;
        const pushM = overlapLen + 0.08;
        // Solid separation: push both cars apart so they CANNOT pass through!
        playerDist = wrap01(playerDist - (dir * pushM * 0.55) / trackLength);
        o.t = wrap01(o.t + (dir * pushM * 0.45) / o.length);

        const relSpeed = Math.abs(vel - o.speed);
        const sev = THREE.MathUtils.clamp((relSpeed + 5) / 36, 0.25, 1.0);

        if (dir > 0) {
          // Player slammed into the BACK of another car!
          vel = Math.max(0, vel - Math.max(6, relSpeed * 0.58));
          o.speedKnock += Math.max(8, relSpeed * 0.72);
          o.latVel += (dl >= 0 ? 1 : -1) * (2.5 + sev * 5.0);
          o.yawKnock += (dl >= 0 ? -1 : 1) * (0.12 + sev * 0.22);
          player.userData.body.rotation.x += 0.085 * sev; // dramatic hood dive
        } else {
          // Opponent rammed player from behind!
          vel = Math.min(spec.top * 1.15 / 3.6, vel + Math.max(5, relSpeed * 0.5));
          o.speedKnock -= Math.max(7, relSpeed * 0.55);
          player.userData.body.rotation.x -= 0.07 * sev;
        }
        playerYawKnock += (dl >= 0 ? -1 : 1) * sev * 0.14;
        playerDamage = Math.min(1, playerDamage + sev * 0.22);
        o.damage = Math.min(1, o.damage + sev * 0.25);
        o.hitFlash = 0.65;
        shake = Math.min(1, shake + 0.45 + sev * 0.45);
        impactFlash = Math.min(0.85, 0.28 + sev * 0.52);
        stampSkidPair(player);
        stampSkidPair(o.mesh);
        spawnSparks(contactPt, carTan.multiplyScalar(-vel * 0.18), Math.round(18 + sev * 26));
        if (sev > 0.35) spawnDebris(contactPt, o.color, Math.round(4 + sev * 8));
        if (o.hitCooldown <= 0) {
          playCrashSound(sev);
          o.hitCooldown = 0.25;
        }
      } else {
        // SIDE-SWIPE / DOOR-SLAM COLLISION!
        const pushDir = dl >= 0 ? 1 : -1;
        const pushM = overlapWid + 0.06;
        lateralOffset -= pushDir * pushM * 0.52;
        o.lane += pushDir * pushM * 0.48;

        const latImpact = Math.abs(playerLatVel - o.latVel) + 4;
        const sev = THREE.MathUtils.clamp(latImpact / 18, 0.22, 0.95);
        playerLatVel = -pushDir * Math.max(3.6, latImpact * 0.55);
        o.latVel = pushDir * Math.max(4.4, latImpact * 0.68);
        playerYawKnock += pushDir * sev * 0.16;
        o.yawKnock += -pushDir * sev * 0.24;
        vel *= Math.max(0.9, 1 - sev * 0.08);
        o.speedKnock -= sev * 4.5;
        playerDamage = Math.min(1, playerDamage + sev * 0.1);
        o.damage = Math.min(1, o.damage + sev * 0.12);
        o.hitFlash = 0.45;
        shake = Math.min(1, shake + 0.3 + sev * 0.35);
        impactFlash = Math.min(0.7, 0.18 + sev * 0.35);
        stampSkidPair(player);
        spawnSparks(contactPt, carTan.multiplyScalar(-vel * 0.2), Math.round(14 + sev * 18));
        if (sev > 0.5) spawnDebris(contactPt, o.color, 4);
        if (o.hitCooldown <= 0) {
          playCrashSound(sev * 0.85);
          o.hitCooldown = 0.22;
        }
      }

      // Immediately refresh rendered positions after solid separation
      const sepP = pointAt(playerDist, lateralOffset, _vecA);
      player.position.x = sepP.x;
      player.position.z = sepP.z;
      placeRoadCar(o);
      o.mesh.rotation.y += o.yawKnock;
    }
  }

  // Stamp tire skid marks during drifting or hard high-speed braking
  skidClock += dt;
  if (((drift > 0.2 && vel > 10) || (isBraking && vel > 18)) && skidClock > 0.032) {
    skidClock = 0;
    stampSkidPair(player);
  }
  updateCrashVfx(dt);
  updateWaterVfx(dt);

  // Checkpoint validation & lap completion
  const gates = [0.25, 0.5, 0.75];
  if (!freeDrive) {
    if (checkpoint < gates.length && previousDist < gates[checkpoint] && playerDist >= gates[checkpoint]) {
      showToast(`CHECKPOINT ${checkpoint + 1} / 3`);
      checkpoint++;
    }
    const crossed = previousDist > 0.9 && playerDist < 0.1;
    if (crossed && checkpoint >= gates.length) {
      checkpoint = 0;
      const totalLaps = mode === 'timetrial' ? 1 : 3;
      lap++;
      if (lap > totalLaps) {
        showResults();
        return;
      }
      showToast(`LAP ${lap} / ${totalLaps}`);
    }
    $('lapText').textContent = `LAP ${Math.min(lap, mode === 'timetrial' ? 1 : 3)} / ${mode === 'timetrial' ? 1 : 3}`;
  }
  previousDist = playerDist;

  // Dynamic audio & visual speed FX (crisp radial speed lines instead of blurry canvas!)
  if (engineOsc && audio) {
    engineOsc.frequency.setTargetAtTime(55 + vel * 12.2 + (boost ? 62 : 0), audio.currentTime, 0.045);
    engineGain.gain.setTargetAtTime(0.025 + vel * 0.0055, audio.currentTime, 0.08);
    tireOsc.frequency.setTargetAtTime(180 + vel * 3, audio.currentTime, 0.04);
    tireGain.gain.setTargetAtTime(drift > 0.2 ? Math.min(0.075, drift * 0.065) : 0.0001, audio.currentTime, 0.06);
  }

  shake = THREE.MathUtils.damp(shake, 0, 3.2, dt);
  const gear = Math.max(1, Math.min(7, Math.floor(kph / 42) + 1));
  if (gear !== currentGear && kph > 18) {
    currentGear = gear;
    blip(gear % 2 ? 150 : 190, 0.085, 'square', 0.042);
  }

  const fx = $('speedFx');
  if (fx) {
    const intensity = THREE.MathUtils.clamp((kph - 110) / 190, 0, 0.65) + (boost ? 0.22 : 0);
    fx.style.opacity = String(intensity);
    fx.classList.toggle('boosting', boost);
  }

  // Drift tire smoke emission
  smokeClock += dt;
  if (drift > 0.16 && vel > 11) {
    while (smokeClock > 0.028) {
      smokeClock -= 0.028;
      for (const side of [-1, 1]) {
        const wp = player.localToWorld(new THREE.Vector3(side * 0.96, 0.26, 1.38));
        const back = new THREE.Vector3(0, 0, 1).applyQuaternion(player.quaternion);
        smokeParticles.push({
          p: wp,
          v: back.multiplyScalar(2.4 + Math.random() * 2.8).add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.1 + Math.random() * 1.4, 0)),
          age: 0,
          life: 0.72 + Math.random() * 0.55
        });
      }
    }
  }
  updateSmoke(dt);

  // Move directional shadow camera with player car so shadows stay razor-sharp around the car
  if (sunLight.userData.dir) {
    sunLight.target.position.copy(player.position);
    sunLight.position.copy(player.position).addScaledVector(sunLight.userData.dir, 145);
  }

  // HUD updates
  const pos = position();
  const playerTotal = lap + playerDist;
  $('speed').textContent = String(Math.round(kph)).padStart(3, '0');
  $('gear').textContent = String(gear);
  $('rpmFill').style.width = `${Math.min(100, (kph / spec.top) * 100)}%`;
  $('nitroFill').style.width = `${nitro}%`;
  $('nitroText').textContent = `${Math.round(nitro)}%`;
  $('raceClock').textContent = formatTime(raceClock);
  $('raceProgress').style.width = `${Math.min(100, playerDist * 100)}%`;
  $('position').textContent = String(pos);
  [...$('opponents').children].forEach((x, i) => {
    x.className = opponents[i] && (opponents[i].lap + opponents[i].t) > playerTotal ? 'ahead' : '';
  });
  $('driftTag').style.opacity = drift > 0.18 ? Math.min(1, drift * 2) : 0;
  drawMinimap();
}

function updateSmoke(dt) {
  for (let i = smokeParticles.length - 1; i >= 0; i--) {
    const p = smokeParticles[i];
    p.age += dt;
    if (p.age >= p.life) {
      smokeParticles.splice(i, 1);
      continue;
    }
    p.p.addScaledVector(p.v, dt);
    p.v.y += 0.3 * dt;
  }
  while (smokeParticles.length > smokeCapacity) smokeParticles.shift();
  for (let i = 0; i < smokeCapacity; i++) {
    const p = smokeParticles[i];
    smokePositions[i * 3] = p ? p.p.x : 0;
    smokePositions[i * 3 + 1] = p ? p.p.y : -100;
    smokePositions[i * 3 + 2] = p ? p.p.z : 0;
  }
  smokeGeometry.attributes.position.needsUpdate = true;
  smokeGeometry.setDrawRange(0, smokeParticles.length);
}

function updateCamera(dt) {
  if (!player) return;

  if (phase === 'menu' || phase === 'garage') {
    const t = performance.now() * 0.00022;
    const r = phase === 'garage' ? 6.2 : 7.4;
    const y = phase === 'garage' ? 1.85 : 2.35;
    camera.position.set(Math.sin(t + 0.85) * r, y, Math.cos(t + 0.85) * r);
    camera.lookAt(0, 0.68, 0.02);
    const targetFov = phase === 'garage' ? 43 : 47;
    if (Math.abs(lastFov - targetFov) > 0.05) {
      camera.fov = lastFov = targetFov;
      camera.updateProjectionMatrix();
    }
    return;
  }

  _vecA.set(0, 0, -1).applyQuaternion(player.quaternion); // forward
  const speedShake = Math.max(0, vel - 38) * 0.0014;
  const shakeAmt = shake * 0.2 + speedShake;

  let targetFov = 60;
  if (cameraMode === 'cockpit' || cameraMode === 'hood') {
    // Clean unobstructed hood/roof view just ahead of the tinted windshield (no helmet/glass clipping!)
    const eye = _vecB.set(0, 1.38, -0.78).applyMatrix4(player.matrixWorld);
    camera.position.copy(eye);
    camera.position.x += (Math.random() - 0.5) * shakeAmt * 0.1;
    _lookTarget.copy(player.position).addScaledVector(_vecA, 24);
    _lookTarget.y += 1.05;
    camera.lookAt(_lookTarget);
    targetFov = 68 + (isBoosting ? 5 : 0);
  } else {
    const dist = cameraMode === 'far' ? Math.max(cameraDistance, 10.6) : cameraDistance;
    _camDesired.copy(player.position).addScaledVector(_vecA, -dist);
    _camDesired.y += cameraMode === 'far' ? 3.55 : 2.65;
    camera.position.lerp(_camDesired, 1 - Math.exp(-5.2 * Math.max(dt, 0.016)));
    camera.position.x += (Math.random() - 0.5) * shakeAmt;
    _lookTarget.copy(player.position).addScaledVector(_vecA, 7.5);
    _lookTarget.y += 0.95;
    camera.lookAt(_lookTarget);
    targetFov = 60 + Math.min(13, vel * 0.24) + (isBoosting ? 4 : 0);
  }

  camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4.0, Math.max(dt, 0.016));
  if (Math.abs(camera.fov - lastFov) > 0.05) {
    lastFov = camera.fov;
    camera.updateProjectionMatrix();
  }
}

function updateNeonUnderglow(now) {
  const ng = player?.userData?.neonGroup;
  if (!ng) return;
  const active = selectedNeon !== 'off';
  ng.visible = active;
  if (!active) return;

  const isNight = tracks[selectedTrack]?.theme === 'night';
  const color = ng.userData.neonLight.color;
  if (selectedNeon === 'rgb') {
    color.setHSL((now * 0.00028) % 1, 1.0, 0.55);
  } else {
    color.setHex(neonHexMap[selectedNeon] ?? 0x00e5ff);
  }
  ng.userData.poolMat.color.copy(color);
  ng.userData.tubeMat.color.copy(color);
  const pulse = 0.88 + Math.sin(now * 0.006) * 0.12;
  ng.userData.poolMat.opacity = (isNight ? 0.84 : 0.48) * pulse;
  ng.userData.neonLight.intensity = (isNight ? 12.5 : 5.5) * pulse;
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.04, (now - last) / 1000 || 0);
  last = now;
  if (phase === 'race' || phase === 'countdown') raceTick(dt);
  if (phase !== 'paused') {
    updatePedestrians(now);
    updateCityAnimation(now);
  }
  updateNeonUnderglow(now);
  updateCamera(dt);

  // ALWAYS render directly to screen at FULL native HD resolution (fixes 5-second quality drop & washout!)
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

// --- Menu & Garage UI ---
function getActiveCarStats() {
  const bonuses = {
    stock: { top: 0, acc: 0, handling: 0, brake: 0 },
    street: { top: 6, acc: 4, handling: 3, brake: 2 },
    gt3: { top: 4, acc: 3, handling: 10, brake: 8 },
    drift: { top: 2, acc: 8, handling: 6, brake: 2 }
  };
  const kb = bonuses[selectedBodyKit] || bonuses.stock;
  const c = cars[selectedCar];
  return {
    ...c,
    top: c.top + kb.top,
    acc: c.acc + kb.acc,
    handling: Math.min(100, c.handling + kb.handling),
    brake: Math.min(100, c.brake + kb.brake)
  };
}

function renderCarInfo() {
  const c = getActiveCarStats();
  const kitLabel = { stock: 'FACTORY', street: 'STREET KIT', gt3: 'GT3 WIDEBODY', drift: 'DRIFT SPEC' }[selectedBodyKit] || 'FACTORY';
  $('carIndex').textContent = `${String(selectedCar + 1).padStart(2, '0')} / 05`;
  $('carName').textContent = c.name;
  $('carClass').textContent = `${c.kind} · ${kitLabel}`;
  $('carPips').innerHTML = cars.map((_, i) => `<i class="${i === selectedCar ? 'on' : ''}"></i>`).join('');
  const stats = [
    ['TOP SPEED', c.top, 340],
    ['ACCELERATION', c.acc, 85],
    ['HANDLING', c.handling, 100],
    ['BRAKING', c.brake, 100]
  ];
  $('carStats').innerHTML = stats
    .map(([n, v, m]) => `<div class="stat"><span>${n}</span><div class="bar"><i style="width:${(v / m) * 100}%"></i></div><b>${Math.round((v / m) * 100)}</b></div>`)
    .join('');
}

function renderTracks() {
  const icons = ['◈', '▲', '◆'];
  $('trackCards').innerHTML = tracks
    .map((t, i) => `<button class="track-card ${i === selectedTrack ? 'active' : ''}" data-track="${i}"><b>${icons[i]} ${t.name}</b><small>${t.sub}</small></button>`)
    .join('');
  document.querySelectorAll('.track-card').forEach(b => {
    b.onclick = () => {
      selectedTrack = +b.dataset.track;
      renderTracks();
      buildTrack(selectedTrack);
      applyThemeCarLights();
    };
  });
}

function ensureShowroomPad() {
  if (!showroomPad) {
    showroomPad = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.7, 0.16, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0x1a2128,
        roughness: 0.28,
        metalness: 0.42,
        clearcoat: 0.85,
        clearcoatRoughness: 0.18
      })
    );
    base.position.y = -0.08;
    base.receiveShadow = true;
    showroomPad.add(base);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.22, 4.34, 64),
      new THREE.MeshBasicMaterial({ color: 0xc7ff41, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.006;
    showroomPad.add(ring);
    scene.add(showroomPad);
  }
  showroomPad.visible = true;
}

function showPreview() {
  if (player) disposeObject(player);
  ensureShowroomPad();
  player = createCar(cars[selectedCar], 1, true);
  player.position.set(0, 0.02, 0);
  player.rotation.y = -0.35;
  carGroup.add(player);
  applyThemeCarLights();
  if (sunLight.userData.dir) {
    sunLight.target.position.set(0, 0, 0);
    sunLight.position.copy(sunLight.userData.dir).multiplyScalar(145);
  }
}

function returnToMenu() {
  phase = 'menu';
  silenceRaceEffects();
  $('pause').classList.add('hidden');
  $('results').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('garage').classList.add('hidden');
  $('menu').classList.remove('hidden');
  opponents.forEach(o => disposeObject(o.mesh));
  traffic.forEach(o => disposeObject(o.mesh));
  opponents = [];
  traffic = [];
  buildTrack(selectedTrack);
  showPreview();
}

function openGarage(m) {
  mode = m;
  phase = 'garage';
  silenceRaceEffects();
  $('menu').classList.add('hidden');
  $('garage').classList.remove('hidden');
  renderCarInfo();
  renderTracks();
  buildTrack(selectedTrack);
  showPreview();
}

document.querySelectorAll('[data-mode]').forEach(b => (b.onclick = () => openGarage(b.dataset.mode)));
$('backMenu').onclick = returnToMenu;
$('prevCar').onclick = () => {
  selectedCar = (selectedCar + cars.length - 1) % cars.length;
  renderCarInfo();
  showPreview();
};
$('nextCar').onclick = () => {
  selectedCar = (selectedCar + 1) % cars.length;
  renderCarInfo();
  showPreview();
};
document.querySelectorAll('[data-kit]').forEach(b => {
  b.onclick = () => {
    selectedBodyKit = b.dataset.kit;
    document.querySelectorAll('[data-kit]').forEach(x => x.classList.toggle('selected', x === b));
    if (phase === 'garage') {
      renderCarInfo();
      showPreview();
    }
  };
});
document.querySelectorAll('[data-neon]').forEach(b => {
  b.onclick = () => {
    selectedNeon = b.dataset.neon;
    document.querySelectorAll('[data-neon]').forEach(x => x.classList.toggle('selected', x === b));
    updateNeonUnderglow(performance.now());
  };
});
document.querySelectorAll('[data-difficulty]').forEach(b => {
  b.onclick = () => {
    difficulty = b.dataset.difficulty;
    document.querySelectorAll('[data-difficulty]').forEach(x => x.classList.toggle('selected', x === b));
  };
});
$('launch').onclick = () => {
  startAudio();
  setupRace();
};
$('pauseBtn').onclick = pauseGame;
$('resume').onclick = resumeGame;
$('restart').onclick = setupRace;
$('quit').onclick = returnToMenu;
$('raceAgain').onclick = setupRace;
$('resultMenu').onclick = returnToMenu;
$('soundToggle').onclick = toggleSound;

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualitySetting === 'high' ? 1.35 : qualitySetting === 'medium' ? 1.0 : 0.85));
  rebuildPostTarget();
});

$('quality').onchange = e => {
  qualitySetting = e.target.value;
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualitySetting === 'high' ? 1.35 : qualitySetting === 'medium' ? 1.0 : 0.85));
  renderer.shadowMap.enabled = qualitySetting !== 'low';
  if (sunLight) {
    const mapSize = qualitySetting === 'high' ? 1024 : 768;
    sunLight.shadow.mapSize.set(mapSize, mapSize);
    sunLight.shadow.map?.dispose();
    sunLight.shadow.map = null;
  }
  rebuildPostTarget();
  scene.traverse(o => {
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) m.needsUpdate = true;
    }
  });
};

// Initial showcase build
makeSceneLights();
buildTrack(0);
showPreview();
setTimeout(() => $('loading').classList.add('done'), 650);
