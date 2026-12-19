// Home page: scroll-driven 3D section (class prefix "im-").
// Scattered points snap into a high-entropy oxide crystal, then the same atoms
// rebuild as a 2D device, a qubit lattice, a layered electrode and a solid–liquid
// interface probed by laser beams (sum-frequency generation) and X-rays as you scroll.
// All visible text lives in index.html; if WebGL or three.js fails, the page
// falls back to the plain hero and highlight cards.

const wrapper = document.querySelector(".im-wrapper");
const params = new URLSearchParams(location.search);
const debugProgress = params.has("im") ? Math.min(1, Math.max(0, parseFloat(params.get("im")) || 0)) : null;

const showPlain = () => {
  wrapper?.classList.add("is-plain");
  wrapper?.querySelectorAll(".hero-content, .metrics article, .im-scrim, .im-cue").forEach((el) => el.removeAttribute("style"));
  document.documentElement.classList.remove("im-on");
  window.startNetwork?.();
};

if (wrapper) {
  if (params.has("plain")) {
    showPlain();
  } else {
    const tooSlow = setTimeout(showPlain, 8000);
    try {
      const [THREE, { RoundedBoxGeometry }] = await Promise.all([
        import("three"),
        import("three/addons/geometries/RoundedBoxGeometry.js"),
      ]);
      clearTimeout(tooSlow);
      if (!wrapper.classList.contains("is-plain")) start(THREE, RoundedBoxGeometry);
    } catch (error) {
      clearTimeout(tooSlow);
      console.warn("Immersive section unavailable, showing the plain version.", error);
      showPlain();
    }
  }
}

function start(THREE, RoundedBoxGeometry) {
  const stage = wrapper.querySelector(".im-stage");
  const canvas = wrapper.querySelector(".im-canvas");
  const heroContent = wrapper.querySelector(".hero-content");
  const panels = Array.from(wrapper.querySelectorAll(".metrics article"));
  const scrim = wrapper.querySelector(".im-scrim");
  const cue = wrapper.querySelector(".im-cue");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- colour palettes for the atoms (a = default; compare with ?pal=b or ?pal=c) ----------
  // The SFG beams, the cyan ordered layer and the X-rays keep their own colours in every palette.
  const PALETTES = {
    a: { // aurora: sapphire, iris, orchid, rose and champagne on pearl, iridescent finish
      species: [0x4f8dff, 0x8a6bff, 0xc46bf2, 0xff7aa8, 0xffc87a], anion: 0xeef1fb, disorderMix: 0.3,
      chalc2D: 0xffd27a, contact2D: 0xf3e2c0, bond2D: 0xffd9a0,
      dot: 0xb9c6ff, coupler: 0x6fe9ff, li: 0x7ff5c4,
      bond: 0xc8cff0, slabMix: 0.35, env: [0xffffff, 0x7f8cff, 0xff8fc0, 0xffd08a], rimA: 0x6f7dff, rimB: 0xff7ab0,
      sheetGrad: [0x4f8dff, 0x8a6bff, 0xc46bf2], qubitGrad: [0x3ff0d8, 0x4f8dff, 0x8a6bff, 0xc46bf2],
      cat: { roughness: 0.2, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.5, iridescenceIOR: 1.45, iridescenceThicknessRange: [200, 520] },
      an: { roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, iridescence: 0.85, iridescenceIOR: 1.3, iridescenceThicknessRange: [300, 650], sheen: 0.5, sheenColor: 0xdfe6ff },
    },
    b: { // jewel: emerald, sapphire, amethyst, ruby and topaz on ivory, polished
      species: [0x1fc896, 0x3d6dff, 0x9b4dff, 0xff3d6e, 0xffb43d], anion: 0xf3eee4, disorderMix: 0.3,
      chalc2D: 0xffc65a, contact2D: 0xf1dcb0, bond2D: 0xffd38a,
      dot: 0xc9d2ff, coupler: 0x6fe9ff, li: 0x9cf5d2,
      bond: 0xd8d2c4, slabMix: 0.45, env: [0xffffff, 0x6f8dff, 0xff7aa0, 0xffd08a], rimA: 0x4f7dff, rimB: 0xff5f8f,
      sheetGrad: [0x3d6dff, 0x9b4dff], qubitGrad: [0x1fc896, 0x3d6dff, 0x9b4dff, 0xff3d6e],
      cat: { roughness: 0.14, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.2, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 400] },
      an: { roughness: 0.32, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.18, sheen: 0.4, sheenColor: 0xfff4e0 },
    },
    c: { // gold: champagne, rose gold, copper, bronze and platinum on pearl, metallic
      species: [0xf4cf7a, 0xeba58e, 0xdb8a55, 0xc9a06a, 0xdfe3ea], anion: 0xf4f1ea, disorderMix: 0.25,
      chalc2D: 0xf4cf7a, contact2D: 0xfff0c8, bond2D: 0xffe2a8,
      dot: 0xe6dcc8, coupler: 0xffd9a0, li: 0x8ff0c8,
      bond: 0xe2d6bf, slabMix: 0.35, env: [0xffffff, 0xffe2b0, 0xffb8a0, 0xfff1d0], rimA: 0xffc78a, rimB: 0xff9f8a,
      sheetGrad: [0xeba58e, 0xdb8a55], qubitGrad: [0xfff0c8, 0xf4cf7a, 0xeba58e, 0xdb8a55],
      cat: { roughness: 0.24, metalness: 0.75, clearcoat: 0.6, clearcoatRoughness: 0.15, iridescence: 0.15, iridescenceIOR: 1.5, iridescenceThicknessRange: [250, 450] },
      an: { roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, iridescence: 0.6, iridescenceIOR: 1.3, iridescenceThicknessRange: [300, 600], sheen: 0.4, sheenColor: 0xfff4e0 },
    },
  };
  const PAL = PALETTES[params.get("pal")] || PALETTES.a;
  // colour at t (0..1) along one of the palette's gradients
  const gradient = (stops) => {
    const cs = stops.map((c) => new THREE.Color(c));
    return (t) => {
      const x = Math.min(1, Math.max(0, t)) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(x));
      return cs[i].clone().lerp(cs[i + 1], x - i);
    };
  };
  const sheetColor = gradient(PAL.sheetGrad), qubitColor = gradient(PAL.qubitGrad);

  // ---------- renderer, scene, camera ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x07090c, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07090c, 0.016);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  // Environment of a few soft light panels, kept dim for the dark mood.
  const envScene = new THREE.Scene();
  const panel = (color, w, h, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(...look);
    envScene.add(m);
  };
  panel(PAL.env[0], 10, 6, [0, 10, 6], [0, 0, 0]);
  panel(PAL.env[1], 6, 10, [12, 0, -4], [0, 0, 0]);
  panel(PAL.env[2], 6, 10, [-12, 2, -6], [0, 0, 0]);
  panel(PAL.env[3], 8, 3, [0, -8, 8], [0, 0, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();

  const key = new THREE.SpotLight(0xfff3e6, 900, 0, 0.55, 0.85, 2);
  key.position.set(-14, 26, 22);
  scene.add(key, key.target);
  const rimCyan = new THREE.PointLight(PAL.rimA, 260, 0, 2);
  rimCyan.position.set(16, -4, -12);
  const rimViolet = new THREE.PointLight(PAL.rimB, 220, 0, 2);
  rimViolet.position.set(-16, 6, -14);
  scene.add(rimCyan, rimViolet, new THREE.HemisphereLight(0x9fb4c8, 0x07090c, 0.35));

  // ---------- deterministic randomness ----------
  let seed = 20251218;
  const rand = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ---------- atoms: 256 cations + 256 anions, reused by every state ----------
  const NX = 16, NY = 4, NZ = 8;
  const cations = [], anions = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
    ((i + j + k) % 2 === 0 ? cations : anions).push([i, j, k]);
  }
  const NC = cations.length, NA = anions.length, N = NC + NA; // 256, 256
  // five cation species, equal shares, shuffled (high-entropy mixing)
  const species = Array.from({ length: NC }, (_, n) => n % 5);
  for (let n = NC - 1; n > 0; n--) { const m = Math.floor(rand() * (n + 1)); [species[n], species[m]] = [species[m], species[n]]; }
  const SPECIES_COLORS = PAL.species.map((c) => new THREE.Color(c));
  const OXYGEN = new THREE.Color(PAL.anion);

  const STATES = 7; // 0 disorder, 1 crystal, 2 2D device, 3 qubits, 4 layered electrode, 5 probed interface, 6 crystal (outro)
  const pos = Array.from({ length: STATES }, () => new Float32Array(N * 3));
  const col = Array.from({ length: STATES }, () => new Float32Array(N * 3));
  const scl = Array.from({ length: STATES }, () => new Float32Array(N));
  const setAtom = (s, n, p, c, r) => {
    pos[s].set(p, n * 3);
    col[s][n * 3] = c.r; col[s][n * 3 + 1] = c.g; col[s][n * 3 + 2] = c.b;
    scl[s][n] = r;
  };
  // atom n < NC is a cation, n >= NC an anion
  const catColor = (n) => SPECIES_COLORS[species[n]];

  // State 0: scattered, like the old network header
  for (let n = 0; n < N; n++) {
    const p = [(rand() - 0.5) * 46, (rand() - 0.5) * 24, -14 + (rand() - 0.5) * 30];
    const c = n < NC ? catColor(n).clone().lerp(OXYGEN, PAL.disorderMix) : OXYGEN.clone().multiplyScalar(0.8);
    setAtom(0, n, p, c, n < NC ? 0.2 : 0.15);
  }

  // State 1 and 6: rock-salt crystal shaped as a nanoribbon
  const A = 1.0;
  const crystal = (s) => {
    cations.forEach(([i, j, k], n) => setAtom(s, n, [(i - 7.5) * A, (j - 1.5) * A, (k - 3.5) * A], catColor(n), 0.33));
    anions.forEach(([i, j, k], n) => setAtom(s, NC + n, [(i - 7.5) * A, (j - 1.5) * A, (k - 3.5) * A], OXYGEN, 0.22));
  };
  crystal(1);
  crystal(6);

  // State 2: MoS2-like sheet (128 metal + 256 chalcogen) with two metal contacts (128 atoms)
  {
    const b = 1.12, h = b * Math.sqrt(3) / 2, cols = 16, rows = 8;
    const x0 = -((cols - 1) * b + b / 2) / 2, z0 = -((rows - 1) * h) / 2;
    const CHALC = new THREE.Color(PAL.chalc2D), CONTACT = new THREE.Color(PAL.contact2D);
    let c = 0, a = 0;
    for (let v = 0; v < rows; v++) for (let u = 0; u < cols; u++) {
      const x = x0 + u * b + (v % 2) * b / 2, z = z0 + v * h;
      setAtom(2, c++, [x, 0, z], sheetColor((x - x0) / ((cols - 1) * b + b / 2)), 0.3);
      setAtom(2, NC + a++, [x + b / 2, 0.78, z + h / 3], CHALC, 0.24);
      setAtom(2, NC + a++, [x + b / 2, -0.78, z + h / 3], CHALC, 0.24);
    }
    // contacts: two 4x4x4 blocks resting on the sheet ends
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
      setAtom(2, c++, [side * (7.6 + i * 0.82 - 1.2), 1.5 + j * 0.82, (k - 1.5) * 0.82 * 1.6], CONTACT, 0.36);
    }
  }

  // State 3: heavy-hex qubit lattice (qubits on hexagon corners and edge midpoints)
  const qubitNodes = [];
  let qx0 = 0, qx1 = 1;
  const couplerSegments = [];
  {
    const R = 2.5, verts = new Map(), edges = new Map();
    const keyOf = (x, z) => `${Math.round(x * 100)},${Math.round(z * 100)}`;
    const addVert = (x, z) => { const k = keyOf(x, z); if (!verts.has(k)) verts.set(k, [x, z]); return k; };
    for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) {
      const cx = (q - 1.5) * R * Math.sqrt(3) + (r % 2) * R * Math.sqrt(3) / 2 - R * Math.sqrt(3) / 4;
      const cz = (r - 0.5) * R * 1.5;
      const ks = [];
      for (let c = 0; c < 6; c++) {
        const ang = Math.PI / 6 + c * Math.PI / 3;
        ks.push(addVert(cx + R * Math.cos(ang), cz + R * Math.sin(ang)));
      }
      for (let c = 0; c < 6; c++) { const e = [ks[c], ks[(c + 1) % 6]].sort().join("|"); edges.set(e, [ks[c], ks[(c + 1) % 6]]); }
    }
    for (const [, v] of verts) qubitNodes.push([v[0], 0, v[1]]);
    for (const [, [ka, kb]] of edges) {
      const a = verts.get(ka), b = verts.get(kb);
      const mid = [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2];
      qubitNodes.push(mid);
      couplerSegments.push([[a[0], 0, a[1]], mid], [mid, [b[0], 0, b[1]]]);
    }
    qx0 = Math.min(...qubitNodes.map((p) => p[0])); qx1 = Math.max(...qubitNodes.map((p) => p[0]));
    // cations cluster into the qubit nodes, coloured along the palette gradient from left to right
    const Q = qubitNodes.length;
    for (let n = 0; n < NC; n++) {
      const q = n % Q, slot = Math.floor(n / Q), slots = Math.ceil(NC / Q);
      const t = (slot + 0.5) / slots, phi = Math.acos(1 - 2 * t), th = Math.PI * (1 + Math.sqrt(5)) * slot;
      const rr = 0.42;
      const node = qubitNodes[q];
      setAtom(3, n, [node[0] + rr * Math.sin(phi) * Math.cos(th), node[1] + rr * Math.cos(phi), node[2] + rr * Math.sin(phi) * Math.sin(th)], qubitColor((node[0] - qx0) / (qx1 - qx0)), 0.2);
    }
    // anions become dots along the couplers
    const S = couplerSegments.length, DOT = new THREE.Color(PAL.dot);
    for (let n = 0; n < NA; n++) {
      const sIdx = n % S, slot = Math.floor(n / S), slots = Math.ceil(NA / S);
      const [a, b] = couplerSegments[sIdx], t = 0.18 + 0.64 * ((slot + 0.5) / slots);
      setAtom(3, NC + n, [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t], DOT, 0.1);
    }
  }

  // State 4: layered electrode, stacked Li | O TM O | Li | O TM O (8 x 8 per layer)
  const isLithium = new Uint8Array(N);
  {
    const layers = ["Li", "O", "TM", "O", "Li", "O", "TM", "O"];
    const gaps = { Li: 1.15, O: 0.85, TM: 0.85 };
    let y = 0; const ys = [];
    layers.forEach((L, idx) => { if (idx) y += Math.max(gaps[L], gaps[layers[idx - 1]]); ys.push(y); });
    const yMid = y / 2, LI = new THREE.Color(PAL.li);
    let tm = 0, li = 0, ox = 0;
    // TM and Li layers use cations (128 + 128), O layers use anions (4 x 64)
    const tmIdx = [], liIdx = [];
    for (let n = 0; n < NC; n++) (n % 2 === 0 ? tmIdx : liIdx).push(n);
    layers.forEach((L, idx) => {
      for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) {
        const off = L === "O" ? 0.5 : 0;
        const p = [(u - 3.5 + off * ((idx % 4) === 1 ? 1 : -1) * 0.5) * 1.05, ys[idx] - yMid, (v - 3.5) * 1.05];
        if (L === "TM") { const n = tmIdx[tm++]; setAtom(4, n, p, catColor(n), 0.3); }
        else if (L === "Li") { const n = liIdx[li++]; setAtom(4, n, p, LI, 0.17); isLithium[n] = 1; }
        else setAtom(4, NC + ox++, p, OXYGEN, 0.22);
      }
    });
  }

  // State 5: a solid–liquid interface under optical and X-ray probes.
  // Solid: two rock-salt layers of 16 x 8 sites, top surface at y = 0. Liquid: 128 polar
  // molecules (one cation + one anion each). The first molecular layer is ordered and polar,
  // which is what sum-frequency generation sees; the liquid above it is random (no signal).
  const inSlab = new Uint8Array(N), orderedPairs = [], liquidPairs = [], orderedCenters = [];
  {
    let s5 = 7741; // own random stream, so the other states and their timing stay exactly as before
    const r5 = () => { s5 = (s5 * 16807) % 2147483647; return (s5 - 1) / 2147483646; };
    // the electrode's transition-metal atoms (even cations) build the solid, its lithium the liquid
    const order = Array.from({ length: NC }, (_, n) => n).sort((x, y) => (x % 2) - (y % 2) || x - y);
    let c = 0, a = 0;
    for (let i = 0; i < 16; i++) for (let k = 0; k < 8; k++) for (let j = 0; j < 2; j++) {
      const p = [(i - 7.5) * 1.0, (j - 1) * 1.0, (k - 3.5) * 1.0];
      if ((i + j + k) % 2 === 0) { const n = order[c++]; setAtom(5, n, p, catColor(n).clone().lerp(OXYGEN, PAL.slabMix), 0.31); inSlab[n] = 1; }
      else { const n = NC + a++; setAtom(5, n, p, OXYGEN, 0.21); inSlab[n] = 1; }
    }
    const HEAD = new THREE.Color(0x35f2dc), TAIL = new THREE.Color(0xe6fffb), BULK = new THREE.Color(0x4f6475);
    const molecule = (center, dir, ordered) => {
      const nc = order[c++], na = NC + a++, h = 0.36;
      setAtom(5, na, [center[0] - dir[0] * h, center[1] - dir[1] * h, center[2] - dir[2] * h], ordered ? TAIL : BULK, ordered ? 0.2 : 0.15);
      setAtom(5, nc, [center[0] + dir[0] * h, center[1] + dir[1] * h, center[2] + dir[2] * h], ordered ? HEAD : BULK.clone().lerp(HEAD, 0.18), ordered ? 0.18 : 0.13);
      (ordered ? orderedPairs : liquidPairs).push(nc, na);
    };
    // ordered layer: 16 x 4 molecules, all tilted the same way, anion end toward the solid
    const tilt = 0.3, up = [Math.sin(tilt), Math.cos(tilt), 0];
    for (let u = 0; u < 16; u++) for (let v = 0; v < 4; v++) {
      const center = [(u - 7.5) * 1.0, 1.2, (v - 1.5) * 2.0];
      molecule(center, up, true);
      orderedCenters.push(center);
    }
    // bulk liquid: 64 molecules, jittered positions, random orientations
    for (let u = 0; u < 16; u++) for (let v = 0; v < 4; v++) {
      const polar = Math.acos(1 - 2 * r5()), az = r5() * Math.PI * 2;
      const dir = [Math.sin(polar) * Math.cos(az), Math.cos(polar), Math.sin(polar) * Math.sin(az)];
      molecule([(u - 7.5) * 1.0 + (r5() - 0.5) * 0.6, 2.5 + r5() * 2.6, (v - 1.5) * 2.0 + (r5() - 0.5) * 1.2], dir, false);
    }
    if (c !== NC || a !== NA) throw new Error(`interface state placed ${c}/${NC} cations and ${a}/${NA} anions`);
  }

  // per-atom stagger and arc, so atoms travel in waves instead of all at once
  const delay = new Float32Array(N), arc = new Float32Array(N * 3), phase = new Float32Array(N);
  for (let n = 0; n < N; n++) {
    delay[n] = rand();
    arc.set([(rand() - 0.5) * 6, (rand() - 0.2) * 5, (rand() - 0.5) * 6], n * 3);
    phase[n] = rand() * Math.PI * 2;
  }

  // ---------- meshes ----------
  const sphere = new THREE.SphereGeometry(1, 22, 16);
  // a soft glow in each atom's own colour, so the spheres read as lit from within
  const innerGlow = (mat, gain) => {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * ${gain.toFixed(3)};`,
      );
    };
    mat.customProgramCacheKey = () => `inner-glow-${gain}`;
    return mat;
  };
  const catMat = innerGlow(new THREE.MeshPhysicalMaterial(PAL.cat), PAL.glow ?? 0.16);
  const anMat = innerGlow(new THREE.MeshPhysicalMaterial(PAL.an), PAL.anGlow ?? 0.05);
  const catMesh = new THREE.InstancedMesh(sphere, catMat, NC);
  const anMesh = new THREE.InstancedMesh(sphere, anMat, NA);
  catMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  anMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  catMesh.frustumCulled = anMesh.frustumCulled = false;
  const world = new THREE.Group();
  world.add(catMesh, anMesh);
  scene.add(world);

  // bonds: one line set per state, faded by that state's weight
  const pairsFor = (s, test) => {
    const out = [];
    const P = pos[s];
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
      const dx = P[a * 3] - P[b * 3], dy = P[a * 3 + 1] - P[b * 3 + 1], dz = P[a * 3 + 2] - P[b * 3 + 2];
      if (test(a, b, Math.sqrt(dx * dx + dy * dy + dz * dz))) out.push(a, b);
    }
    return out;
  };
  const isCat = (n) => n < NC;
  const bondSets = [
    { s: 0, pairs: pairsFor(0, (a, b, d) => d < 5.2), color: 0xffffff, alpha: 0.16 },
    { s: 1, pairs: pairsFor(1, (a, b, d) => d < 1.05 * A && isCat(a) !== isCat(b)), color: PAL.bond, alpha: 0.5 },
    { s: 2, pairs: pairsFor(2, (a, b, d) => d < 1.05 && isCat(a) !== isCat(b)), color: PAL.bond2D, alpha: 0.4 },
    { s: 4, pairs: pairsFor(4, (a, b, d) => d < 1.2 && !isLithium[a] && !isLithium[b] && isCat(a) !== isCat(b)), color: PAL.bond, alpha: 0.38 },
    { s: 5, pairs: pairsFor(5, (a, b, d) => d < 1.05 && inSlab[a] && inSlab[b] && isCat(a) !== isCat(b)), color: PAL.bond, alpha: 0.42 },
    { s: 5, pairs: orderedPairs, color: 0x7ff5e8, alpha: 0.85 },
    { s: 5, pairs: liquidPairs, color: 0x5d7385, alpha: 0.35 },
    { s: 6, pairs: pairsFor(6, (a, b, d) => d < 1.05 * A && isCat(a) !== isCat(b)), color: PAL.bond, alpha: 0.5 },
  ].map((set) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(set.pairs.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.LineBasicMaterial({ color: set.color, transparent: true, opacity: 0, depthWrite: false });
    const lines = new THREE.LineSegments(g, m);
    lines.frustumCulled = false;
    world.add(lines);
    return { ...set, lines };
  });

  // qubit couplers (static lines) and halos
  const couplerGeo = new THREE.BufferGeometry().setFromPoints(couplerSegments.flat().map((p) => new THREE.Vector3(...p)));
  const couplers = new THREE.LineSegments(couplerGeo, new THREE.LineBasicMaterial({ color: PAL.coupler, transparent: true, opacity: 0, depthWrite: false }));
  world.add(couplers);
  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.25, "rgba(255,255,255,0.45)"); grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const haloGeo = new THREE.BufferGeometry().setFromPoints(qubitNodes.map((p) => new THREE.Vector3(...p)));
  haloGeo.setAttribute("color", new THREE.Float32BufferAttribute(qubitNodes.flatMap((p) => qubitColor((p[0] - qx0) / (qx1 - qx0)).toArray()), 3));
  const halos = new THREE.Points(
    haloGeo,
    new THREE.PointsMaterial({ map: glowTex, vertexColors: true, size: 2.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  world.add(halos);

  // gate electrode under the 2D sheet, and electrons crossing the channel
  const gate = new THREE.Mesh(
    new RoundedBoxGeometry(19.5, 0.45, 8.6, 3, 0.18),
    new THREE.MeshPhysicalMaterial({ color: 0x2a3440, metalness: 0.7, roughness: 0.32, clearcoat: 0.5 }),
  );
  gate.visible = false;
  world.add(gate);
  const ELECTRONS = 70;
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ELECTRONS * 3), 3));
  const eSeed = Array.from({ length: ELECTRONS }, () => [rand(), (rand() - 0.5) * 7, 0.25 + rand() * 0.9]);
  const electrons = new THREE.Points(eGeo, new THREE.PointsMaterial({ map: glowTex, color: 0x6ff3ff, size: 0.7, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  world.add(electrons);

  // probes for the interface state, all faded in with it.
  // Sum-frequency generation: a visible (532 nm) and an infrared (3.4 µm) beam overlap on one
  // spot of the interface; the sum-frequency beam (460 nm, the bluest of the three) leaves that
  // spot at the phase-matched angle, close to where the visible beam would reflect.
  // X-ray: a pencil beam crosses the solid and leaves with two Debye–Scherrer diffraction cones.
  const probes = new THREE.Group();
  probes.visible = false;
  world.add(probes);
  const probeMats = [];
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const glowMat = (extra) => {
    const m = extra.isPoints
      ? new THREE.PointsMaterial({ map: glowTex, size: extra.size, sizeAttenuation: true })
      : extra.isLine ? new THREE.LineBasicMaterial() : new THREE.MeshBasicMaterial();
    Object.assign(m, { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, toneMapped: false });
    m.userData.base = extra.base ?? 1;
    probeMats.push(m);
    return m;
  };
  // fade profile along a beam: t = 0 at its start, 1 at its end
  const fadeAt = (t, fadeStart, fadeEnd) => (fadeStart ? ss(0, 0.5, t) : 1) * (fadeEnd ? 1 - ss(0.5, 1, t) : 1);
  const beam = (a, b, color, r, fadeStart, fadeEnd) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const L = A.distanceTo(B), mid = A.clone().lerp(B, 0.5), unit = B.clone().sub(A).normalize();
    const c = new THREE.Color(color);
    for (const [rad, gain] of [[r, 1], [r * 4.5, 0.22]]) {
      const g = new THREE.CylinderGeometry(rad, rad, L, 12, 24, true);
      const P = g.attributes.position, C = new Float32Array(P.count * 3);
      for (let v = 0; v < P.count; v++) {
        const f = gain * fadeAt(P.getY(v) / L + 0.5, fadeStart, fadeEnd);
        C[v * 3] = c.r * f; C[v * 3 + 1] = c.g * f; C[v * 3 + 2] = c.b * f;
      }
      g.setAttribute("color", new THREE.BufferAttribute(C, 3));
      const mesh = new THREE.Mesh(g, glowMat({}));
      mesh.position.copy(mid);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
      probes.add(mesh);
    }
  };
  const SPOT = [-1.5, 0.45, 0];
  const NU_VIS = 18797, NU_IR = 2941, NU_SFG = NU_VIS + NU_IR; // wavenumbers, cm^-1
  const TH_VIS = (60 * Math.PI) / 180, TH_IR = (42 * Math.PI) / 180; // angles from the surface normal
  const TH_SFG = Math.asin((NU_VIS * Math.sin(TH_VIS) + NU_IR * Math.sin(TH_IR)) / NU_SFG); // phase matching
  const towardSpot = (th, L) => [SPOT[0] - Math.sin(th) * L, SPOT[1] + Math.cos(th) * L, SPOT[2]];
  const awayFromSpot = (th, L) => [SPOT[0] + Math.sin(th) * L, SPOT[1] + Math.cos(th) * L, SPOT[2]];
  const VIS = 0x3cf07a, IR = 0xff4a36, SFG = 0x5b78ff, XRAY = 0xdcefff;
  const XIN = [4.5, -0.5, -7.5], XOUT = [4.5, -0.5, 4.2], XEND = [4.5, -0.5, 9];
  const beamSpecs = [
    { a: towardSpot(TH_VIS, 8.5), b: SPOT, color: VIS, r: 0.07, fadeStart: true, fadeEnd: false, pulses: 5, speed: 0.5 },
    { a: towardSpot(TH_IR, 8.5), b: SPOT, color: IR, r: 0.085, fadeStart: true, fadeEnd: false, pulses: 5, speed: 0.5 },
    { a: SPOT, b: awayFromSpot(TH_SFG, 10), color: SFG, r: 0.075, fadeStart: false, fadeEnd: true, pulses: 5, speed: 0.5 },
    { a: XIN, b: XOUT, color: XRAY, r: 0.035, fadeStart: true, fadeEnd: false, pulses: 7, speed: 0.75 },
    { a: XOUT, b: XEND, color: XRAY, r: 0.035, fadeStart: false, fadeEnd: true, pulses: 0, speed: 0 },
  ];
  beamSpecs.forEach((s) => beam(s.a, s.b, s.color, s.r, s.fadeStart, s.fadeEnd));
  // Debye–Scherrer cones: rays around the transmitted beam, fading out
  {
    const pts = [], cols = [], c = new THREE.Color(XRAY), L = 3.9, RING = 96;
    const at = (h, az, len) => [XOUT[0] + Math.sin(h) * Math.cos(az) * len, XOUT[1] + Math.sin(h) * Math.sin(az) * len, XOUT[2] + Math.cos(h) * len];
    for (const half of [11, 19]) {
      const h = (half * Math.PI) / 180;
      for (let k = 0; k < 20; k++) { // rays along the cone, fading out
        pts.push(...XOUT, ...at(h, (k / 20) * Math.PI * 2, L));
        cols.push(c.r * 0.75, c.g * 0.75, c.b * 0.75, c.r * 0.12, c.g * 0.12, c.b * 0.12);
      }
      for (let k = 0; k < RING; k++) { // the ring where the cone would meet a detector
        pts.push(...at(h, (k / RING) * Math.PI * 2, L), ...at(h, ((k + 1) / RING) * Math.PI * 2, L));
        cols.push(c.r * 0.6, c.g * 0.6, c.b * 0.6, c.r * 0.6, c.g * 0.6, c.b * 0.6);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    probes.add(new THREE.LineSegments(g, glowMat({ isLine: true, base: 0.9 })));
  }
  // the ordered interfacial layer lights up where the beams overlap
  const layerGlow = (() => {
    const g = new THREE.BufferGeometry(), cols = [];
    g.setFromPoints(orderedCenters.map((p) => new THREE.Vector3(...p)));
    const c = new THREE.Color(0x00d9c6);
    orderedCenters.forEach(([x, , z]) => {
      const d2 = (x - SPOT[0]) ** 2 + (z - SPOT[2]) ** 2, f = 0.28 + 0.9 * Math.exp(-d2 / 5);
      cols.push(c.r * f, c.g * f, c.b * f);
    });
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    const pts = new THREE.Points(g, glowMat({ isPoints: true, size: 1.9, base: 0.95 }));
    probes.add(pts);
    return pts;
  })();
  // where the two input beams overlap, the interface lights up: that is where the SFG signal is made
  {
    const g = new THREE.PlaneGeometry(6.5, 6.5);
    g.setAttribute("color", new THREE.Float32BufferAttribute(Array(4).fill([0.45, 0.95, 0.9]).flat(), 3));
    const footprint = new THREE.Mesh(g, glowMat({ base: 0.6 }));
    footprint.material.map = glowTex;
    footprint.rotation.x = -Math.PI / 2;
    footprint.position.set(SPOT[0], 0.5, SPOT[2]);
    probes.add(footprint);
  }
  const spotGlow = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...SPOT)]),
    glowMat({ isPoints: true, size: 3.4, base: 0.95 }),
  );
  spotGlow.geometry.setAttribute("color", new THREE.Float32BufferAttribute([0.75, 0.82, 1], 3));
  probes.add(spotGlow);
  // light pulses travelling along the beams (evenly spaced when time stands still)
  const pulseSpecs = beamSpecs.filter((s) => s.pulses);
  const PULSES = pulseSpecs.reduce((n, s) => n + s.pulses, 0);
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PULSES * 3), 3));
  pulseGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(PULSES * 3), 3));
  probes.add(new THREE.Points(pulseGeo, glowMat({ isPoints: true, size: 0.85 })));
  const pulseColors = pulseSpecs.map((s) => new THREE.Color(s.color));
  const placePulses = (time) => {
    const P = pulseGeo.attributes.position.array, C = pulseGeo.attributes.color.array;
    let k = 0;
    pulseSpecs.forEach((s, si) => {
      for (let j = 0; j < s.pulses; j++, k++) {
        const u = (j / s.pulses + time * s.speed * 0.6) % 1;
        const f = 1.4 * fadeAt(u, s.fadeStart, s.fadeEnd);
        for (let x = 0; x < 3; x++) P[k * 3 + x] = s.a[x] + (s.b[x] - s.a[x]) * u;
        C[k * 3] = pulseColors[si].r * f; C[k * 3 + 1] = pulseColors[si].g * f; C[k * 3 + 2] = pulseColors[si].b * f;
      }
    });
    pulseGeo.attributes.position.needsUpdate = pulseGeo.attributes.color.needsUpdate = true;
  };

  // dust near the lens, for depth while the camera travels
  const dust = new THREE.Points(
    new THREE.BufferGeometry().setFromPoints(Array.from({ length: 260 }, () => new THREE.Vector3((rand() - 0.5) * 70, (rand() - 0.5) * 40, (rand() - 0.5) * 70))),
    new THREE.PointsMaterial({ map: glowTex, color: 0x9fb4c8, size: 0.35, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  scene.add(dust);

  // ---------- camera shots, one per state ----------
  // [camera position, look-at, subject shift as a fraction of width (desktop)]
  const SHOTS = [
    { p: [0, 2, 34], t: [0, 0, -4], shift: 0 },
    { p: [-13, 9, 21], t: [0, -0.5, 0], shift: 0.2 },
    { p: [2, 20, 24], t: [0, -0.5, 0], shift: 0.19 },
    { p: [0.5, 27, 11], t: [0, 0, 0.3], shift: 0.2 },
    { p: [19, 5.5, 17], t: [0, 0, 0], shift: 0.2 },
    { p: [4, 9.5, 25.5], t: [-0.5, 1.2, 0], shift: 0.25 },
    { p: [-6, 9, 30], t: [0, 0, 0], shift: 0 },
  ];
  const PHONE_SHOTS = [
    { p: [0, 2, 40], t: [0, 0, -4] },
    { p: [-16, 11, 26], t: [0, 1, 0] },
    { p: [3, 22, 25], t: [0, 1, 0] },
    { p: [0.5, 40, 13], t: [0, 0, 1.5] },
    { p: [21, 7, 20], t: [0, 1.5, 0] },
    { p: [6, 13, 31], t: [0.5, 2.6, 0] },
    { p: [-7, 11, 38], t: [0, 0, 0] },
  ];
  const v3 = (a) => new THREE.Vector3(...a);
  const curves = (shots) => ({
    p: new THREE.CatmullRomCurve3(shots.map((s) => v3(s.p)), false, "centripetal"),
    t: new THREE.CatmullRomCurve3(shots.map((s) => v3(s.t)), false, "centripetal"),
  });
  const deskPath = curves(SHOTS), phonePath = curves(PHONE_SHOTS);

  // ---------- sizing ----------
  let W = 1, H = 1, phone = false;
  const resize = () => {
    W = stage.clientWidth; H = stage.clientHeight; phone = W < 760;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = phone ? 50 : 42;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);

  // pointer parallax (a few degrees)
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  // ---------- helpers ----------
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const BEATS = STATES; // stops on the journey
  const matrix = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), cv = new THREE.Color();
  const cur = new Float32Array(N * 3);

  // text visibility for beat i (0 = hero, 1..5 = highlight cards)
  const textVisibility = (s, i) => {
    if (i === 0) return 1 - smooth(0.12, 0.32, s);
    return smooth(i - 0.12, i - 0.02, s) * (1 - smooth(i + 0.3, i + 0.42, s));
  };

  function draw(progress, time) {
    const s = progress * (BEATS - 1);
    const i = Math.min(BEATS - 2, Math.floor(s));
    const f = s - i;
    const m = smooth(0.32, 0.92, f); // morph from state i to i+1, after a hold

    // atoms
    for (let n = 0; n < N; n++) {
      const md = clamp01(m * 1.35 - delay[n] * 0.35);
      const e = md * md * (3 - 2 * md);
      const lift = Math.sin(Math.PI * e);
      for (let a = 0; a < 3; a++) {
        cur[n * 3 + a] = pos[i][n * 3 + a] + (pos[i + 1][n * 3 + a] - pos[i][n * 3 + a]) * e + arc[n * 3 + a] * lift * 0.6;
      }
      // gentle motion: drift while disordered, small vibration otherwise
      const w0 = i === 0 ? 1 - e : 0;
      const amp = 0.05 + w0 * 0.9;
      cur[n * 3] += Math.sin(time * 0.6 + phase[n]) * amp;
      cur[n * 3 + 1] += Math.cos(time * 0.5 + phase[n] * 1.3) * amp;
      // lithium ions shuttle within their layer in the electrode state
      const wLi = isLithium[n] ? (i === 4 ? 1 - e : i === 3 ? e : 0) : 0;
      if (wLi) cur[n * 3] += Math.sin(time * 0.9 + phase[n]) * 0.22 * wLi;

      const r = scl[i][n] + (scl[i + 1][n] - scl[i][n]) * e;
      pv.set(cur[n * 3], cur[n * 3 + 1], cur[n * 3 + 2]);
      sv.setScalar(r);
      matrix.compose(pv, q, sv);
      cv.setRGB(
        col[i][n * 3] + (col[i + 1][n * 3] - col[i][n * 3]) * e,
        col[i][n * 3 + 1] + (col[i + 1][n * 3 + 1] - col[i][n * 3 + 1]) * e,
        col[i][n * 3 + 2] + (col[i + 1][n * 3 + 2] - col[i][n * 3 + 2]) * e,
      );
      if (n < NC) { catMesh.setMatrixAt(n, matrix); catMesh.setColorAt(n, cv); }
      else { anMesh.setMatrixAt(n - NC, matrix); anMesh.setColorAt(n - NC, cv); }
    }
    catMesh.instanceMatrix.needsUpdate = anMesh.instanceMatrix.needsUpdate = true;
    catMesh.instanceColor.needsUpdate = anMesh.instanceColor.needsUpdate = true;

    // state weights: bonds appear only once atoms have settled
    const weight = (k) => (k === i ? Math.pow(1 - m, 3) : k === i + 1 ? Math.pow(m, 3) : 0);
    for (const set of bondSets) {
      const w = weight(set.s);
      set.lines.visible = w > 0.01;
      if (!set.lines.visible) continue;
      set.lines.material.opacity = set.alpha * w;
      const arr = set.lines.geometry.attributes.position.array;
      for (let b = 0; b < set.pairs.length; b++) {
        const n = set.pairs[b];
        arr[b * 3] = cur[n * 3]; arr[b * 3 + 1] = cur[n * 3 + 1]; arr[b * 3 + 2] = cur[n * 3 + 2];
      }
      set.lines.geometry.attributes.position.needsUpdate = true;
    }

    const w2 = weight(2), w3 = weight(3);
    gate.visible = w2 > 0.01;
    gate.position.y = -1.35 - (1 - w2) * 6;
    electrons.material.opacity = 0.9 * w2;
    if (w2 > 0.01) {
      const arr = eGeo.attributes.position.array;
      eSeed.forEach(([u, z, y], k) => {
        const x = -7 + ((u + time * 0.18) % 1) * 14;
        arr[k * 3] = x; arr[k * 3 + 1] = y; arr[k * 3 + 2] = z;
      });
      eGeo.attributes.position.needsUpdate = true;
    }
    couplers.material.opacity = 0.55 * w3;
    halos.material.opacity = w3 * (0.55 + 0.25 * Math.sin(time * 2.2));

    const w5 = weight(5);
    probes.visible = w5 > 0.01;
    if (probes.visible) {
      for (const mat of probeMats) mat.opacity = w5 * mat.userData.base;
      spotGlow.material.opacity *= 0.82 + 0.18 * Math.sin(time * 3.1);
      layerGlow.material.opacity *= 0.85 + 0.15 * Math.sin(time * 1.7);
      placePulses(time);
    }

    // camera along its path; moves mostly while the atoms rebuild
    const path = phone ? phonePath : deskPath;
    const camT = (i + smooth(0.12, 0.98, f)) / (BEATS - 1);
    path.p.getPoint(camT, camera.position);
    const look = path.t.getPoint(camT);
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    camera.position.x += pointer.sx * 0.9;
    camera.position.y -= pointer.sy * 0.6;
    camera.lookAt(look);
    world.rotation.y = Math.sin(time * 0.08) * 0.05;

    // keep the subject beside the text: right on desktop, upper half on phone
    const shiftA = SHOTS[i].shift, shiftB = SHOTS[i + 1].shift;
    const shift = shiftA + (shiftB - shiftA) * smooth(0.12, 0.98, f);
    if (phone) camera.setViewOffset(W, H, 0, H * 0.12 * (shift > 0 ? 1 : 0), W, H);
    else camera.setViewOffset(W, H, -W * shift, 0, W, H);

    renderer.render(scene, camera);

    // text
    if (heroContent) {
      const v = textVisibility(s, 0);
      heroContent.style.opacity = v.toFixed(3);
      heroContent.style.transform = `translateY(${(-40 * (1 - v)).toFixed(1)}px)`;
      heroContent.style.visibility = v < 0.01 ? "hidden" : "visible";
      if (cue) cue.style.visibility = v < 0.98 ? "hidden" : "";
    }
    let panelMax = 0;
    panels.forEach((el, idx) => {
      const v = textVisibility(s, idx + 1);
      panelMax = Math.max(panelMax, v);
      el.style.opacity = v.toFixed(3);
      el.style.clipPath = `inset(${((1 - v) * 100).toFixed(1)}% 0 0 0)`;
      el.style.transform = `translateY(${(24 * (1 - v)).toFixed(1)}px)`;
      el.style.visibility = v < 0.01 ? "hidden" : "visible";
    });
    if (scrim) scrim.style.opacity = panelMax.toFixed(3);
  }

  // ---------- scroll loop (runs only while the section is on screen) ----------
  let progress = 0, last = 0, visible = false, running = false, fresh = true;
  const startTime = performance.now();
  function frame(now) {
    if (!visible) { running = false; return; }
    const r = wrapper.getBoundingClientRect();
    let target = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    if (debugProgress !== null) target = debugProgress;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (reduced.matches) progress = Math.round(target * (BEATS - 1)) / (BEATS - 1);
    else if (fresh) progress = target;
    else progress += (target - progress) * (1 - Math.exp(-6 * dt));
    fresh = false;
    const time = reduced.matches ? 0 : (now - startTime) / 1000;
    draw(progress, time);
    requestAnimationFrame(frame);
  }
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !running) { running = fresh = true; last = performance.now(); requestAnimationFrame(frame); }
  });
  watcher.observe(wrapper);

  // first frame right away, then switch the page into immersive mode
  draw(debugProgress ?? 0, 0);
  document.documentElement.classList.add("im-on");
  wrapper.classList.add("is-ready");
}
