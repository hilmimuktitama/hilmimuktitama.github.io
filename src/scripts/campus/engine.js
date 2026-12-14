import {
  THEME_PALETTES,
  FONT_STEPS,
  LOGICAL_W,
  VIEW_H,
  BUFFER_H,
  CANVAS_W,
  CANVAS_H,
  RES_SCALE,
  FLOOR_W,
  FLOOR_H,
  BASE_PLANE_X,
  BASE_PLANE_Z,
  FLOOR_VERT,
  FLOOR_FRAG,
  applyCurve,
  wrapLines,
  parseReadMinutes
} from "./config";
import {
  detectInitialTheme,
  detectInitialFontStep,
  saveFontStep,
  saveEssayBookmark,
  loadEssayBookmark
} from "./storage";

export function bootCampusFloor() {
  const THREE = window.THREE;
  const dataEl = document.getElementById("campus-data");
  const canvas = document.getElementById("stage-canvas");
  if (!dataEl || !canvas || !THREE) return;

  let payload;
  try {
    payload = JSON.parse(dataEl.textContent || "{}");
  } catch {
    return;
  }

  const ESSAYS = Array.isArray(payload.essays) ? payload.essays : [];
  const EXPERIMENTS = Array.isArray(payload.experiments) ? payload.experiments : [];
  const LINKS = payload.links || {
    email: "mailto:hilmimukti@gmail.com",
    linkedin: "https://www.linkedin.com/in/hilmimuktitama",
    github: "https://github.com/hilmimuktitama",
    resume: "/resume/",
    contact: "/contact/"
  };
  const SITE_ORIGIN = payload.siteOrigin || "https://hilmimuktitama.github.io";
  const IS_STANDALONE_PREVIEW = Boolean(payload.standalonePreview);
  const RESUME_DOC = {
    id: "resume",
    slug: "resume",
    title: "Hilmi Muktitama",
    date: "INDONESIA",
    tag: "RESUME",
    readTime: "UPDATED 2026",
    isResume: true
  };

  const readerLayer = document.getElementById("essay-reader-layer");
  const mobileLayer = document.getElementById("mobile-campus-layer");
  function isMobileViewport() { return window.innerWidth < 768; }
  const chapterRail = document.getElementById("chapter-rail");
  const sizeGroup = document.getElementById("reader-size-group");

  function openLink(href, external) {
    if (!href) return;
    if (href.startsWith("mailto:")) {
      window.location.href = href;
      return;
    }
    const isAbs = /^https?:\/\//i.test(href);
    const resolved = !isAbs && IS_STANDALONE_PREVIEW
      ? `${SITE_ORIGIN.replace(/\/$/, "")}${href.startsWith("/") ? href : `/${href}`}`
      : href;
    if (external || isAbs || IS_STANDALONE_PREVIEW) {
      window.open(resolved, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = resolved;
    }
  }

  // =========================================================================
  // 1. PROCEDURAL GROWING CAMPUS MAP
  // =========================================================================
  const CAMPUS_NODES = {};
  const CAMPUS_EDGES = [];
  const SLUG_TO_NODE_ID = {};
  const PROJECT_SLUG_TO_NODE_ID = {};

  function buildGrowingCampus() {
    CAMPUS_NODES["home"]        = { id: "home", view: "home", x: 0,    z: 0,    crumb: "",            isMajor: true };
    CAMPUS_NODES["writing"]     = { id: "writing", view: "writing", x: 0, z: -16, crumb: "Writing",     isMajor: true };
    CAMPUS_NODES["experiments"] = { id: "experiments", view: "experiments", x: 17, z: -16, crumb: "Experiments", isMajor: true };
    CAMPUS_NODES["about"]       = { id: "about", view: "about", x: 17, z: 0,    crumb: "About",       isMajor: true };
    CAMPUS_NODES["resume"]      = { id: "resume", view: "resume", x: 34, z: 0,  crumb: "Resume",      isMajor: true, essay: RESUME_DOC };

    CAMPUS_EDGES.push(["home", "writing"], ["home", "experiments"], ["home", "about"], ["about", "resume"]);

    const COLS = 4;
    ESSAYS.forEach((essay, idx) => {
      const col = idx % COLS;
      const row = Math.floor(idx / COLS);
      const nodeId = `essay-${essay.id}`;
      const x = -15 - row * 15;
      const z = -16 - col * 15;

      CAMPUS_NODES[nodeId] = {
        id: nodeId,
        view: "essay",
        essay,
        essayIdx: idx,
        x,
        z,
        crumb: `${String(idx + 1).padStart(2, "0")} / ${ESSAYS.length}`,
        isMajor: false
      };
      if (essay.slug) SLUG_TO_NODE_ID[essay.slug] = nodeId;

      if (idx === 0) {
        CAMPUS_EDGES.push(["writing", nodeId]);
      } else if (col > 0) {
        CAMPUS_EDGES.push([`essay-${ESSAYS[idx - 1].id}`, nodeId]);
      } else {
        CAMPUS_EDGES.push([`essay-${ESSAYS[idx - COLS].id}`, nodeId]);
      }
    });

    EXPERIMENTS.forEach((exp, idx) => {
      const slug = exp.slug || exp.id;
      const nodeId = `project-${slug}`;
      const x = 33 + idx * 15;
      const z = -16;
      CAMPUS_NODES[nodeId] = {
        id: nodeId,
        view: "essay",
        essay: {
          ...exp,
          slug,
          title: exp.title || exp.name,
          date: exp.date || "DEC 2026",
          tag: exp.tag || "PROJECT",
          readTime: exp.readTime || "3 MIN READ",
          isProject: true
        },
        x,
        z,
        crumb: `${String(idx + 1).padStart(2, "0")} / ${EXPERIMENTS.length}`,
        isMajor: false
      };
      PROJECT_SLUG_TO_NODE_ID[slug] = nodeId;
      CAMPUS_EDGES.push(["experiments", nodeId]);
    });
  }

  buildGrowingCampus();

  // Three-Tier Framing & Readability Rigs (Calibrated for dead-straight vertical left margin)
  const STAGE_RIG = {
    pos: new THREE.Vector3(7.25, 10.55, 0.44),
    target: new THREE.Vector3(0.55, 0.0, -1.46),
    fov: 50,
    rollDeg: 2.8,
    stretch: 0.70
  };

  const LIST_RIG = {
    pos: new THREE.Vector3(7.05, 10.55, 0.40),
    target: new THREE.Vector3(0.65, 0.0, -1.46),
    fov: 49,
    rollDeg: 1.8,
    stretch: 0.72
  };

  const READ_RIG = {
    pos: new THREE.Vector3(5.95, 10.80, 0.28),
    target: new THREE.Vector3(0.65, 0.0, -1.55),
    fov: 45,
    rollDeg: 0.9,
    stretch: 0.80
  };

  // Adaptive rig: keeps straight-left desktop framing AND full-width zero-clip portrait 3D on phones
  function getRigForView(view) {
    const base = view === "home"
      ? STAGE_RIG
      : ((view === "essay" || view === "resume") ? READ_RIG : LIST_RIG);
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    if (aspect >= 1.12) return base;

    // Portrait / narrow mobile rig: centers camera over the main content column (z ~ 0.45)
    // and pulls Y up cleanly by aspect so 3D floor fills ~88-92% of phone width with straight left edge
    const t = Math.max(0, Math.min(1, (1.12 - aspect) / 0.62));
    const smoothT = t * t * (3 - 2 * t);
    const portraitY = Math.min(22.5, Math.max(14.5, 9.6 / Math.max(aspect, 0.42)));
    const portraitZ = view === "home" ? 0.60 : 0.45;
    const portraitPos = new THREE.Vector3(view === "home" ? 3.5 : 3.2, portraitY, portraitZ);
    const portraitTarget = new THREE.Vector3(view === "home" ? 0.35 : 0.55, 0.0, portraitZ);

    return {
      pos: base.pos.clone().lerp(portraitPos, smoothT),
      target: base.target.clone().lerp(portraitTarget, smoothT),
      fov: base.fov + (52 - base.fov) * smoothT,
      rollDeg: base.rollDeg * (1 - smoothT),
      stretch: base.stretch
    };
  }

  const reducedMotionQuery =
    window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let prefersReducedMotion = Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  const initialTheme = detectInitialTheme();
  const initialFontStep = detectInitialFontStep();

  const state = {
    theme: initialTheme,
    fontStep: initialFontStep,
    view: "home",
    activeNodeId: "home",
    activeEssay: ESSAYS[0] || null,
    nativeReaderOpen: false,
    nativeReaderEssayId: null,
    topicFilter: "all",
    openExpId: EXPERIMENTS[0] ? EXPERIMENTS[0].id : null,
    scrollByView: { home: 0, writing: 0, essay: 0, experiments: 0, about: 0 },
    worldX: 0,
    worldZ: 0,
    hoveredHitId: null,
    previewNodeId: null,
    hoverMap: {},
    anyHoverSmooth: 0,
    fontsVersion: 0,
    lastHintText: "",
    resumedBannerUntil: 0,
    scrollVelocity3D: 0,
    nativeScrollLastY: 0,
    nativeScrollVel: 0,
    focusReading: false,
    pendingReader: null,
    lastViewKey: "home:home",
    dolly: {
      fromX: 0,
      fromZ: 0,
      toX: 0,
      toZ: 0,
      currX: 0,
      currZ: 0,
      fromPos: STAGE_RIG.pos.clone(),
      toPos: STAGE_RIG.pos.clone(),
      fromTarget: STAGE_RIG.target.clone(),
      toTarget: STAGE_RIG.target.clone(),
      fromFov: STAGE_RIG.fov,
      toFov: STAGE_RIG.fov,
      fromRoll: STAGE_RIG.rollDeg,
      toRoll: STAGE_RIG.rollDeg,
      start: performance.now(),
      dur: 1,
      progress: 1,
      craneLift: 0,
      fovBreath: 0,
      bankDeg: 0,
      curve: "fluid"
    }
  };

  function applyFontStep(step) {
    state.fontStep = Math.max(0, Math.min(FONT_STEPS.length - 1, step));
    document.documentElement.style.setProperty("--reader-font-size", `${FONT_STEPS[state.fontStep]}px`);
    saveFontStep(state.fontStep);
  }
  applyFontStep(state.fontStep);

  // =========================================================================
  // 2. PROCEDURAL TOP-RIGHT HAIRLINE CAMPUS BLUEPRINT
  // =========================================================================
  const mapSvgCoords = {};

  function renderCampusBlueprintSVG() {
    const svg = document.getElementById("floor-map-svg");
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    svg.innerHTML = "";

    const nodes = Object.values(CAMPUS_NODES);
    let minSX = Infinity, maxSX = -Infinity, minSY = Infinity, maxSY = -Infinity;
    nodes.forEach((n) => {
      const sx = -n.z;
      const sy = n.x;
      if (sx < minSX) minSX = sx;
      if (sx > maxSX) maxSX = sx;
      if (sy < minSY) minSY = sy;
      if (sy > maxSY) maxSY = sy;
    });

    const pad = 8;
    const w = 106 - pad * 2;
    const h = 82 - pad * 2;
    const spanX = Math.max(1, maxSX - minSX);
    const spanY = Math.max(1, maxSY - minSY);
    const scale = Math.min(w / spanX, h / spanY);
    const offX = pad + (w - spanX * scale) * 0.5;
    const offY = pad + (h - spanY * scale) * 0.5;

    nodes.forEach((n) => {
      mapSvgCoords[n.id] = {
        x: offX + (-n.z - minSX) * scale,
        y: offY + (n.x - minSY) * scale
      };
    });

    CAMPUS_EDGES.forEach(([a, b]) => {
      const pa = mapSvgCoords[a];
      const pb = mapSvgCoords[b];
      if (!pa || !pb) return;
      const line = document.createElementNS(NS, "line");
      line.setAttribute("class", "floor-map-line");
      line.setAttribute("x1", pa.x.toFixed(1));
      line.setAttribute("y1", pa.y.toFixed(1));
      line.setAttribute("x2", pb.x.toFixed(1));
      line.setAttribute("y2", pb.y.toFixed(1));
      svg.appendChild(line);
    });

    const previewLine = document.createElementNS(NS, "line");
    previewLine.setAttribute("id", "map-preview-line");
    previewLine.setAttribute("class", "floor-map-preview-line");
    svg.appendChild(previewLine);

    nodes.forEach((n) => {
      const p = mapSvgCoords[n.id];
      const nodeLabel = n.essay?.isResume ? "Resume" : (n.essay ? n.essay.title : (n.crumb || "Home"));
      const accessibleLabel = n.essay
        ? (n.essay.isResume ? "Resume" : `Read article: ${n.essay.title}`)
        : (n.id === "home" ? "Home" : `Go to ${n.crumb || n.id}`);
      const g = document.createElementNS(NS, "g");
      g.setAttribute("id", `map-node-${n.id}`);
      g.setAttribute("class", `floor-map-node${n.id === state.activeNodeId ? " is-active" : ""}`);
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", accessibleLabel);
      if (n.id === state.activeNodeId) g.setAttribute("aria-current", "location");

      const titleEl = document.createElementNS(NS, "title");
      titleEl.textContent = nodeLabel;
      g.appendChild(titleEl);

      const ring = document.createElementNS(NS, "circle");
      ring.setAttribute("class", "floor-map-ring");
      ring.setAttribute("cx", p.x.toFixed(1));
      ring.setAttribute("cy", p.y.toFixed(1));
      ring.setAttribute("r", n.isMajor ? "5.8" : "4.6");
      g.appendChild(ring);

      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("class", "floor-map-dot");
      dot.setAttribute("cx", p.x.toFixed(1));
      dot.setAttribute("cy", p.y.toFixed(1));
      dot.setAttribute("r", n.isMajor ? "3.0" : "2.1");
      g.appendChild(dot);

      const hit = document.createElementNS(NS, "circle");
      hit.setAttribute("cx", p.x.toFixed(1));
      hit.setAttribute("cy", p.y.toFixed(1));
      hit.setAttribute("r", "6.5");
      hit.setAttribute("fill", "transparent");
      g.appendChild(hit);

      const go = () => travelToNode(n.id);
      g.addEventListener("click", go);
      g.addEventListener("pointerenter", () => setBlueprintPreview(n.id));
      g.addEventListener("pointerleave", () => setBlueprintPreview(null));
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });

      svg.appendChild(g);
    });
  }

  function setBlueprintPreview(targetNodeId) {
    if (state.previewNodeId === targetNodeId) return;
    if (state.previewNodeId) {
      const prevEl = document.getElementById(`map-node-${state.previewNodeId}`);
      if (prevEl) prevEl.classList.remove("is-preview");
    }
    state.previewNodeId = targetNodeId;

    const line = document.getElementById("map-preview-line");
    if (targetNodeId && targetNodeId !== state.activeNodeId && mapSvgCoords[targetNodeId] && mapSvgCoords[state.activeNodeId]) {
      const nextEl = document.getElementById(`map-node-${targetNodeId}`);
      if (nextEl) nextEl.classList.add("is-preview");
      const fromP = mapSvgCoords[state.activeNodeId];
      const toP = mapSvgCoords[targetNodeId];
      if (line) {
        line.setAttribute("x1", fromP.x.toFixed(1));
        line.setAttribute("y1", fromP.y.toFixed(1));
        line.setAttribute("x2", toP.x.toFixed(1));
        line.setAttribute("y2", toP.y.toFixed(1));
        line.classList.add("is-visible");
      }
    } else if (line) {
      line.classList.remove("is-visible");
    }
  }

  // =========================================================================
  // 3. ZERO-UPLOAD GPU-SCROLLED 2-PLANE POOL + WORLD-LOCKED SURVEY GRID
  // =========================================================================
  const initPal = THEME_PALETTES[initialTheme] || THEME_PALETTES.light;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(initPal.bg);

  const camera = new THREE.PerspectiveCamera(STAGE_RIG.fov, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 160);
  camera.position.copy(STAGE_RIG.pos);
  const currentLookAt = STAGE_RIG.target.clone();
  let currentRollDeg = STAGE_RIG.rollDeg;
  camera.lookAt(currentLookAt);

  let renderer;
  let webglOk = true;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
  } catch {
    webglOk = false;
    document.body.classList.add("no-webgl");
  }
  if (canvas) {
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      webglOk = false;
      document.body.classList.add("no-webgl");
    });
  }

  const maxAniso = (webglOk && renderer) ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;

  // scene.background handles the solid floor color directly (zero full-screen overdraw)

  const GRID_SPAN = 7;
  const GRID_STEP = 4.5;
  const surveyMat = new THREE.LineBasicMaterial({ color: initPal.line, transparent: true, opacity: initialTheme === "dark" ? 0.16 : 0.12 });
  const surveyPositions = new Float32Array(GRID_SPAN * GRID_SPAN * 4 * 3);
  const surveyGeom = new THREE.BufferGeometry();
  surveyGeom.setAttribute("position", new THREE.BufferAttribute(surveyPositions, 3));
  const surveyGrid = new THREE.LineSegments(surveyGeom, surveyMat);
  surveyGrid.frustumCulled = false;
  surveyGrid.renderOrder = 0;
  scene.add(surveyGrid);

  let lastGridSnapX = NaN;
  let lastGridSnapZ = NaN;

  function updateSurveyGrid(cx, cz) {
    const snapX = Math.round(cx / GRID_STEP) * GRID_STEP;
    const snapZ = Math.round(cz / GRID_STEP) * GRID_STEP;
    if (snapX === lastGridSnapX && snapZ === lastGridSnapZ) return;
    lastGridSnapX = snapX;
    lastGridSnapZ = snapZ;

    const half = Math.floor(GRID_SPAN / 2);
    const arm = 0.17;
    const y = 0.005;
    let idx = 0;

    for (let gx = -half; gx <= half; gx++) {
      for (let gz = -half; gz <= half; gz++) {
        const px = snapX + gx * GRID_STEP;
        const pz = snapZ + gz * GRID_STEP;
        surveyPositions[idx++] = px - arm; surveyPositions[idx++] = y; surveyPositions[idx++] = pz;
        surveyPositions[idx++] = px + arm; surveyPositions[idx++] = y; surveyPositions[idx++] = pz;
        surveyPositions[idx++] = px; surveyPositions[idx++] = y; surveyPositions[idx++] = pz - arm;
        surveyPositions[idx++] = px; surveyPositions[idx++] = y; surveyPositions[idx++] = pz + arm;
      }
    }
    surveyGeom.attributes.position.needsUpdate = true;
  }

  function createFloorSlot() {
    const c = document.createElement("canvas");
    c.width = CANVAS_W;
    c.height = CANVAS_H;
    const ctx = c.getContext("2d", { alpha: true });

    const tex = new THREE.CanvasTexture(c);
    tex.generateMipmaps = false;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uOffsetY: { value: 0.5 },
        uFadeEdges: { value: 0.0 },
        uOpacity: { value: 1.0 },
        uHoverUv: { value: new THREE.Vector4(0, 0, -2, -1) },
        uHoverAmt: { value: 0.0 },
        uHoverInk: { value: new THREE.Color(initPal.line) }
      },
      vertexShader: FLOOR_VERT,
      fragmentShader: FLOOR_FRAG,
      transparent: true,
      depthWrite: false
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR_W, FLOOR_H), mat);
    mesh.rotation.order = "YXZ";
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.y = Math.PI / 2;
    mesh.scale.x = STAGE_RIG.stretch;
    mesh.position.set(BASE_PLANE_X, 0.01, BASE_PLANE_Z);
    mesh.visible = false;
    scene.add(mesh);

    return {
      canvas: c,
      ctx,
      tex,
      mat,
      mesh,
      nodeId: "home",
      view: "home",
      essay: ESSAYS[0] || null,
      worldX: 0,
      worldZ: 0,
      scrollY: 0,
      scrollTargetY: 0,
      maxScrollY: 0,
      bufferOriginY: 0,
      targetOpacity: 1.0,
      hitRegions: [],
      itemAnchors: {},
      dirty: true
    };
  }

  const slots = [createFloorSlot(), createFloorSlot()];
  let activeSlotIdx = 0;

  function getActiveSlot() { return slots[activeSlotIdx]; }
  function getStandbySlot() { return slots[1 - activeSlotIdx]; }

  slots[0].mesh.visible = true;
  renderCampusBlueprintSVG();
  updateSurveyGrid(0, 0);

  function syncSlotScrollUniform(slot) {
    const localY = Math.max(0, Math.min(BUFFER_H - VIEW_H, slot.scrollY - slot.bufferOriginY));
    slot.mat.uniforms.uOffsetY.value = 0.5 - (localY / BUFFER_H);
    slot.mat.uniforms.uFadeEdges.value = slot.view === "home" ? 0.0 : 1.0;
  }

  function needsBufferRecenter(slot) {
    if (slot.maxScrollY <= 0) return false;
    const localY = slot.scrollY - slot.bufferOriginY;
    const maxOrigin = Math.max(0, slot.maxScrollY);
    if (localY < 260 && slot.bufferOriginY > 0) return true;
    if (localY > (BUFFER_H - VIEW_H - 260) && slot.bufferOriginY < maxOrigin) return true;
    return false;
  }

  function recenterBufferOrigin(slot) {
    const maxOrigin = Math.max(0, slot.maxScrollY);
    slot.bufferOriginY = Math.max(0, Math.min(maxOrigin, Math.round(slot.scrollY - 900)));
  }

  function getFilteredEssays() {
    if (state.topicFilter === "all") return ESSAYS;
    if (state.topicFilter === "ai") return ESSAYS.filter((e) => e.topics && e.topics.includes("ai"));
    return ESSAYS.filter((e) => e.topics && e.topics.includes("teams"));
  }

  // =========================================================================
  // 4. HYBRID NATIVE-DOM BOOK READER + CHAPTER RAIL + BOOKMARK RESUME
  // =========================================================================
  // Accessible view activation: title, programmatic focus, polite announcement
  // and inert isolation of the stage behind an open reader. Nothing here is
  // allowed to change a pixel; it only moves AT/keyboard state.
  const SITE_TITLE = "Hilmi Muktitama";
  const BASE_DOCUMENT_TITLE = document.title || SITE_TITLE;
  const THEME_NAMES = { light: "Light", paper: "Paper", dark: "Dark" };

  const liveRegion = document.createElement("p");
  liveRegion.className = "campus-live-region";
  liveRegion.setAttribute("role", "status");
  liveRegion.setAttribute("aria-live", "polite");
  liveRegion.setAttribute("aria-atomic", "true");
  document.body.appendChild(liveRegion);

  function announce(message) {
    if (!message) return;
    liveRegion.textContent = message;
  }

  // Genuine background content only. The top chrome (brand/home button and the
  // floor-map dots) is persistent navigation that stays usable with a reader
  // open: `inert` there would block pointer clicks, not just AT noise. Keyboard users reach it by tabbing past the reader.
  function readerBackgroundRegions() {
    return [
      document.getElementById("stage-wrap"),
      document.getElementById("mobile-campus-layer"),
      document.querySelector(".campus-sr-only"),
      document.getElementById("writing-dom"),
      document.querySelector(".ground-nav"),
      document.querySelector(".ground-footer")
    ].filter(Boolean);
  }

  // Only undo what this reader made inert, so another owner's permanent
  // dormant-layer inert state is left untouched.
  const readerInertedRegions = new Map();

  function setReaderIsolation(on) {
    if (on) {
      readerBackgroundRegions().forEach((el) => {
        if (readerInertedRegions.has(el)) return;
        readerInertedRegions.set(el, {
          hadInert: el.hasAttribute("inert"),
          ariaHidden: el.getAttribute("aria-hidden")
        });
        el.setAttribute("inert", "");
        el.setAttribute("aria-hidden", "true");
      });
      return;
    }
    readerInertedRegions.forEach((previous, el) => {
      if (!previous.hadInert) el.removeAttribute("inert");
      if (previous.ariaHidden === null) el.removeAttribute("aria-hidden");
      else el.setAttribute("aria-hidden", previous.ariaHidden);
    });
    readerInertedRegions.clear();
  }

  function documentTitleFor(view, essay) {
    if (essay) return `${essay.isResume ? "Resume" : essay.title} | ${SITE_TITLE}`;
    if (view === "writing") return `Writing | ${SITE_TITLE}`;
    if (view === "experiments") return `Experiments | ${SITE_TITLE}`;
    if (view === "about") return `About | ${SITE_TITLE}`;
    return BASE_DOCUMENT_TITLE;
  }

  function readerAnnouncement(essay) {
    if (essay.isResume) return "Resume opened.";
    if (essay.isProject) return `Project: ${essay.title}.`;
    const index = ESSAYS.findIndex((item) => item.id === essay.id);
    return `Article ${index >= 0 ? index + 1 : 1} of ${ESSAYS.length}: ${essay.title}.`;
  }

  function viewAnnouncement(view) {
    if (view === "writing") return `Writing, ${ESSAYS.length} articles.`;
    if (view === "experiments") return `Experiments, ${EXPERIMENTS.length} projects.`;
    if (view === "about") return "About.";
    return "Home.";
  }

  // CSS text-transform leaks into the AX name in Chromium; give every reader
  // heading the sentence-case name it already has in the markup.
  function sentenceCaseHeadingNames(root) {
    if (!root) return;
    root.querySelectorAll("h1, h2, h3, h4").forEach((heading) => {
      if (heading.hasAttribute("aria-label")) return;
      const name = (heading.textContent || "").replace(/\s+/g, " ").trim();
      if (name) heading.setAttribute("aria-label", name);
    });
  }

  let readerOpener = null;

  function rememberReaderOpener() {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === document.documentElement) {
      readerOpener = null;
      return;
    }
    if (readerLayer && readerLayer.contains(focused)) {
      readerOpener = null;
      return;
    }
    readerOpener = focused;
  }

  function activateReaderAccessibility(essay) {
    if (!readerLayer || !essay) return;
    document.title = documentTitleFor(state.view, essay);
    sentenceCaseHeadingNames(readerLayer);
    setReaderIsolation(true);
    // SF-1: focus lands on the view heading, whose accessible name is the same
    // title, so a polite announcement would read the title twice. Announce only
    // when focus did not actually move (e.g. the heading is missing), and leave
    // announcements to changes that do not move focus (filters, theme, close).
    const heading = readerLayer.querySelector(".essay-title");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
    if (!heading || document.activeElement !== heading) announce(readerAnnouncement(essay));
  }

  function restoreReaderFocus(view) {
    const opener = readerOpener;
    readerOpener = null;
    const focused = document.activeElement;
    if (focused && focused !== document.body && focused !== document.documentElement) {
      const insideReader = Boolean(readerLayer && readerLayer.contains(focused));
      if (!insideReader && !focused.closest("[inert]")) return;
    }
    const candidates = [];
    if (opener && document.contains(opener) && !opener.closest("[inert]")) candidates.push(opener);
    const navFallback = document.querySelector(`[data-nav-node="${view}"]`);
    if (navFallback) candidates.push(navFallback);
    for (const target of candidates) {
      if (typeof target.focus !== "function") continue;
      target.focus({ preventScroll: true });
      // A control that is being torn down (mobile re-render) refuses focus.
      if (document.activeElement === target) return;
    }
  }

  let currentHeadings = [];
  let activeChapterIdx = 0;
  let quoteObserver = null;
  let readerInnerEl = null;

  function setFocusReading(on) {
    if (state.focusReading === on) return;
    state.focusReading = on;
    document.body.classList.toggle("is-focus-reading", on);
  }

  function buildChapterRail(headings) {
    if (!chapterRail) return;
    chapterRail.innerHTML = "";
    currentHeadings = headings;
    activeChapterIdx = 0;

    if (headings.length < 2) {
      chapterRail.classList.remove("is-visible");
      chapterRail.inert = true;
      chapterRail.setAttribute("aria-hidden", "true");
      return;
    }

    headings.forEach((hEl, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `chapter-tick${idx === 0 ? " is-active" : ""}`;
      btn.setAttribute("aria-label", `Go to section: ${hEl.textContent || `Section ${idx + 1}`}`);
      btn.dataset.chapterIdx = String(idx);
      if (idx === 0) btn.setAttribute("aria-current", "true");

      const label = document.createElement("span");
      label.className = "chapter-tick-label";
      const rawTxt = (hEl.textContent || "").trim();
      label.textContent = rawTxt.length > 36 ? `${rawTxt.slice(0, 35)}…` : rawTxt;

      const bar = document.createElement("span");
      bar.className = "chapter-tick-bar";

      btn.appendChild(label);
      btn.appendChild(bar);
      btn.addEventListener("click", () => scrollToChapter(idx));
      chapterRail.appendChild(btn);
    });

    chapterRail.inert = false;
    chapterRail.removeAttribute("aria-hidden");
    chapterRail.classList.add("is-visible");
  }

  function scrollToChapter(idx) {
    if (!readerLayer || !currentHeadings[idx]) return;
    const targetTop = Math.max(0, currentHeadings[idx].offsetTop - 92);
    readerLayer.scrollTo({ top: targetTop, behavior: prefersReducedMotion ? "auto" : "smooth" });
  }

  function updateActiveChapterTick() {
    if (!readerLayer || !chapterRail || currentHeadings.length < 2) return;
    const probeY = readerLayer.scrollTop + Math.min(220, window.innerHeight * 0.30);
    let found = 0;
    for (let i = 0; i < currentHeadings.length; i++) {
      if (currentHeadings[i].offsetTop <= probeY) found = i;
      else break;
    }
    if (found !== activeChapterIdx) {
      activeChapterIdx = found;
      const ticks = chapterRail.querySelectorAll(".chapter-tick");
      ticks.forEach((el, i) => {
        el.classList.toggle("is-active", i === found);
        if (i === found) el.setAttribute("aria-current", "true");
        else el.removeAttribute("aria-current");
      });
    }
  }

  // Pointer-drag scrubbing on the right-edge chapter rail
  if (chapterRail) {
    let scrubbing = false;
    const scrubFromEvent = (clientY) => {
      if (!readerLayer || currentHeadings.length < 2) return;
      const rect = chapterRail.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
      const idx = Math.round(ratio * (currentHeadings.length - 1));
      if (idx !== activeChapterIdx && currentHeadings[idx]) {
        const targetTop = Math.max(0, currentHeadings[idx].offsetTop - 92);
        readerLayer.scrollTo({ top: targetTop, behavior: "auto" });
      }
    };
    chapterRail.addEventListener("pointerdown", (e) => {
      scrubbing = true;
      chapterRail.setPointerCapture(e.pointerId);
      scrubFromEvent(e.clientY);
    });
    chapterRail.addEventListener("pointermove", (e) => {
      if (scrubbing) scrubFromEvent(e.clientY);
    });
    chapterRail.addEventListener("pointerup", () => { scrubbing = false; });
    chapterRail.addEventListener("pointercancel", () => { scrubbing = false; });
  }

  function updateNativeReaderProgress() {
    if (!readerLayer || !state.nativeReaderOpen || !state.activeEssay) return;
    const maxScroll = Math.max(0, readerLayer.scrollHeight - readerLayer.clientHeight);
    const ratio = maxScroll > 20 ? Math.max(0, Math.min(1, readerLayer.scrollTop / maxScroll)) : 0;
    const totalMins = parseReadMinutes(state.activeEssay.readTime);

    const progBar = document.getElementById("read-progress-bar");
    if (progBar) {
      progBar.style.opacity = maxScroll > 20 ? "0.75" : "0";
      progBar.style.width = `${Math.round(ratio * 100)}%`;
    }

    const hint = document.getElementById("ctx-scroll-hint");
    let text = "";
    if (maxScroll > 20 && !state.activeEssay.isResume) {
      if (ratio >= 0.97) {
        text = "DONE";
      } else {
        const minsLeft = Math.max(1, Math.ceil(totalMins * (1 - ratio)));
        const prefix = performance.now() < state.resumedBannerUntil ? "RESUMED · " : "";
        text = `${prefix}${minsLeft} MIN LEFT`;
      }
    }
    if (hint && text !== state.lastHintText) {
      state.lastHintText = text;
      hint.textContent = text;
    }

    if (!state.activeEssay.isResume) saveEssayBookmark(state.activeEssay, ratio);
    updateActiveChapterTick();
  }

  function renderNativeResumeDOM(essay) {
    if (!readerLayer || !essay) return;
    readerLayer.innerHTML = "";
    readerLayer.setAttribute("aria-label", "Resume");
    if (quoteObserver) {
      quoteObserver.disconnect();
      quoteObserver = null;
    }

    const inner = document.createElement("div");
    inner.className = "essay-reader-inner resume-reader-inner";

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "plain-btn font-mono-quiet essay-back-link";
    backBtn.textContent = "← About";
    backBtn.addEventListener("click", () => travelToNode("about"));
    backBtn.addEventListener("pointerenter", () => setBlueprintPreview("about"));
    backBtn.addEventListener("pointerleave", () => setBlueprintPreview(null));
    inner.appendChild(backBtn);

    const titleEl = document.createElement("h1");
    titleEl.className = "essay-title";
    titleEl.textContent = essay.title;
    inner.appendChild(titleEl);

    const template = document.getElementById("reader-resume");
    const role = (template?.dataset.role || "").trim().toUpperCase();

    const metaEl = document.createElement("p");
    metaEl.className = "essay-meta font-mono-quiet";
    metaEl.textContent = ["RESUME", role, "INDONESIA"].filter(Boolean).join("   ·   ");
    inner.appendChild(metaEl);

    const hr = document.createElement("hr");
    hr.className = "essay-rule";
    inner.appendChild(hr);

    const bodyEl = document.createElement("div");
    bodyEl.className = "resume-reader-body";
    if (template) {
      bodyEl.appendChild(template.content.cloneNode(true));
    }
    bodyEl.querySelector("[data-print-resume]")?.addEventListener("click", () => window.print());
    inner.appendChild(bodyEl);

    readerLayer.appendChild(inner);
    readerInnerEl = inner;

    const headings = Array.from(bodyEl.querySelectorAll("h2:not(#footnote-label)"));
    buildChapterRail(headings);

    state.nativeReaderEssayId = essay.id;
  }

  function renderNativeEssayDOM(essay) {
    if (!readerLayer || !essay) return;
    if (essay.isResume) {
      renderNativeResumeDOM(essay);
      return;
    }
    readerLayer.innerHTML = "";
    readerLayer.setAttribute("aria-label", essay.isProject ? `Project: ${essay.title}` : `Article: ${essay.title}`);
    if (quoteObserver) {
      quoteObserver.disconnect();
      quoteObserver = null;
    }

    const inner = document.createElement("div");
    inner.className = "essay-reader-inner";

    const parentWing = essay.isProject ? "experiments" : "writing";
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "plain-btn font-mono-quiet essay-back-link";
    backBtn.textContent = essay.isProject ? "← Experiments" : "← Writing";
    backBtn.addEventListener("click", () => travelToNode(parentWing));
    backBtn.addEventListener("pointerenter", () => setBlueprintPreview(parentWing));
    backBtn.addEventListener("pointerleave", () => setBlueprintPreview(null));
    inner.appendChild(backBtn);

    const titleEl = document.createElement("h1");
    titleEl.className = "essay-title";
    titleEl.textContent = essay.title;
    inner.appendChild(titleEl);

    const metaEl = document.createElement("p");
    metaEl.className = "essay-meta font-mono-quiet";
    metaEl.textContent = `${essay.date}   ·   ${essay.tag}   ·   ${essay.readTime}`;
    inner.appendChild(metaEl);

    const hr = document.createElement("hr");
    hr.className = "essay-rule";
    inner.appendChild(hr);

    const bodyEl = document.createElement("div");
    bodyEl.className = "essay-body";

    const template = document.getElementById(`reader-${essay.slug}`);
    bodyEl.appendChild(template.content.cloneNode(true));
    bodyEl.querySelector("p:first-child")?.classList.add("essay-lead");
    const headings = Array.from(bodyEl.querySelectorAll("h2:not(#footnote-label)"));
    const quotes = Array.from(bodyEl.querySelectorAll("blockquote"));
    for (const link of bodyEl.querySelectorAll('a[href^="#"]')) {
      link.addEventListener("click", (event) => {
        const target = bodyEl.querySelector("#" + CSS.escape(link.hash.slice(1)));
        if (target) {
          event.preventDefault();
          target.scrollIntoView({ block: "start" });
        }
      });
    }
    inner.appendChild(bodyEl);

    // Footer with Next/Newer article jumps (or source/live links for projects)
    const footer = document.createElement("footer");
    footer.className = "essay-footer";

    if (essay.isProject) {
      const jumpGroup = document.createElement("div");
      jumpGroup.className = "essay-jump-group";
      if (essay.repoUrl) {
        const srcBtn = document.createElement("button");
        srcBtn.type = "button";
        srcBtn.className = "essay-jump-btn";
        srcBtn.innerHTML = `<span class="essay-jump-kicker">Source ↗</span><span class="essay-jump-title">GitHub Repository</span>`;
        srcBtn.addEventListener("click", () => openLink(essay.repoUrl, true));
        jumpGroup.appendChild(srcBtn);
      }
      if (essay.liveUrl) {
        const liveBtn = document.createElement("button");
        liveBtn.type = "button";
        liveBtn.className = "essay-jump-btn";
        liveBtn.innerHTML = `<span class="essay-jump-kicker">Live ↗</span><span class="essay-jump-title">Open Deployment</span>`;
        liveBtn.addEventListener("click", () => openLink(essay.liveUrl, true));
        jumpGroup.appendChild(liveBtn);
      }
      const backExpBtn = document.createElement("button");
      backExpBtn.type = "button";
      backExpBtn.className = "essay-jump-btn";
      backExpBtn.innerHTML = `<span class="essay-jump-kicker">← Back</span><span class="essay-jump-title">All Experiments</span>`;
      backExpBtn.addEventListener("click", () => travelToNode("experiments"));
      jumpGroup.appendChild(backExpBtn);
      footer.appendChild(jumpGroup);
    }

    const currIdx = essay.isProject ? -1 : ESSAYS.findIndex((item) => item.id === essay.id);
    const prevEssay = currIdx > 0 ? ESSAYS[currIdx - 1] : null;
    const nextEssay = currIdx >= 0 && currIdx < ESSAYS.length - 1 ? ESSAYS[currIdx + 1] : null;

    if (!essay.isProject && (nextEssay || prevEssay)) {
      const jumpGroup = document.createElement("div");
      jumpGroup.className = "essay-jump-group";

      if (nextEssay) {
        const nextId = `essay-${nextEssay.id}`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "essay-jump-btn";
        btn.innerHTML = `<span class="essay-jump-kicker">Next →</span><span class="essay-jump-title"></span>`;
        btn.querySelector(".essay-jump-title").textContent = nextEssay.title;
        btn.addEventListener("click", () => travelToNode(nextId));
        btn.addEventListener("pointerenter", () => setBlueprintPreview(nextId));
        btn.addEventListener("pointerleave", () => setBlueprintPreview(null));
        jumpGroup.appendChild(btn);
      }

      if (prevEssay) {
        const prevId = `essay-${prevEssay.id}`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "essay-jump-btn";
        btn.innerHTML = `<span class="essay-jump-kicker">← Newer</span><span class="essay-jump-title"></span>`;
        btn.querySelector(".essay-jump-title").textContent = prevEssay.title;
        btn.addEventListener("click", () => travelToNode(prevId));
        btn.addEventListener("pointerenter", () => setBlueprintPreview(prevId));
        btn.addEventListener("pointerleave", () => setBlueprintPreview(null));
        jumpGroup.appendChild(btn);
      }

      footer.appendChild(jumpGroup);
    }

    inner.appendChild(footer);
    readerLayer.appendChild(inner);
    readerInnerEl = inner;

    buildChapterRail(headings);

    // Pull-quote breath observer
    if ("IntersectionObserver" in window && quotes.length > 0 && !prefersReducedMotion) {
      quoteObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            en.target.classList.toggle("in-breath", en.isIntersecting);
          });
        },
        { root: readerLayer, rootMargin: "-22% 0px -22% 0px", threshold: 0.25 }
      );
      quotes.forEach((q) => quoteObserver.observe(q));
    }

    state.nativeReaderEssayId = essay.id;
  }

  function prepareNativeReaderHidden(essay, enterDir) {
    if (!readerLayer || !essay) return;
    // Only called while readerLayer is 100% invisible (opacity: 0)
    readerLayer.classList.add("no-transition");
    readerLayer.classList.remove("is-active", "exit-left", "exit-right", "enter-from-left", "enter-from-right");
    if (enterDir === "next") readerLayer.classList.add("enter-from-right");
    else if (enterDir === "prev") readerLayer.classList.add("enter-from-left");

    if (state.nativeReaderEssayId !== essay.id) {
      renderNativeEssayDOM(essay);
    }

    const savedRatio = essay.isResume ? 0 : loadEssayBookmark(essay);
    const maxScroll = Math.max(0, readerLayer.scrollHeight - readerLayer.clientHeight);
    if (!essay.isResume && savedRatio > 0 && maxScroll > 200) {
      readerLayer.scrollTop = Math.round(savedRatio * maxScroll);
      state.resumedBannerUntil = performance.now() + 2800;
    } else {
      readerLayer.scrollTop = 0;
      state.resumedBannerUntil = 0;
    }
    state.nativeScrollLastY = readerLayer.scrollTop;
    state.nativeScrollVel = 0;
    if (readerInnerEl) readerInnerEl.style.transform = "";
    // Commit starting transform while invisible so entrance transitions from exact offset
    void readerLayer.offsetWidth;
  }

  function revealNativeReader(essay, enterDir, instantReveal) {
    if (!readerLayer || !essay) return;
    if (state.nativeReaderEssayId !== essay.id || instantReveal) {
      prepareNativeReaderHidden(essay, instantReveal ? null : enterDir);
    }
    state.nativeReaderOpen = true;
    if (sizeGroup && !essay.isResume) sizeGroup.classList.remove("is-hidden");
    updateNativeReaderProgress();

    if (instantReveal) {
      readerLayer.classList.add("is-active");
      readerLayer.classList.remove("no-transition", "enter-from-left", "enter-from-right");
      activateReaderAccessibility(essay);
      return;
    }

    readerLayer.classList.remove("no-transition");
    void readerLayer.offsetWidth;
    readerLayer.classList.add("is-active");
    activateReaderAccessibility(essay);
  }

  function deactivateNativeReader(exitDir, options = {}) {
    state.pendingReader = null;
    if (!state.nativeReaderOpen) return;
    state.nativeReaderOpen = false;
    setFocusReading(false);
    setReaderIsolation(false);
    if (readerLayer) {
      readerLayer.classList.remove("no-transition", "enter-from-left", "enter-from-right", "exit-left", "exit-right");
      if (exitDir === "next") readerLayer.classList.add("exit-left");
      else if (exitDir === "prev") readerLayer.classList.add("exit-right");
      readerLayer.classList.remove("is-active");
    }
    if (chapterRail) {
      chapterRail.classList.remove("is-visible");
      chapterRail.inert = true;
      chapterRail.setAttribute("aria-hidden", "true");
    }
    if (sizeGroup) sizeGroup.classList.add("is-hidden");
    if (readerInnerEl) readerInnerEl.style.transform = "";

    const activeSlot = getActiveSlot();
    if (activeSlot && activeSlot.view === "essay") {
      activeSlot.targetOpacity = 0.0;
      activeSlot.mat.uniforms.uOpacity.value = 0.0;
      activeSlot.mesh.visible = false;
    }

    if (options.restoreFocus) restoreReaderFocus(options.focusView || "writing");
  }

  if (readerLayer) {
    let lastDirScrollTop = 0;
    readerLayer.addEventListener("scroll", () => {
      if (!state.nativeReaderOpen) return;
      const top = readerLayer.scrollTop;
      const delta = top - lastDirScrollTop;
      lastDirScrollTop = top;

      if (top > 130 && delta > 3) {
        setFocusReading(true);
      } else if (top < 90 || delta < -14) {
        setFocusReading(false);
      }
      updateNativeReaderProgress();
    }, { passive: true });
  }

  window.addEventListener("pointermove", (e) => {
    if (!state.nativeReaderOpen || !state.focusReading) return;
    if (e.clientY < 85 || e.clientY > window.innerHeight - 85 || e.clientX > window.innerWidth - 110) {
      setFocusReading(false);
    }
  }, { passive: true });

  // =========================================================================
  // 5. PRE-COMPUTED 3D ESSAY PREVIEW LAYOUT (Shown During Camera Flight!)
  // =========================================================================
  const essayLayoutCache = new Map();

  function getOrBuildEssayFlightPreview(fctx, essay, readMeasure) {
    const cacheKey = `${essay.id}:${state.fontsVersion}`;
    if (essayLayoutCache.has(cacheKey)) return essayLayoutCache.get(cacheKey);

    const items = [];
    let y = 210;

    items.push({
      kind: "line",
      y,
      h: 40,
      props: { text: essay.isResume ? "← ABOUT" : "← WRITING", size: 28, weight: 600, font: "JetBrains Mono", alphaBase: 0.68, maxWidthOverride: readMeasure }
    });
    y += 72;

    fctx.font = "900 84px 'Hanken Grotesk', sans-serif";
    cachedWrapLines(fctx, essay.title.toUpperCase(), readMeasure).forEach((ln) => {
      items.push({ kind: "line", y, h: 94, props: { text: ln, size: 84, weight: 900, alphaBase: 0.96, maxWidthOverride: readMeasure } });
      y += 92;
    });
    y += 22;

    items.push({
      kind: "line",
      y,
      h: 34,
      props: { text: `${essay.date}   ·   ${essay.tag}   ·   ${essay.readTime}`, size: 25, weight: 500, font: "JetBrains Mono", alphaBase: 0.54, maxWidthOverride: readMeasure }
    });
    y += 52;
    items.push({ kind: "rule", y, h: 4, w: readMeasure, thickness: 2, alpha: 0.20 });
    y += 58;

    // Architectural title plate only during flight — avoids double-vision against the flat native DOM reader
    if (essay.excerpt) {
      fctx.font = "italic 400 44px 'Newsreader', serif";
      cachedWrapLines(fctx, essay.excerpt, readMeasure * 0.92).slice(0, 2).forEach((ln) => {
        items.push({ kind: "line", y, h: 64, props: { text: ln, size: 44, weight: 400, font: "Newsreader", italic: true, alphaBase: 0.56, maxWidthOverride: readMeasure } });
        y += 64;
      });
    }

    const layout = { items, maxScrollY: 0 };
    essayLayoutCache.set(cacheKey, layout);
    return layout;
  }

  // =========================================================================
  // 6. 3D FLOOR RENDERER (Home, Writing, Experiments, About, + Essay Flight)
  // =========================================================================
  const wrapLinesCache = new Map();
  let wrapCacheFontsVersion = -1;
  function cachedWrapLines(ctx, text, maxW) {
    if (wrapCacheFontsVersion !== state.fontsVersion) {
      wrapLinesCache.clear();
      wrapCacheFontsVersion = state.fontsVersion;
    }
    const key = `${ctx.font}|${Math.round(maxW)}|${text}`;
    let res = wrapLinesCache.get(key);
    if (!res) {
      res = wrapLines(ctx, text, maxW);
      if (wrapLinesCache.size > 400) wrapLinesCache.clear();
      wrapLinesCache.set(key, res);
    }
    return res;
  }

  // Pre-warmed VRAM texture cache for instant 0ms takeoff between major wings
  const roomCache = new Map();
  function getRoomCacheKey(view, bufferOriginY) {
    if (view !== "home" && view !== "writing" && view !== "experiments" && view !== "about") return null;
    if (bufferOriginY !== 0) return null;
    const filterKey = view === "writing" ? state.topicFilter : "";
    return `${state.theme}|${state.fontsVersion}|${view}|${filterKey}`;
  }
  function cacheRoomSnapshot(slot) {
    const key = getRoomCacheKey(slot.view, slot.bufferOriginY);
    if (!key || roomCache.has(key)) return;
    const snapCanvas = document.createElement("canvas");
    snapCanvas.width = CANVAS_W;
    snapCanvas.height = CANVAS_H;
    snapCanvas.getContext("2d", { alpha: true }).drawImage(slot.canvas, 0, 0);
    const snapTex = new THREE.CanvasTexture(snapCanvas);
    snapTex.generateMipmaps = false;
    snapTex.anisotropy = maxAniso;
    snapTex.minFilter = THREE.LinearFilter;
    snapTex.magFilter = THREE.LinearFilter;
    snapTex.needsUpdate = true;
    roomCache.set(key, {
      tex: snapTex,
      hitRegions: slot.hitRegions.slice(),
      itemAnchors: Object.assign({}, slot.itemAnchors),
      maxScrollY: slot.maxScrollY
    });
  }
  function applyCachedRoom(slot) {
    const key = getRoomCacheKey(slot.view, slot.bufferOriginY);
    if (!key) return false;
    const cached = roomCache.get(key);
    if (!cached) return false;
    slot.mat.uniforms.uMap.value = cached.tex;
    slot.hitRegions = cached.hitRegions;
    slot.itemAnchors = Object.assign({}, cached.itemAnchors);
    slot.maxScrollY = cached.maxScrollY;
    slot.dirty = false;
    syncSlotScrollUniform(slot);
    return true;
  }
  function scheduleRoomPrewarm() {
    if (isMobileViewport() || !webglOk) return;
    const wings = ["writing", "experiments", "about"];
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 140));
    let idx = 0;
    const warmNext = () => {
      if (idx >= wings.length || isMobileViewport()) return;
      const w = wings[idx++];
      const key = getRoomCacheKey(w, 0);
      if (key && !roomCache.has(key)) {
        const scratch = {
          canvas: document.createElement("canvas"),
          ctx: null,
          tex: null,
          mat: { uniforms: { uMap: { value: null }, uOffsetY: { value: 0.5 }, uFadeEdges: { value: 0 } } },
          view: w,
          essay: state.activeEssay,
          scrollY: 0,
          bufferOriginY: 0,
          maxScrollY: 0,
          hitRegions: [],
          dirty: true
        };
        scratch.canvas.width = CANVAS_W;
        scratch.canvas.height = CANVAS_H;
        scratch.ctx = scratch.canvas.getContext("2d", { alpha: true });
        scratch.tex = new THREE.CanvasTexture(scratch.canvas);
        scratch.tex.generateMipmaps = false;
        scratch.tex.anisotropy = maxAniso;
        scratch.tex.minFilter = THREE.LinearFilter;
        scratch.tex.magFilter = THREE.LinearFilter;
        renderSlot(scratch, true);
      }
      if (idx < wings.length) idle(warmNext);
    };
    idle(warmNext);
  }

  function renderSlot(slot, isInteractive) {
    if (isMobileViewport() && slot.view !== "essay") {
      slot.dirty = false;
      return;
    }
    if (slot.view === "resume") {
      slot.dirty = false;
      return;
    }
    const fctx = slot.ctx;
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    fctx.setTransform(RES_SCALE, 0, 0, RES_SCALE, 0, 0);

    slot.hitRegions = [];

    const pal = THEME_PALETTES[state.theme] || THEME_PALETTES.light;
    const inkRgb = pal.inkRgb;
    const softRgb = pal.softRgb;
    const padX = 128;
    const fullW = LOGICAL_W - padX * 2;
    const mainColW = Math.round(fullW * 0.66);
    const essayColW = Math.round(fullW * 0.78);
    const marginColX = padX + mainColW + 92;

    const view = slot.view;
    const ruleThickness = view === "home" ? 4 : (view === "essay" ? 2 : 3);
    const ruleAlpha = view === "home" ? 0.22 : (view === "essay" ? 0.14 : 0.17);
    const originY = (view === "home" || view === "essay") ? 0 : slot.bufferOriginY;

    function drawRightMarginalia(text, yPos, size = 24, alpha = 0.34, weight = 400) {
      if (yPos + size * 1.4 < -40 || yPos > BUFFER_H + 40) return;
      fctx.save();
      fctx.font = `${weight} ${size}px 'JetBrains Mono', monospace`;
      fctx.textAlign = "left";
      fctx.textBaseline = "top";
      fctx.fillStyle = `rgba(${inkRgb}, ${alpha})`;
      fctx.fillText(text, marginColX, yPos);
      fctx.restore();
    }

    function drawShadowLine({
      text, x = padX, y, size, weight = 900, font = "Hanken Grotesk", italic = false,
      hitId = null, previewNode = null, action = null, alphaBase = 0.94, ruleBelow = false,
      ruleFullSpan = false, gutterBar = false, maxWidthOverride = null
    }) {
      if (y + size * 1.4 < -40 || y > BUFFER_H + 40) return;

      const hovAmt = isInteractive && hitId ? (state.hoverMap[hitId] || 0) : 0;
      const otherHov = isInteractive && hitId ? Math.max(0, state.anyHoverSmooth - hovAmt) : 0;

      const drawX = x + hovAmt * 26;
      const effectiveMaxW = maxWidthOverride || mainColW;

      fctx.save();
      fctx.font = `${italic ? "italic " : ""}${weight} ${size}px '${font}', sans-serif`;
      fctx.textAlign = "left";
      fctx.textBaseline = "top";

      const measured = fctx.measureText(text).width;
      const scaleX = Math.min(1.0, effectiveMaxW / Math.max(measured, 1));
      const dynamicAlpha = alphaBase * (1 - otherHov * 0.54 + hovAmt * 0.08);

      if (gutterBar && hovAmt > 0.01) {
        fctx.fillStyle = `rgba(${inkRgb}, ${hovAmt * 0.92})`;
        const barH = size * 0.78 * hovAmt;
        const barY = y + (size * 0.9 - barH) * 0.5;
        fctx.fillRect(x - 36, barY, 10, barH);
      }

      fctx.translate(drawX, y);
      fctx.scale(scaleX, 1.0);

      if (size >= 70) {
        fctx.globalAlpha = Math.max(0, Math.min(1, dynamicAlpha * 0.14));
        fctx.fillStyle = `rgb(${softRgb})`;
        fctx.fillText(text, 3, 2);
      }

      fctx.globalAlpha = Math.max(0, Math.min(1, dynamicAlpha));
      fctx.fillStyle = `rgb(${inkRgb})`;
      fctx.fillText(text, 0, 0);

      if (hovAmt > 0.01) {
        const lineW = Math.min(measured, effectiveMaxW / scaleX) * hovAmt;
        fctx.fillRect(0, size * 1.05, lineW, Math.max(4, size * 0.045));
      }
      fctx.restore();

      if (ruleBelow) {
        fctx.fillStyle = `rgba(${inkRgb}, ${ruleAlpha + hovAmt * 0.24})`;
        fctx.fillRect(padX, y + size * 1.24, ruleFullSpan ? fullW : mainColW, ruleThickness);
      }

      if (isInteractive && hitId && action) {
        slot.hitRegions.push({
          id: hitId,
          previewNode,
          xMin: x - 44,
          xMax: x + Math.min(measured * scaleX, effectiveMaxW) + 56,
          yMin: y - 14,
          yMax: y + size * 1.22,
          action
        });
      }
    }

    function drawIndexRow({
      num, label, trailing, yPos, size = 104, hitId, previewNode = null, action,
      rowWidth = mainColW, alphaBase = 0.94
    }) {
      if (yPos + size * 1.4 < -40 || yPos > BUFFER_H + 40) return;
      const hovAmt = isInteractive && hitId ? (state.hoverMap[hitId] || 0) : 0;
      const otherHov = isInteractive && hitId ? Math.max(0, state.anyHoverSmooth - hovAmt) : 0;
      const dynamicAlpha = alphaBase * (1 - otherHov * 0.54 + hovAmt * 0.08);
      const slideX = hovAmt * 26;

      if (hovAmt > 0.01) {
        fctx.fillStyle = `rgba(${inkRgb}, ${hovAmt * 0.92})`;
        const barH = size * 0.72 * hovAmt;
        const barY = yPos + (size * 0.86 - barH) * 0.5;
        fctx.fillRect(padX - 36, barY, 9, barH);
      }

      fctx.save();
      fctx.textBaseline = "top";

      fctx.font = `600 ${Math.round(size * 0.32)}px 'JetBrains Mono', monospace`;
      fctx.textAlign = "left";
      fctx.fillStyle = `rgba(${inkRgb}, ${Math.min(1, dynamicAlpha * 0.55 + hovAmt * 0.35)})`;
      fctx.fillText(num, padX + slideX, yPos + Math.round(size * 0.34));

      fctx.font = `900 ${size}px 'Hanken Grotesk', sans-serif`;
      fctx.fillStyle = `rgba(${inkRgb}, ${Math.min(1, dynamicAlpha * 0.14)})`;
      fctx.fillText(label, padX + 112 + slideX + 3, yPos + 2);
      fctx.fillStyle = `rgba(${inkRgb}, ${Math.min(1, dynamicAlpha)})`;
      fctx.fillText(label, padX + 112 + slideX, yPos);

      if (trailing) {
        fctx.font = `500 ${Math.round(size * 0.34)}px 'JetBrains Mono', monospace`;
        fctx.textAlign = "right";
        fctx.fillStyle = `rgba(${inkRgb}, ${Math.min(1, dynamicAlpha * 0.62 + hovAmt * 0.34)})`;
        fctx.fillText(trailing, padX + rowWidth + hovAmt * 14, yPos + Math.round(size * 0.32));
      }
      fctx.restore();

      fctx.fillStyle = `rgba(${inkRgb}, ${ruleAlpha + hovAmt * 0.24})`;
      fctx.fillRect(padX, yPos + Math.round(size * 1.24), rowWidth, ruleThickness);

      if (isInteractive && hitId && action) {
        slot.hitRegions.push({
          id: hitId,
          previewNode,
          xMin: padX - 44,
          xMax: padX + rowWidth + 44,
          yMin: yPos - 14,
          yMax: yPos + Math.round(size * 1.24),
          action
        });
      }
    }

    let y = (view === "home" ? 210 : 206) - originY;

    if (view === "home") {
      const posterW = Math.round(fullW * 0.80);

      drawShadowLine({ text: "GOOD WORK", y, size: 214, weight: 900, alphaBase: 0.96, maxWidthOverride: posterW });
      y += 200;
      drawShadowLine({ text: "HAPPENS", y, size: 214, weight: 900, alphaBase: 0.96, maxWidthOverride: posterW });
      y += 200;
      drawShadowLine({ text: "BETWEEN.", y, size: 214, weight: 900, alphaBase: 0.96, maxWidthOverride: posterW });
      y += 320;

      fctx.fillStyle = `rgba(${inkRgb}, 0.20)`;
      fctx.fillRect(padX, y, posterW, 3);
      y += 54;

      drawIndexRow({
        num: "01",
        label: "WRITING",
        trailing: `${String(ESSAYS.length).padStart(2, "0")}   →`,
        yPos: y,
        size: 108,
        hitId: "nav-writing",
        previewNode: "writing",
        action: () => travelToNode("writing"),
        rowWidth: posterW
      });
      y += 186;

      drawIndexRow({
        num: "02",
        label: "EXPERIMENTS",
        trailing: `${String(EXPERIMENTS.length).padStart(2, "0")}   ↘`,
        yPos: y,
        size: 108,
        hitId: "nav-experiments",
        previewNode: "experiments",
        action: () => travelToNode("experiments"),
        rowWidth: posterW
      });
      y += 186;

      drawIndexRow({
        num: "03",
        label: "ABOUT",
        trailing: "↓",
        yPos: y,
        size: 108,
        hitId: "nav-about",
        previewNode: "about",
        action: () => travelToNode("about"),
        rowWidth: posterW
      });

      slot.maxScrollY = 0;
    } else if (view === "writing") {
      drawRightMarginalia(`${ESSAYS.length} NOTES`, 214 - originY, 24, 0.34, 400);

      drawShadowLine({
        text: "← HOME",
        y, size: 28, weight: 600, font: "JetBrains Mono",
        hitId: "back-home",
        previewNode: "home",
        action: () => travelToNode("home"),
        alphaBase: 0.68
      });
      y += 72;

      drawShadowLine({ text: "WRITING", y, size: 152, weight: 900, alphaBase: 0.96, maxWidthOverride: mainColW });
      y += 176;

      const aiCount = ESSAYS.filter((e) => e.topics && e.topics.includes("ai")).length;
      const teamsCount = ESSAYS.filter((e) => e.topics && e.topics.includes("teams")).length;
      const filters = [
        { key: "all", label: `ALL (${ESSAYS.length})` },
        { key: "ai", label: `AI & BUILDING (${aiCount})` },
        { key: "teams", label: `PEOPLE & PROGRAMS (${teamsCount})` }
      ];
      let fx = padX;
      filters.forEach((f) => {
        const active = state.topicFilter === f.key;
        drawShadowLine({
          text: active ? `[ ${f.label} ]` : f.label,
          x: fx, y, size: 26, weight: active ? 700 : 500, font: "JetBrains Mono",
          hitId: `filter-${f.key}`,
          action: () => {
            applyWritingFilter(f.key);
            announceWritingFilter(f.key);
          },
          alphaBase: active ? 1.0 : 0.54,
          maxWidthOverride: mainColW
        });
        fctx.font = "700 26px 'JetBrains Mono', monospace";
        fx += fctx.measureText(`[ ${f.label} ]`).width + 36;
      });
      y += 68;

      if (y >= -40 && y <= BUFFER_H + 40) {
        fctx.fillStyle = `rgba(${inkRgb}, 0.22)`;
        fctx.fillRect(padX, y, mainColW, 2);
      }
      y += 46;

      const list = getFilteredEssays();
      // A11Y-09: absolute row positions (unscrolled buffer units) so DOM focus
      // can scroll to a row that the current buffer has not drawn yet.
      slot.itemAnchors = {};
      list.forEach((essay, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        const nodeId = `essay-${essay.id}`;
        const hovAmt = isInteractive ? (state.hoverMap[nodeId] || 0) : 0;
        slot.itemAnchors[nodeId] = y + originY;

        drawRightMarginalia(essay.readTime, y + 46, 22, 0.24 + hovAmt * 0.48, hovAmt > 0.2 ? 600 : 400);

        drawShadowLine({
          text: `${num}   ${essay.date}   ·   ${essay.tag}`,
          y, size: 26, weight: 500, font: "JetBrains Mono",
          alphaBase: 0.52 + hovAmt * 0.42
        });
        y += 40;

        fctx.font = "900 56px 'Hanken Grotesk', sans-serif";
        const titleLines = cachedWrapLines(fctx, essay.title.toUpperCase(), mainColW).slice(0, 2);
        const titleStartY = y;
        titleLines.forEach((ln, lIdx) => {
          drawShadowLine({
            text: ln,
            y, size: 56, weight: 900,
            hitId: nodeId,
            previewNode: nodeId,
            action: () => travelToNode(nodeId),
            alphaBase: 0.96,
            gutterBar: lIdx === 0,
            maxWidthOverride: mainColW
          });
          y += 64;
        });
        if (isInteractive && titleLines.length > 1 && titleStartY <= BUFFER_H + 40 && y >= -40) {
          slot.hitRegions.push({
            id: nodeId,
            previewNode: nodeId,
            xMin: padX - 44,
            xMax: padX + mainColW + 30,
            yMin: titleStartY - 12,
            yMax: y + 10,
            action: () => travelToNode(nodeId)
          });
        }
        y += 14;

        fctx.font = "400 35px 'Newsreader', serif";
        const exLines = cachedWrapLines(fctx, essay.excerpt, mainColW * 0.96).slice(0, 2);
        exLines.forEach((ln) => {
          drawShadowLine({
            text: ln,
            x: padX + hovAmt * 10,
            y, size: 35, weight: 400, font: "Newsreader",
            alphaBase: 0.66 + hovAmt * 0.26
          });
          y += 46;
        });

        if (y + 18 >= -40 && y + 18 <= BUFFER_H + 40) {
          fctx.fillStyle = `rgba(${inkRgb}, ${0.12 + hovAmt * 0.24})`;
          fctx.fillRect(padX, y + 18, mainColW, 2);
        }
        y += 56;
      });

      slot.maxScrollY = Math.max(0, y + originY - VIEW_H + 180);
    } else if (view === "essay" && slot.essay) {
      const e = slot.essay;
      const layout = getOrBuildEssayFlightPreview(fctx, e, essayColW);
      slot.maxScrollY = 0;

      for (let i = 0; i < layout.items.length; i++) {
        const item = layout.items[i];
        if (item.kind === "rule") {
          fctx.fillStyle = `rgba(${inkRgb}, ${item.alpha})`;
          fctx.fillRect(padX, item.y, item.w, item.thickness);
        } else if (item.kind === "line") {
          drawShadowLine({ ...item.props, y: item.y });
        }
      }
    } else if (view === "experiments") {
      drawRightMarginalia(`${String(EXPERIMENTS.length).padStart(2, "0")} ${EXPERIMENTS.length === 1 ? "PROJECT" : "PROJECTS"}`, 214 - originY, 24, 0.34, 400);

      drawShadowLine({
        text: "← HOME",
        y, size: 28, weight: 600, font: "JetBrains Mono",
        hitId: "back-home",
        previewNode: "home",
        action: () => travelToNode("home"),
        alphaBase: 0.68
      });
      y += 72;

      drawShadowLine({ text: "EXPERIMENTS", y, size: 146, weight: 900, alphaBase: 0.96, maxWidthOverride: mainColW });
      y += 170;

      drawShadowLine({
        text: "Small tools built for terminal workflows and engineering work.",
        y, size: 42, weight: 400, font: "Newsreader", italic: true, alphaBase: 0.74
      });
      y += 96;

      if (y >= -40 && y <= BUFFER_H + 40) {
        fctx.fillStyle = `rgba(${inkRgb}, 0.22)`;
        fctx.fillRect(padX, y, mainColW, 2);
      }
      y += 46;

      EXPERIMENTS.forEach((exp, idx) => {
        const num = exp.num || String(idx + 1).padStart(2, "0");
        const projNodeId = `project-${exp.slug || exp.id}`;
        const hovAmt = isInteractive ? (state.hoverMap[projNodeId] || 0) : 0;

        drawRightMarginalia(exp.readTime || "1 MIN READ", y + 46, 22, 0.24 + hovAmt * 0.48, hovAmt > 0.2 ? 600 : 400);

        drawShadowLine({
          text: `${num}   ${exp.date || "DEC 2026"}   ·   ${exp.tag || "PROJECT"}`,
          y, size: 26, weight: 500, font: "JetBrains Mono",
          alphaBase: 0.52 + hovAmt * 0.42
        });
        y += 40;

        fctx.font = "900 56px 'Hanken Grotesk', sans-serif";
        const titleLines = cachedWrapLines(fctx, exp.name, mainColW).slice(0, 2);
        titleLines.forEach((ln) => {
          drawShadowLine({
            text: ln,
            x: padX + hovAmt * 18,
            y, size: 56, weight: 900,
            hitId: projNodeId,
            previewNode: projNodeId,
            action: () => travelToNode(projNodeId),
            alphaBase: 0.90 + hovAmt * 0.10,
            maxWidthOverride: mainColW
          });
          y += 66;
        });

        y += 6;
        fctx.font = "400 35px 'Newsreader', serif";
        const sLines = cachedWrapLines(fctx, exp.summary, mainColW * 0.94).slice(0, 3);
        sLines.forEach((ln) => {
          drawShadowLine({
            text: ln,
            x: padX + hovAmt * 10,
            y, size: 35, weight: 400, font: "Newsreader",
            alphaBase: 0.66 + hovAmt * 0.26,
            maxWidthOverride: mainColW
          });
          y += 46;
        });

        if (exp.repoUrl || exp.liveUrl) {
          y += 14;
          let lx = padX;
          if (exp.repoUrl) {
            drawShadowLine({
              text: "SOURCE ↗",
              x: lx, y, size: 24, weight: 600, font: "JetBrains Mono",
              hitId: `exp-src-${exp.id}`,
              action: () => openLink(exp.repoUrl, true),
              alphaBase: 0.58,
              maxWidthOverride: mainColW
            });
            fctx.font = "600 24px 'JetBrains Mono', monospace";
            lx += fctx.measureText("SOURCE ↗").width + 42;
          }
          if (exp.liveUrl) {
            drawShadowLine({
              text: "LIVE ↗",
              x: lx, y, size: 24, weight: 600, font: "JetBrains Mono",
              hitId: `exp-live-${exp.id}`,
              action: () => openLink(exp.liveUrl, true),
              alphaBase: 0.58,
              maxWidthOverride: mainColW
            });
          }
          y += 38;
        }

        if (y + 18 >= -40 && y + 18 <= BUFFER_H + 40) {
          fctx.fillStyle = `rgba(${inkRgb}, ${0.12 + hovAmt * 0.24})`;
          fctx.fillRect(padX, y + 18, mainColW, 2);
        }
        y += 56;
      });

      slot.maxScrollY = Math.max(0, y + originY - VIEW_H + 180);
    } else if (view === "about") {
      drawRightMarginalia("QA · PM · TPM", 214 - originY, 24, 0.34, 400);
      drawRightMarginalia("INDONESIA", 250 - originY, 24, 0.34, 400);

      drawShadowLine({
        text: "← HOME",
        y, size: 28, weight: 600, font: "JetBrains Mono",
        hitId: "back-home",
        previewNode: "home",
        action: () => travelToNode("home"),
        alphaBase: 0.68
      });
      y += 72;

      drawShadowLine({ text: "ABOUT", y, size: 152, weight: 900, alphaBase: 0.96, maxWidthOverride: mainColW });
      y += 184;

      const bioParas = [
        "I'm Hilmi. I lead technical programs across platform, AI, and customer-data work in B2B SaaS and digital identity.",
        "7+ years across program management, product, and QA. Based in Indonesia—this site is where I share my writing and experiments."
      ];
      fctx.font = "400 50px 'Newsreader', serif";
      bioParas.forEach((p) => {
        cachedWrapLines(fctx, p, mainColW * 0.96).forEach((ln) => {
          drawShadowLine({ text: ln, y, size: 50, weight: 400, font: "Newsreader", alphaBase: 0.88 });
          y += 70;
        });
        y += 38;
      });

      y += 18;
      if (y >= -40 && y <= BUFFER_H + 40) {
        fctx.fillStyle = `rgba(${inkRgb}, 0.20)`;
        fctx.fillRect(padX, y, mainColW, 2);
      }
      y += 52;

      drawShadowLine({
        text: "EMAIL ME. ↗",
        y, size: 96, weight: 900,
        hitId: "link-email",
        action: () => openLink(LINKS.email, false),
        gutterBar: true
      });
      y += 132;

      drawShadowLine({
        text: "LINKEDIN ↗",
        y, size: 58, weight: 800,
        hitId: "link-li",
        action: () => openLink(LINKS.linkedin, true),
        alphaBase: 0.84,
        gutterBar: true
      });
      y += 84;

      drawShadowLine({
        text: "GITHUB ↗",
        y, size: 58, weight: 800,
        hitId: "link-gh",
        action: () => openLink(LINKS.github, true),
        alphaBase: 0.84,
        gutterBar: true
      });
      y += 84;

      drawShadowLine({
        text: "RESUME",
        y, size: 58, weight: 800,
        hitId: "link-resume",
        previewNode: "resume",
        action: () => travelToNode("resume"),
        alphaBase: 0.76,
        gutterBar: true
      });
      y += 116;

      slot.maxScrollY = Math.max(0, y + originY - VIEW_H + 180);
    }

    syncSlotScrollUniform(slot);
    slot.mat.uniforms.uMap.value = slot.tex;
    slot.tex.needsUpdate = true;
    slot.dirty = false;
    cacheRoomSnapshot(slot);
    if (isInteractive && slot === getActiveSlot()) updateChrome();
  }

  function updateScrollProgressUI(active) {
    if (state.nativeReaderOpen) {
      updateNativeReaderProgress();
      return;
    }
    const hint = document.getElementById("ctx-scroll-hint");
    const progBar = document.getElementById("read-progress-bar");
    if (active && active.maxScrollY > 20) {
      const pct = Math.max(0, Math.min(100, Math.round((active.scrollY / active.maxScrollY) * 100)));
      const txt = `${pct}%`;
      if (txt !== state.lastHintText) {
        state.lastHintText = txt;
        if (hint) hint.textContent = txt;
        if (progBar) {
          progBar.style.opacity = "0.75";
          progBar.style.width = `${pct}%`;
        }
      }
    } else if (state.lastHintText !== "") {
      state.lastHintText = "";
      if (hint) hint.textContent = "";
      if (progBar) progBar.style.opacity = "0";
    }
  }

  function updateChrome() {
    const crumb = document.getElementById("crumb-title");
    const active = getActiveSlot();
    const node = CAMPUS_NODES[state.activeNodeId] || CAMPUS_NODES.home;

    if (crumb) {
      crumb.textContent = node.crumb ? `· ${node.crumb}` : "";
      // The counter alone does not say which article it counts: add the title for
      // assistive technology only, leaving the visible crumb unchanged.
      if (node.essay) {
        const srTitle = document.createElement("span");
        srTitle.className = "sr-only";
        srTitle.textContent = ` ${node.essay.isResume ? "Resume" : node.essay.title}`;
        crumb.appendChild(srTitle);
      }
    }

    document.querySelectorAll(".floor-map-node").forEach((el) => {
      const isActive = el.id === `map-node-${state.activeNodeId}`;
      el.classList.toggle("is-active", isActive);
      if (isActive) el.setAttribute("aria-current", "location");
      else el.removeAttribute("aria-current");
    });

    const activeWing = state.view === "essay"
      ? (node.essay && node.essay.isProject ? "experiments" : "writing")
      : (state.view === "resume" ? "about" : state.view);
    document.querySelectorAll("[data-nav-node]").forEach((btn) => {
      const target = btn.getAttribute("data-nav-node");
      if (target === activeWing) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    state.lastHintText = "__force__";
    updateScrollProgressUI(active);

    document.title = (state.view === "essay" || state.view === "resume")
      ? documentTitleFor(state.view, state.activeEssay)
      : documentTitleFor(state.view);

    const viewKey = `${state.view}:${state.activeNodeId}`;
    if (viewKey !== state.lastViewKey) {
      state.lastViewKey = viewKey;
      if (state.view !== "essay" && state.view !== "resume") announce(viewAnnouncement(state.view));
    }

    syncWritingDom();
  }

  function syncUrlHash(node, pushHistory = false) {
    if (!window.history || !window.history.replaceState) return;
    let nextHash = "";
    if (node.view === "writing") nextHash = "#writing";
    else if (node.view === "experiments") nextHash = "#experiments";
    else if (node.view === "about") nextHash = "#about";
    else if (node.view === "resume") nextHash = "#resume";
    else if (node.view === "essay" && node.essay) nextHash = node.essay.isProject ? `#work/${node.essay.slug}` : `#essay/${node.essay.slug}`;
    const targetUrl = nextHash || window.location.pathname + window.location.search;
    try {
      const currentUrl = window.location.href;
      const nextUrl = new URL(targetUrl, currentUrl).href;
      if (pushHistory && nextUrl !== currentUrl && window.history.pushState) {
        window.history.pushState(null, "", targetUrl);
      } else {
        window.history.replaceState(null, "", targetUrl);
      }
    } catch {}
  }

  function resolveHashToNodeId(hashStr) {
    const clean = (hashStr || "").replace(/^#/, "").trim();
    if (!clean) return "home";
    if (clean === "writing" || clean === "experiments" || clean === "about") return clean;
    if (clean === "resume") return "resume";
    if (clean === "work") return "experiments";
    if (clean.startsWith("article/") || clean.startsWith("essay/")) {
      const slug = clean.startsWith("article/") ? clean.slice("article/".length) : clean.slice("essay/".length);
      if (SLUG_TO_NODE_ID[slug]) return SLUG_TO_NODE_ID[slug];
    }
    if (clean.startsWith("work/") || clean.startsWith("project/")) {
      const slug = clean.startsWith("work/") ? clean.slice("work/".length) : clean.slice("project/".length);
      if (PROJECT_SLUG_TO_NODE_ID[slug]) return PROJECT_SLUG_TO_NODE_ID[slug];
    }
    return "home";
  }

  // =========================================================================
  // 6A. WRITING AS REAL DOM (A11Y-09)
  //     The canvas paints the Writing filters, rows, dates and reading times as
  //     pixels. This panel holds the same content as real links and buttons.
  //     It is visually hidden at every size - the canvas stays the only visible
  //     copy - but keyboard focus works and is mirrored into the canvas hover
  //     highlight, so a sighted keyboard user can see which row has focus.
  // =========================================================================
  const writingDom = document.getElementById("writing-dom");
  const writingDomList = document.getElementById("writing-dom-list");
  const writingDomCount = document.getElementById("writing-dom-count");
  const writingDomFilters = writingDom
    ? Array.prototype.slice.call(writingDom.querySelectorAll("[data-writing-filter]"))
    : [];

  let writingDomKey = "";
  let writingDomFocusHit = null;

  // Filter labels carry the visible count ("AI & Building (12)"). The
  // announcement needs the short topic name only, then states the filtered
  // count once (N2).
  function filterTopicName(text, fallback) {
    const label = (text || "").replace(/\s*\(\d+\)\s*$/, "").trim();
    return label || fallback;
  }

  function writingFilterLabel(key) {
    for (let i = 0; i < writingDomFilters.length; i++) {
      if (writingDomFilters[i].getAttribute("data-writing-filter") === key) {
        return filterTopicName(writingDomFilters[i].textContent, key);
      }
    }
    return key;
  }

  function announceWritingFilter(key, label) {
    const count = getFilteredEssays().length;
    announce(`Writing filter: ${label || writingFilterLabel(key)}. ${count} article${count === 1 ? "" : "s"}.`);
  }

  // One writer for the topic filter: the canvas chips, the DOM buttons and the
  // mobile chips all go through here, so the two representations cannot drift.
  function applyWritingFilter(key) {
    if (!key) return;
    state.topicFilter = key;
    const slot = getActiveSlot();
    if (slot && slot.view === "writing") {
      slot.scrollY = 0;
      slot.scrollTargetY = 0;
      slot.bufferOriginY = 0;
      slot.dirty = true;
    }
    state.scrollByView.writing = 0;
    syncWritingDom();
  }

  function writingItemScreenRect(slot, hitId) {
    let yMin = Infinity;
    let yMax = -Infinity;
    for (let i = 0; i < slot.hitRegions.length; i++) {
      const r = slot.hitRegions[i];
      if (r.id !== hitId) continue;
      if (r.yMin < yMin) yMin = r.yMin;
      if (r.yMax > yMax) yMax = r.yMax;
    }
    if (yMin === Infinity) return null;
    // Same view units the shader uses (see the hover rect in the render loop).
    const scrollOff = slot.scrollY - slot.bufferOriginY;
    return { top: yMin - scrollOff, bottom: yMax - scrollOff };
  }

  function writingScrollTo(slot, target) {
    const maxY = Math.max(0, slot.maxScrollY);
    const next = Math.max(0, Math.min(maxY, Math.round(target)));
    slot.scrollTargetY = next;
    if (!prefersReducedMotion) return;
    // No animated scroll under reduced motion: jump, then refresh everything the
    // tick's scroll branch would have refreshed. The buffer origin matters: it
    // picks which slice the shader shows, and a jump can land outside it.
    slot.scrollY = next;
    if (needsBufferRecenter(slot)) {
      recenterBufferOrigin(slot);
      slot.dirty = true;
    } else {
      syncSlotScrollUniform(slot);
    }
    updateScrollProgressUI(slot);
    forceRenderOnce = true;
  }

  function mirrorWritingFocus(hitId) {
    if (!hitId || state.view !== "writing") return;
    const changed = state.hoveredHitId !== hitId;
    writingDomFocusHit = hitId;
    state.hoveredHitId = hitId;
    const slot = getActiveSlot();
    if (slot && slot.view === "writing") {
      // The canvas is the only visible copy: bring the focused row on screen.
      const desiredTop = 260;
      const rect = writingItemScreenRect(slot, hitId);
      if (rect) {
        if (rect.top < 80 || rect.bottom > VIEW_H - 220) {
          writingScrollTo(slot, slot.scrollTargetY + (rect.top - desiredTop));
        }
      } else {
        const anchor = slot.itemAnchors[hitId];
        if (typeof anchor === "number") writingScrollTo(slot, anchor - desiredTop);
      }
    }
    // A hover only repaints when it appears or disappears, so a move between two
    // rows needs its own frame: the reduced-motion loop is otherwise static.
    if (changed) forceRenderOnce = true;
  }

  function releaseWritingFocus() {
    if (writingDomFocusHit && state.hoveredHitId === writingDomFocusHit) state.hoveredHitId = null;
    writingDomFocusHit = null;
  }

  function renderWritingDomList() {
    if (!writingDomList) return;
    writingDomList.innerHTML = "";
    getFilteredEssays().forEach((essay) => {
      const nodeId = `essay-${essay.id}`;
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = essay.url;
      link.textContent = essay.title;
      link.addEventListener("focus", () => mirrorWritingFocus(nodeId));
      link.addEventListener("blur", releaseWritingFocus);
      link.addEventListener("click", (event) => {
        // A plain click opens the in-page reader, exactly like the canvas row;
        // modified clicks keep the real article URL.
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (!CAMPUS_NODES[nodeId]) return;
        event.preventDefault();
        releaseWritingFocus();
        travelToNode(nodeId);
      });
      const meta = document.createElement("span");
      meta.textContent = ` ${essay.date} · ${essay.readTime} · ${essay.tag}`;
      const excerpt = document.createElement("span");
      excerpt.textContent = ` ${essay.excerpt}`;
      li.appendChild(link);
      li.appendChild(meta);
      li.appendChild(excerpt);
      writingDomList.appendChild(li);
    });
  }

  function syncWritingDomFilterState() {
    writingDomFilters.forEach((btn) => {
      const isActive = btn.getAttribute("data-writing-filter") === state.topicFilter;
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
    if (writingDomCount) {
      const count = getFilteredEssays().length;
      writingDomCount.textContent = `${count} ${count === 1 ? "article" : "articles"}.`;
    }
  }

  // Only the current Writing view at desktop widths exposes the panel: on
  // phones the mobile layer is the operable DOM, and behind a reader the stage
  // is isolated (setReaderIsolation), so the list must leave the tree too.
  function syncWritingDom() {
    if (!writingDom) return;
    const active = state.view === "writing" && !isMobileViewport();
    if (!active) {
      releaseWritingFocus();
      writingDom.setAttribute("hidden", "");
      writingDom.setAttribute("inert", "");
      writingDomKey = "";
      return;
    }
    writingDom.removeAttribute("hidden");
    writingDom.removeAttribute("inert");
    const key = `${state.topicFilter}:${ESSAYS.length}`;
    if (key !== writingDomKey) {
      writingDomKey = key;
      renderWritingDomList();
    }
    syncWritingDomFilterState();
  }

  writingDomFilters.forEach((btn) => {
    const key = btn.getAttribute("data-writing-filter");
    btn.addEventListener("focus", () => mirrorWritingFocus(`filter-${key}`));
    btn.addEventListener("blur", releaseWritingFocus);
    btn.addEventListener("click", () => {
      if (!key || key === state.topicFilter) return;
      applyWritingFilter(key);
      announceWritingFilter(key);
    });
  });

  // =========================================================================
  // 6B. ADAPTIVE MOBILE EDITORIAL LAYER (< 768px)
  //     Crisp Retina native UI over the live WebGL architectural survey grid
  // =========================================================================
  function renderMobileLayer(view) {
    if (!mobileLayer) return;
    if (!isMobileViewport() || view === "essay" || view === "resume") {
      mobileLayer.classList.remove("is-active");
      return;
    }

    mobileLayer.innerHTML = "";
    const inner = document.createElement("div");
    inner.className = "mob-inner";

    if (view === "home") {
      const wrap = document.createElement("div");
      wrap.className = "mob-home-wrap";

      // One h1 per view (A11Y-08): the clipped intro keeps it, so the visible
      // mobile hero is a level-2 heading with the readable sentence-case name
      // (its <br> markup has no whitespace for AT to split on).
      const hero = document.createElement("p");
      hero.className = "mob-hero-title";
      hero.setAttribute("role", "heading");
      hero.setAttribute("aria-level", "2");
      hero.setAttribute("aria-label", "Good work happens between.");
      hero.innerHTML = "GOOD WORK<br>HAPPENS<br>BETWEEN.";
      wrap.appendChild(hero);

      const rule = document.createElement("div");
      rule.className = "mob-rule";
      wrap.appendChild(rule);

      const list = document.createElement("div");
      list.className = "mob-index-list";
      const rows = [
        { num: "01", label: "Writing", detail: `, ${ESSAYS.length} ${ESSAYS.length === 1 ? "article" : "articles"}`, trail: `${String(ESSAYS.length).padStart(2, "0")} →`, target: "writing" },
        { num: "02", label: "Experiments", detail: `, ${EXPERIMENTS.length} ${EXPERIMENTS.length === 1 ? "project" : "projects"}`, trail: `${String(EXPERIMENTS.length).padStart(2, "0")} →`, target: "experiments" },
        { num: "03", label: "About", detail: "", trail: "→", target: "about" }
      ];
      rows.forEach((r) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mob-index-row";
        btn.innerHTML = `<span class="mob-index-num" aria-hidden="true">${r.num}</span><span class="mob-index-label">${r.label}</span><span class="mob-index-trail" aria-hidden="true">${r.trail}</span>`;
        if (r.detail) {
          const detail = document.createElement("span");
          detail.className = "sr-only";
          detail.textContent = r.detail;
          btn.appendChild(detail);
        }
        btn.addEventListener("click", () => travelToNode(r.target));
        list.appendChild(btn);
      });
      wrap.appendChild(list);
      inner.appendChild(wrap);
    } else if (view === "writing") {
      const head = document.createElement("div");
      head.className = "mob-section-head";
      head.innerHTML = `<h2 class="mob-section-title">Writing</h2><span class="mob-section-count">${ESSAYS.length} Notes</span>`;
      inner.appendChild(head);

      const aiCount = ESSAYS.filter((e) => e.topics && e.topics.includes("ai")).length;
      const teamsCount = ESSAYS.filter((e) => e.topics && e.topics.includes("teams")).length;
      const filters = [
        { key: "all", label: `All (${ESSAYS.length})` },
        { key: "ai", label: `AI (${aiCount})` },
        { key: "teams", label: `Teams (${teamsCount})` }
      ];
      const fbar = document.createElement("div");
      fbar.className = "mob-filter-bar";
      filters.forEach((f) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `mob-filter-btn${state.topicFilter === f.key ? " is-active" : ""}`;
        b.textContent = f.label;
        b.addEventListener("click", () => {
          if (state.topicFilter === f.key) return;
          applyWritingFilter(f.key);
          renderMobileLayer("writing");
          mobileLayer.scrollTop = 0;
          const activeChip = mobileLayer.querySelector(".mob-filter-btn.is-active");
          if (activeChip) activeChip.focus({ preventScroll: true });
          announceWritingFilter(f.key, filterTopicName(f.label, f.key));
        });
        fbar.appendChild(b);
      });
      inner.appendChild(fbar);

      const items = getFilteredEssays();
      items.forEach((essay, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        // A11Y-09: the title is an h3 that holds a real link, and the link
        // stretches over the whole card (see .mob-article-card) so the hit area
        // and every tap target stay exactly as they were. The accessible name is
        // the title alone, not the 286-character card text.
        const card = document.createElement("div");
        card.className = "mob-article-card";
        card.innerHTML = `<div class="mob-article-meta"><span>${num} · ${essay.date} · ${essay.tag}</span><span>${essay.readTime}</span></div><h3 class="mob-article-title"></h3><div class="mob-article-excerpt"></div>`;
        const heading = card.querySelector(".mob-article-title");
        const link = document.createElement("a");
        link.className = "mob-article-link";
        link.href = essay.url;
        link.textContent = essay.title;
        heading.appendChild(link);
        card.querySelector(".mob-article-excerpt").textContent = essay.excerpt;
        link.addEventListener("click", (event) => {
          // Plain clicks open the in-page reader exactly like the canvas row;
          // modified clicks keep the real article URL.
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          travelToNode(`essay-${essay.id}`);
        });
        inner.appendChild(card);
      });
    } else if (view === "experiments") {
      const head = document.createElement("div");
      head.className = "mob-section-head";
      head.innerHTML = `<h2 class="mob-section-title">Experiments</h2><span class="mob-section-count">${String(EXPERIMENTS.length).padStart(2, "0")} ${EXPERIMENTS.length === 1 ? "Project" : "Projects"}</span>`;
      inner.appendChild(head);

      const lead = document.createElement("p");
      lead.className = "mob-lead-italic";
      lead.textContent = "Small tools built for terminal workflows and engineering work.";
      inner.appendChild(lead);

      const rule = document.createElement("div");
      rule.className = "mob-rule";
      inner.appendChild(rule);

      EXPERIMENTS.forEach((exp, idx) => {
        const num = exp.num || String(idx + 1).padStart(2, "0");
        const projNodeId = `project-${exp.slug || exp.id}`;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "mob-article-card";
        card.innerHTML = `<div class="mob-article-meta"><span>${num} · ${exp.date || "DEC 2026"} · ${exp.tag || "PROJECT"}</span><span>${exp.readTime || "1 MIN READ"}</span></div><div class="mob-article-title"></div><div class="mob-article-excerpt"></div>`;
        card.querySelector(".mob-article-title").textContent = exp.title || exp.name;
        card.querySelector(".mob-article-excerpt").textContent = exp.summary;
        card.addEventListener("click", () => travelToNode(projNodeId));
        inner.appendChild(card);

        if (exp.repoUrl || exp.liveUrl) {
          const links = document.createElement("div");
          links.className = "mob-exp-links";
          links.style.marginTop = "12px";
          if (exp.repoUrl) {
            const a2 = document.createElement("a");
            a2.className = "mob-exp-link";
            a2.href = exp.repoUrl;
            a2.target = "_blank";
            a2.rel = "noopener noreferrer";
            a2.textContent = "Source ↗";
            links.appendChild(a2);
          }
          if (exp.liveUrl) {
            const a3 = document.createElement("a");
            a3.className = "mob-exp-link";
            a3.href = exp.liveUrl;
            a3.target = "_blank";
            a3.rel = "noopener noreferrer";
            a3.textContent = "Live ↗";
            links.appendChild(a3);
          }
          inner.appendChild(links);
        }
      });
    } else if (view === "about") {
      const head = document.createElement("div");
      head.className = "mob-section-head";
      head.innerHTML = `<h2 class="mob-section-title">About</h2><span class="mob-section-count">Indonesia</span>`;
      inner.appendChild(head);

      const p1 = document.createElement("p");
      p1.className = "mob-bio-p";
      p1.textContent = "I'm Hilmi. I lead technical programs across platform, AI, and customer-data work in B2B SaaS and digital identity.";
      inner.appendChild(p1);

      const p2 = document.createElement("p");
      p2.className = "mob-bio-p";
      p2.textContent = "7+ years across program management, product, and QA. Based in Indonesia—this site is where I share my writing and experiments.";
      inner.appendChild(p2);

      const rule = document.createElement("div");
      rule.className = "mob-rule";
      inner.appendChild(rule);

      const clist = document.createElement("div");
      clist.className = "mob-contact-list";
      const contacts = [
        { label: "Email me.", href: LINKS.email, ext: false, primary: true },
        { label: "LinkedIn", href: LINKS.linkedin, ext: true },
        { label: "GitHub", href: LINKS.github, ext: true },
        { label: "Resume", target: "resume", ext: false }
      ];
      contacts.forEach((c) => {
        if (c.target) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `mob-contact-link${c.primary ? " is-primary" : ""}`;
          b.innerHTML = `<span>${c.label}</span><span>→</span>`;
          b.addEventListener("click", () => travelToNode(c.target));
          clist.appendChild(b);
          return;
        }
        const a = document.createElement("a");
        a.className = `mob-contact-link${c.primary ? " is-primary" : ""}`;
        a.href = c.href;
        if (c.ext) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        a.innerHTML = `<span>${c.label}</span><span>↗</span>`;
        clist.appendChild(a);
      });
      inner.appendChild(clist);
    }

    mobileLayer.appendChild(inner);
    mobileLayer.scrollTop = 0;
    requestAnimationFrame(() => {
      if (isMobileViewport() && state.view === view) {
        mobileLayer.classList.add("is-active");
      }
    });
  }

  let lastMobileMode = null;
  function syncViewportMode(force) {
    const mobile = isMobileViewport();
    if (!force && mobile === lastMobileMode) return;
    lastMobileMode = mobile;
    const active = getActiveSlot();
    const standby = getStandbySlot();
    if (mobile) {
      if (active) active.mesh.visible = false;
      if (standby) standby.mesh.visible = false;
      if (state.view !== "essay" && state.view !== "resume") {
        renderMobileLayer(state.view);
      } else if (mobileLayer) {
        mobileLayer.classList.remove("is-active");
      }
    } else {
      if (mobileLayer) mobileLayer.classList.remove("is-active");
      if (active && state.view !== "essay" && state.view !== "resume") {
        active.mesh.visible = true;
        renderSlot(active, true);
      }
    }
    syncWritingDom();
  }

  // =========================================================================
  // 7. SNAPPY DISTANCE-SCALED FLIGHT + SEAMLESS DOM READER HANDOFF
  // =========================================================================
  function travelToNode(targetNodeId, instant, pushHistory = true) {
    const targetNode = CAMPUS_NODES[targetNodeId];
    if (!targetNode) return;
    if (targetNodeId === state.activeNodeId && !instant) return;

    const prevNode = CAMPUS_NODES[state.activeNodeId] || CAMPUS_NODES.home;
    const isEssayToEssay = prevNode.view === "essay" && targetNode.view === "essay";
    const slideDir = isEssayToEssay
      ? ((targetNode.essayIdx ?? 0) >= (prevNode.essayIdx ?? 0) ? "next" : "prev")
      : null;
    const wasReaderVisible = state.nativeReaderOpen;
    const willOpenReader = Boolean(
      targetNode.essay && (targetNode.view === "essay" || targetNode.view === "resume")
    );

    if (willOpenReader && !wasReaderVisible) rememberReaderOpener();
    deactivateNativeReader(slideDir, {
      restoreFocus: !willOpenReader,
      focusView: targetNode.view === "resume" ? "about" : targetNode.view
    });
    const outgoing = getActiveSlot();
    const incoming = getStandbySlot();

    state.scrollByView[outgoing.view] = outgoing.scrollTargetY;

    const prevX = state.worldX;
    const prevZ = state.worldZ;
    const destX = targetNode.x;
    const destZ = targetNode.z;
    const dx = destX - prevX;
    const dz = destZ - prevZ;
    const dist = Math.hypot(dx, dz);

    state.worldX = destX;
    state.worldZ = destZ;
    state.activeNodeId = targetNodeId;
    state.view = targetNode.view;
    if (targetNode.essay) state.activeEssay = targetNode.essay;

    state.hoveredHitId = null;
    state.hoverMap = {};
    state.anyHoverSmooth = 0;
    setBlueprintPreview(null);
    canvas.classList.remove("is-hovering");
    // Skip re-rendering outgoing slot on click (saves a 13MB texture upload & avoids click-frame hitch)
    if (outgoing.view !== "essay") {
      outgoing.targetOpacity = 1.0;
    }

    const targetRig = getRigForView(targetNode.view);
    incoming.nodeId = targetNodeId;
    incoming.view = targetNode.view;
    incoming.essay = targetNode.essay || state.activeEssay;
    incoming.worldX = destX;
    incoming.worldZ = destZ;
    const restoredScroll = targetNode.view === "writing" ? (state.scrollByView.writing || 0) : 0;
    incoming.scrollY = restoredScroll;
    incoming.scrollTargetY = restoredScroll;
    incoming.bufferOriginY = Math.max(0, Math.round(restoredScroll - 400));
    incoming.mesh.position.set(BASE_PLANE_X + destX, 0.01, BASE_PLANE_Z + destZ);
    incoming.mesh.scale.x = targetRig.stretch;

    activeSlotIdx = 1 - activeSlotIdx;

    // On mobile (< 768px) or when entering an article, keep 3D floor meshes hidden and use crisp native DOM over the live survey grid!
    const mobileMode = isMobileViewport();
    if (mobileMode) {
      outgoing.mesh.visible = false;
      incoming.mesh.visible = false;
      incoming.targetOpacity = 0.0;
      incoming.mat.uniforms.uOpacity.value = 0.0;
      incoming.dirty = false;
      if (mobileLayer) mobileLayer.classList.remove("is-active");
      if (targetNode.view !== "essay" && targetNode.view !== "resume") {
        const destView = targetNode.view;
        const destId = targetNodeId;
        setTimeout(() => {
          if (state.activeNodeId === destId && isMobileViewport()) {
            renderMobileLayer(destView);
          }
        }, (instant || prefersReducedMotion) ? 0 : 190);
      }
    } else if (targetNode.view === "essay" || targetNode.view === "resume") {
      incoming.targetOpacity = 0.0;
      incoming.mat.uniforms.uOpacity.value = 0.0;
      incoming.mesh.visible = false;
      incoming.dirty = false;
    } else {
      incoming.targetOpacity = 1.0;
      incoming.mat.uniforms.uOpacity.value = 1.0;
      incoming.mat.uniforms.uHoverAmt.value = 0.0;
      incoming.mat.uniforms.uHoverUv.value.set(0, 0, -2, -1);
      incoming.mesh.visible = true;
      outgoing.mesh.renderOrder = 1;
      incoming.mesh.renderOrder = 2;
      if (!applyCachedRoom(incoming)) {
        renderSlot(incoming, true);
      }
    }


    const isLateral = Math.abs(dz) > Math.abs(dx) * 1.4;
    const isVertical = Math.abs(dx) > Math.abs(dz) * 1.4;
    const distRatio = Math.min(1, Math.max(0, (dist - 14) / 52));
    const skipAnim = Boolean(instant || prefersReducedMotion);

    const d = state.dolly;
    d.fromX = skipAnim ? destX : d.currX;
    d.fromZ = skipAnim ? destZ : d.currZ;
    d.toX = destX;
    d.toZ = destZ;

    // Lock rig interpolation directly to the flight curve so pos/target/fov/roll arrive in unison
    d.fromPos.copy(skipAnim ? targetRig.pos : smoothRigPos);
    d.toPos.copy(targetRig.pos);
    d.fromTarget.copy(skipAnim ? targetRig.target : smoothRigTarget);
    d.toTarget.copy(targetRig.target);
    d.fromFov = skipAnim ? targetRig.fov : smoothRigFov;
    d.toFov = targetRig.fov;
    d.fromRoll = skipAnim ? targetRig.rollDeg : smoothRigRoll;
    d.toRoll = targetRig.rollDeg;

    d.dur = skipAnim ? 1 : (isEssayToEssay ? 540 : Math.round(600 + distRatio * 260));
    d.progress = skipAnim ? 1 : 0;
    d.craneLift = isEssayToEssay
      ? 0.14
      : ((prevNode.view === "writing" && targetNode.view === "essay" && dist < 24)
        ? 0.22
        : (0.42 + distRatio * 2.2));
    d.fovBreath = isEssayToEssay ? 0.55 : (0.5 + distRatio * 2.2);
    d.bankDeg = (isVertical || isEssayToEssay) ? 0 : (dz < 0 ? 1 : -1) * (0.7 + distRatio * 0.95);
    d.curve = isEssayToEssay ? "calm" : (dist < 18 && isLateral ? "snap" : (isVertical ? "calm" : "fluid"));

    const nowStamp = performance.now();
    d.start = nowStamp;

    if (skipAnim) {
      d.currX = destX;
      d.currZ = destZ;
      smoothRigPos.copy(targetRig.pos);
      smoothRigTarget.copy(targetRig.target);
      smoothRigFov = targetRig.fov;
      smoothRigRoll = targetRig.rollDeg;
      outgoing.mesh.visible = false;
      if ((targetNode.view === "essay" || targetNode.view === "resume") && targetNode.essay) {
        revealNativeReader(targetNode.essay, null, true);
      }
    } else if ((targetNode.view === "essay" || targetNode.view === "resume") && targetNode.essay) {
      // Strict 2-phase handoff:
      // Wait for any previous reader's 220ms exit fade to finish BEFORE mutating innerHTML!
      state.pendingReader = {
        nodeId: targetNodeId,
        essay: targetNode.essay,
        dir: slideDir,
        domSwapped: false,
        swapAt: nowStamp + (wasReaderVisible ? 235 : 80),
        revealProgress: isEssayToEssay ? 0.54 : 0.52
      };
    }

    syncUrlHash(targetNode, pushHistory);
    updateChrome();
  }

  // =========================================================================
  // 8. RAYCASTING & GPU FLOOR SCROLL (Non-Essay 3D Rooms)
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(99, 99);
  const smoothMouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const pendingPointer = { x: 0, y: 0, dirty: false };
  let canvasRect = canvas.getBoundingClientRect();
  let forceRenderOnce = true;

  // React to a system reduced-motion change made after load (A11Y-29).
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", (event) => {
      prefersReducedMotion = event.matches;
      forceRenderOnce = true;
    });
  }

  function refreshCanvasRect() {
    canvasRect = canvas.getBoundingClientRect();
    forceRenderOnce = true;
  }

  function getHitAtPointer(clientX, clientY) {
    const rect = canvasRect.width > 0 ? canvasRect : canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    pointer.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const active = getActiveSlot();
    const hits = raycaster.intersectObject(active.mesh, false);
    if (hits.length === 0 || !hits[0].uv) return null;
    const cx = hits[0].uv.x * LOGICAL_W;
    const screenY = (1 - hits[0].uv.y) * VIEW_H;
    const bufY = (active.view === "home" ? 0 : (active.scrollY - active.bufferOriginY)) + screenY;
    for (const r of active.hitRegions) {
      if (cx >= r.xMin && cx <= r.xMax && bufY >= r.yMin && bufY <= r.yMax) {
        return r;
      }
    }
    return null;
  }

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvasRect.width > 0 ? canvasRect : canvas.getBoundingClientRect();
    smoothMouse.tx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    smoothMouse.ty = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    pendingPointer.x = e.clientX;
    pendingPointer.y = e.clientY;
    pendingPointer.dirty = true;
  }, { passive: true });

  canvas.addEventListener("pointerleave", () => {
    pendingPointer.dirty = false;
    state.hoveredHitId = null;
    setBlueprintPreview(null);
    canvas.classList.remove("is-hovering");
  });

  let touchStartX = 0;
  let touchStartY = 0;
  let lastTouchY = null;
  let lastTouchTime = 0;
  let touchVelY = 0;
  let touchDragged = false;
  let lastTouchDragAt = 0;

  canvas.addEventListener("click", (e) => {
    if (state.nativeReaderOpen) return;
    // Prevent accidental article clicks right after a touch scroll drag
    if (touchDragged || performance.now() - lastTouchDragAt < 280) return;
    const hit = getHitAtPointer(e.clientX, e.clientY);
    if (hit && hit.action) hit.action();
  });

  function addScrollImpulse(deltaPx) {
    if (state.nativeReaderOpen && readerLayer) {
      readerLayer.scrollBy({ top: deltaPx, behavior: prefersReducedMotion ? "auto" : "smooth" });
      return;
    }
    if (state.dolly.progress < 0.68) return;
    const active = getActiveSlot();
    if (!active || active.maxScrollY <= 0) return;
    active.scrollTargetY = Math.max(0, Math.min(active.maxScrollY, active.scrollTargetY + deltaPx));
  }

  canvas.addEventListener("wheel", (e) => {
    if (state.nativeReaderOpen) return;
    e.preventDefault();
    let dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 32;
    else if (e.deltaMode === 2) dy *= 480;
    addScrollImpulse(dy * 1.9);
  }, { passive: false });

  canvas.addEventListener("touchstart", (e) => {
    if (state.nativeReaderOpen) return;
    if (e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      lastTouchY = touchStartY;
      lastTouchTime = performance.now();
      touchVelY = 0;
      touchDragged = false;
    }
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (state.nativeReaderOpen) return;
    if (e.touches.length === 1 && lastTouchY !== null) {
      const currX = e.touches[0].clientX;
      const currY = e.touches[0].clientY;
      const nowT = performance.now();
      const totalMove = Math.hypot(currX - touchStartX, currY - touchStartY);
      if (totalMove > 10) touchDragged = true;

      const dy = lastTouchY - currY;
      const dtMs = Math.max(4, nowT - lastTouchTime);
      const instVel = dy / dtMs; // px per ms
      touchVelY = touchVelY * 0.45 + instVel * 0.55;

      lastTouchY = currY;
      lastTouchTime = nowT;
      addScrollImpulse(dy * 2.5);
    }
  }, { passive: true });

  canvas.addEventListener("touchend", () => {
    if (touchDragged) {
      lastTouchDragAt = performance.now();
      // Native-feeling flick momentum coast on finger release
      if (Math.abs(touchVelY) > 0.14) {
        const clampedVel = Math.max(-2.6, Math.min(2.6, touchVelY));
        addScrollImpulse(clampedVel * 380);
      }
    }
    lastTouchY = null;
    touchVelY = 0;
    touchDragged = false;
  }, { passive: true });

  canvas.addEventListener("touchcancel", () => {
    lastTouchY = null;
    touchVelY = 0;
    touchDragged = false;
  }, { passive: true });

  // =========================================================================
  // 9. 60-120FPS ANIMATION LOOP + 3-TONE THEME SYNC + VELOCITY LEAN
  // =========================================================================
  const targetBg = new THREE.Color(initPal.bg);
  const targetLineColor = new THREE.Color(initPal.line);

  function setTheme(next, persist = true) {
    const pal = THEME_PALETTES[next] || THEME_PALETTES.light;
    state.theme = next;
    document.documentElement.dataset.theme = next;
    if (persist) {
      try {
        localStorage.setItem("campus-surface", next);
        localStorage.setItem("theme", next === "dark" ? "dark" : "light");
      } catch {}
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = pal.meta;

    const b = document.getElementById("ctrl-theme");
    if (b) {
      b.textContent = pal.nextLabel;
      // Keep the pre-existing "not the light theme" emphasis without aria-pressed.
      b.classList.toggle("is-selected", next !== "light");
      b.removeAttribute("aria-pressed");
      b.setAttribute("aria-label", `Theme: ${THEME_NAMES[next] || pal.nextLabel}. Change to ${pal.nextLabel}.`);
      if (persist) announce(`Theme: ${THEME_NAMES[next] || pal.nextLabel}. Change to ${pal.nextLabel}.`);
    }
    targetBg.setHex(pal.bg);
    targetLineColor.setHex(pal.line);
    surveyMat.opacity = next === "dark" ? 0.16 : 0.12;
    getActiveSlot().dirty = true;
  }

  setTheme(initialTheme, false);

  const initRig = getRigForView("home");
  const smoothRigPos = initRig.pos.clone();
  const smoothRigTarget = initRig.target.clone();
  let smoothRigFov = initRig.fov;
  let smoothRigRoll = initRig.rollDeg;
  state.dolly.fromPos.copy(initRig.pos);
  state.dolly.toPos.copy(initRig.pos);
  state.dolly.fromTarget.copy(initRig.target);
  state.dolly.toTarget.copy(initRig.target);
  state.dolly.fromFov = initRig.fov;
  state.dolly.toFov = initRig.fov;
  state.dolly.fromRoll = initRig.rollDeg;
  state.dolly.toRoll = initRig.rollDeg;
  let smoothDriftScale = 1.0;

  let rafId = null;
  let lastTickNow = performance.now();
  let lastHoverUploadAt = 0;
  let lastReaderSkewStr = "";

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (rafId === null) {
      lastTickNow = performance.now();
      forceRenderOnce = true;
      scheduleRoomPrewarm();
  rafId = requestAnimationFrame(tick);
    }
  });

  function tick(now) {
    rafId = requestAnimationFrame(tick);

    // Frame-rate-independent delta time (identical silky motion on 60Hz, 90Hz, 120Hz, 144Hz)
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTickNow) / 1000));
    lastTickNow = now;
    const damp = (speed) => 1 - Math.exp(-speed * dt);

    let needsRender = forceRenderOnce;
    forceRenderOnce = false;

    const bgDiff =
      Math.abs(scene.background.r - targetBg.r) +
      Math.abs(scene.background.g - targetBg.g) +
      Math.abs(scene.background.b - targetBg.b);
    if (bgDiff > 0.0015) {
      const colorAlpha = damp(8.5);
      scene.background.lerp(targetBg, colorAlpha);
      surveyMat.color.lerp(targetLineColor, colorAlpha);
      needsRender = true;
    } else if (bgDiff > 0) {
      scene.background.copy(targetBg);
      surveyMat.color.copy(targetLineColor);
      needsRender = true;
    }

    const d = state.dolly;
    const active = getActiveSlot();
    const standby = getStandbySlot();
    let dollyArc = 0;

    if (d.progress < 1) {
      needsRender = true;
      d.progress = Math.min(1, Math.max(0, (now - d.start) / d.dur));
      const e = applyCurve(d.progress, d.curve);
      d.currX = d.fromX + (d.toX - d.fromX) * e;
      d.currZ = d.fromZ + (d.toZ - d.fromZ) * e;
      // Smooth bell arc for crane lift, FOV breath, and bank roll
      dollyArc = Math.sin(d.progress * Math.PI);
      dollyArc = dollyArc * dollyArc * (3 - 2 * dollyArc);

      // Synchronized rig interpolation — pos, target, FOV, and roll land together!
      smoothRigPos.lerpVectors(d.fromPos, d.toPos, e);
      smoothRigTarget.lerpVectors(d.fromTarget, d.toTarget, e);
      smoothRigFov = d.fromFov + (d.toFov - d.fromFov) * e;
      smoothRigRoll = d.fromRoll + (d.toRoll - d.fromRoll) * e;

      if (d.progress >= 1) {
        if (standby) standby.mesh.visible = false;
      }
    } else {
      d.currX = d.toX;
      d.currZ = d.toZ;
      smoothRigPos.copy(d.toPos);
      smoothRigTarget.copy(d.toTarget);
      smoothRigFov = d.toFov;
      smoothRigRoll = d.toRoll;
    }

    // 2-Phase Zero-Flash Native Reader Handoff:
    // Phase 1: Silently swap DOM ONLY after exit fade has reached opacity 0
    // Phase 2: Trigger GPU-composited directional entrance once camera is settling
    if (state.pendingReader && state.pendingReader.nodeId === state.activeNodeId) {
      const pr = state.pendingReader;
      if (!pr.domSwapped && now >= pr.swapAt) {
        prepareNativeReaderHidden(pr.essay, pr.dir);
        pr.domSwapped = true;
      }
      if (pr.domSwapped && d.progress >= pr.revealProgress) {
        state.pendingReader = null;
        revealNativeReader(pr.essay, pr.dir, false);
      }
    }

    let isActivelyScrolling = false;

    // Smooth opacity fade on active 3D slot when not driven by essay flight curve
    if (active && !(d.progress < 1 && state.view === "essay")) {
      const currOp = active.mat.uniforms.uOpacity.value;
      const diffOp = active.targetOpacity - currOp;
      if (Math.abs(diffOp) > 0.005) {
        active.mat.uniforms.uOpacity.value = currOp + diffOp * damp(14);
        needsRender = true;
      } else if (currOp !== active.targetOpacity) {
        active.mat.uniforms.uOpacity.value = active.targetOpacity;
        needsRender = true;
      }
    }

    // Subtle velocity lean inside the native DOM reader (guarded style writes)
    if (state.nativeReaderOpen && readerLayer && readerInnerEl && !prefersReducedMotion) {
      const currTop = readerLayer.scrollTop;
      const instVel = (currTop - state.nativeScrollLastY) / (dt * 60);
      state.nativeScrollLastY = currTop;
      state.nativeScrollVel += (instVel - state.nativeScrollVel) * damp(12);
      const skew = Math.max(-0.14, Math.min(0.14, state.nativeScrollVel * 0.0036));
      const nextSkewStr = Math.abs(skew) > 0.004 ? `skewY(${skew.toFixed(3)}deg)` : "";
      if (nextSkewStr !== lastReaderSkewStr) {
        lastReaderSkewStr = nextSkewStr;
        readerInnerEl.style.transform = nextSkewStr;
      }
    }

    // Once-per-frame raycasting (avoids 125–1000Hz pointermove raycast spikes)
    if (pendingPointer.dirty && d.progress >= 0.68 && !state.nativeReaderOpen && !isMobileViewport()) {
      pendingPointer.dirty = false;
      const hit = getHitAtPointer(pendingPointer.x, pendingPointer.y);
      const nextId = hit ? hit.id : null;
      if (nextId !== state.hoveredHitId) {
        state.hoveredHitId = nextId;
        canvas.classList.toggle("is-hovering", Boolean(nextId));
        setBlueprintPreview(hit && hit.previewNode ? hit.previewNode : null);
      }
    }

    if (d.progress >= 0.72 && active && !state.nativeReaderOpen) {
      const scrollDiff = active.scrollTargetY - active.scrollY;
      const scrollAlpha = damp(15);
      if (Math.abs(scrollDiff) > 0.35) {
        isActivelyScrolling = true;
        needsRender = true;
        const step = scrollDiff * scrollAlpha;
        active.scrollY += step;
        state.scrollVelocity3D += (step / (dt * 60) - state.scrollVelocity3D) * damp(14);
        if (needsBufferRecenter(active)) {
          recenterBufferOrigin(active);
          active.dirty = true;
        } else {
          syncSlotScrollUniform(active);
        }
        updateScrollProgressUI(active);
      } else {
        if (Math.abs(state.scrollVelocity3D) > 0.01) {
          state.scrollVelocity3D *= Math.exp(-12 * dt);
          needsRender = true;
        } else {
          state.scrollVelocity3D = 0;
        }
        if (active.scrollY !== active.scrollTargetY) {
          needsRender = true;
          active.scrollY = active.scrollTargetY;
          if (needsBufferRecenter(active)) {
            recenterBufferOrigin(active);
            active.dirty = true;
          } else {
            syncSlotScrollUniform(active);
          }
          updateScrollProgressUI(active);
        }
      }

      // Pure-GPU hover highlight via shader uniforms (0 Canvas2D draws, 0 MB/s texture uploads!)
      const hoverAlpha = damp(20);
      const targetAny = state.hoveredHitId ? 1 : 0;
      if (Math.abs(targetAny - state.anyHoverSmooth) > 0.004) {
        state.anyHoverSmooth += (targetAny - state.anyHoverSmooth) * hoverAlpha;
        needsRender = true;
      } else if (state.anyHoverSmooth !== targetAny) {
        state.anyHoverSmooth = targetAny;
        needsRender = true;
      }

      const uHoverUv = active.mat.uniforms.uHoverUv.value;
      active.mat.uniforms.uHoverAmt.value = state.anyHoverSmooth;
      active.mat.uniforms.uHoverInk.value.copy(targetLineColor);
      if (state.hoveredHitId) {
        let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
        for (let i = 0; i < active.hitRegions.length; i++) {
          const r = active.hitRegions[i];
          if (r.id !== state.hoveredHitId) continue;
          if (r.xMin < xMin) xMin = r.xMin;
          if (r.xMax > xMax) xMax = r.xMax;
          if (r.yMin < yMin) yMin = r.yMin;
          if (r.yMax > yMax) yMax = r.yMax;
        }
        if (xMin < Infinity) {
          const scrollOff = active.view === "home" ? 0 : (active.scrollY - active.bufferOriginY);
          uHoverUv.set(
            Math.max(0, Math.min(1, xMin / LOGICAL_W)),
            Math.max(0, Math.min(1, xMax / LOGICAL_W)),
            1 - (yMax - scrollOff) / VIEW_H,
            1 - (yMin - scrollOff) / VIEW_H
          );
        }
      } else if (state.anyHoverSmooth === 0) {
        uHoverUv.set(0, 0, -2, -1);
      }

      if (active.dirty) {
        if (!applyCachedRoom(active)) {
          renderSlot(active, true);
        }
        needsRender = true;
      }
    } else {
      state.scrollVelocity3D *= Math.exp(-12 * dt);
    }

    if (!prefersReducedMotion) {
      const mouseAlpha = damp(3.2);
      smoothMouse.x += (smoothMouse.tx - smoothMouse.x) * mouseAlpha;
      smoothMouse.y += (smoothMouse.ty - smoothMouse.y) * mouseAlpha;
    }

    // Smoothly damp idle drift in/out so landing from flight has zero micro-jump
    const driftTarget = (isActivelyScrolling || state.nativeReaderOpen || d.progress < 1) ? 0 : 1.0;
    if (Math.abs(driftTarget - smoothDriftScale) > 0.002) {
      smoothDriftScale += (driftTarget - smoothDriftScale) * damp(4.5);
      needsRender = true;
    } else {
      smoothDriftScale = driftTarget;
    }
    if (!prefersReducedMotion && smoothDriftScale > 0.002) {
      needsRender = true;
    }

    // Skip redundant WebGL render passes when the 3D background is completely static (e.g. reading an article)
    if (!needsRender) return;

    updateSurveyGrid(d.currX, d.currZ);

    const driftX = prefersReducedMotion ? 0 : (Math.sin(now * 0.00032) * 0.045 + smoothMouse.x * 0.15) * smoothDriftScale;
    const driftY = prefersReducedMotion ? 0 : (Math.cos(now * 0.00026) * 0.035 - smoothMouse.y * 0.09) * smoothDriftScale;

    const craneLiftY = dollyArc * d.craneLift;
    const craneFovBreath = dollyArc * d.fovBreath;
    const bankRollDeg = dollyArc * d.bankDeg;
    const velLeanDeg = prefersReducedMotion ? 0 : Math.max(-0.24, Math.min(0.24, state.scrollVelocity3D * 0.004));

    camera.position.set(
      d.currX + smoothRigPos.x + driftX,
      smoothRigPos.y + driftY + craneLiftY,
      d.currZ + smoothRigPos.z
    );

    currentLookAt.set(
      d.currX + smoothRigTarget.x,
      smoothRigTarget.y,
      d.currZ + smoothRigTarget.z
    );

    const nextFov = smoothRigFov + craneFovBreath;
    if (Math.abs(nextFov - camera.fov) > 0.0005) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }

    currentRollDeg = smoothRigRoll + bankRollDeg + velLeanDeg;
    camera.lookAt(currentLookAt);
    camera.rotateZ((currentRollDeg * Math.PI) / 180);

    if (webglOk && renderer) {
      renderer.render(scene, camera);
    }
  }

  // =========================================================================
  // 10. CONTROLS, KEYBOARD POWER-READER & HASH ROUTING
  // =========================================================================
  const homeBrandBtn = document.getElementById("crumb-home");
  if (homeBrandBtn) {
    homeBrandBtn.addEventListener("click", () => travelToNode("home"));
    homeBrandBtn.addEventListener("pointerenter", () => setBlueprintPreview("home"));
    homeBrandBtn.addEventListener("pointerleave", () => setBlueprintPreview(null));
  }

  document.querySelectorAll("[data-nav-node]").forEach((btn) => {
    const target = btn.getAttribute("data-nav-node");
    if (!target) return;
    btn.addEventListener("click", () => travelToNode(target));
    btn.addEventListener("pointerenter", () => setBlueprintPreview(target));
    btn.addEventListener("pointerleave", () => setBlueprintPreview(null));
  });

  const sizeDownBtn = document.getElementById("ctrl-size-down");
  const sizeUpBtn = document.getElementById("ctrl-size-up");
  if (sizeDownBtn) {
    sizeDownBtn.addEventListener("click", () => {
      applyFontStep(state.fontStep - 1);
    });
  }
  if (sizeUpBtn) {
    sizeUpBtn.addEventListener("click", () => {
      applyFontStep(state.fontStep + 1);
    });
  }

  const themeBtn = document.getElementById("ctrl-theme");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = (THEME_PALETTES[state.theme] || THEME_PALETTES.light).nextTheme;
      setTheme(next, true);
    });
  }

  const ACTIVATABLE_TARGET_SELECTOR = [
    "button",
    "a[href]",
    "summary",
    "input",
    "textarea",
    "select",
    "[contenteditable='']",
    "[contenteditable='true']",
    "[role='button']",
    "[role='link']",
    "[role='checkbox']",
    "[role='radio']",
    "[role='switch']",
    "[role='tab']",
    "[role='menuitem']",
    "[role='option']",
    "[role='textbox']",
    "[role='slider']",
    "[role='combobox']"
  ].join(", ");

  function isInteractiveTarget(target) {
    return target instanceof Element && Boolean(target.closest(ACTIVATABLE_TARGET_SELECTOR));
  }

  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (e.key === "Escape") {
      if (state.view === "essay") travelToNode(state.activeEssay?.isProject ? "experiments" : "writing");
      else if (state.view === "resume") travelToNode("about");
      else if (state.view !== "home") travelToNode("home");
    } else if (e.key === "t" || e.key === "T") {
      const next = (THEME_PALETTES[state.theme] || THEME_PALETTES.light).nextTheme;
      setTheme(next, true);
    } else if (state.nativeReaderOpen && readerLayer) {
      if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        readerLayer.scrollBy({ top: 160, behavior: prefersReducedMotion ? "auto" : "smooth" });
      } else if (e.key === "k" || e.key === "K") {
        e.preventDefault();
        readerLayer.scrollBy({ top: -160, behavior: prefersReducedMotion ? "auto" : "smooth" });
      } else if (e.key === " ") {
        // Space belongs to the focused control (button/link), never to the page.
        if (isInteractiveTarget(e.target)) return;
        e.preventDefault();
        const page = Math.round(window.innerHeight * 0.74);
        readerLayer.scrollBy({ top: e.shiftKey ? -page : page, behavior: prefersReducedMotion ? "auto" : "smooth" });
      } else if (e.key === "]") {
        e.preventDefault();
        scrollToChapter(Math.min(currentHeadings.length - 1, activeChapterIdx + 1));
      } else if (e.key === "[") {
        e.preventDefault();
        scrollToChapter(Math.max(0, activeChapterIdx - 1));
      } else if (e.key === "+" || e.key === "=") {
        applyFontStep(state.fontStep + 1);
      } else if (e.key === "-") {
        applyFontStep(state.fontStep - 1);
      }
    } else if (e.key === "ArrowDown" || e.key === "j" || e.key === "J") {
      e.preventDefault();
      addScrollImpulse(240);
    } else if (e.key === "ArrowUp" || e.key === "k" || e.key === "K") {
      e.preventDefault();
      addScrollImpulse(-240);
    } else if (state.view === "home") {
      if (e.key === "1") travelToNode("writing");
      if (e.key === "2") travelToNode("experiments");
      if (e.key === "3") travelToNode("about");
    }
  });

  window.addEventListener("hashchange", () => {
    const targetId = resolveHashToNodeId(window.location.hash);
    if (targetId && targetId !== state.activeNodeId) {
      travelToNode(targetId, false, false);
    }
  });

  window.addEventListener("popstate", () => {
    const targetId = resolveHashToNodeId(window.location.hash);
    if (targetId && targetId !== state.activeNodeId) {
      travelToNode(targetId, true, false);
    }
  });

  function handleViewportResize() {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (webglOk && renderer) renderer.setSize(w, h);
    // Re-sync adaptive rig immediately on resize / portrait-landscape rotation
    const freshRig = getRigForView(state.view);
    state.dolly.toPos.copy(freshRig.pos);
    state.dolly.toTarget.copy(freshRig.target);
    state.dolly.toFov = freshRig.fov;
    state.dolly.toRoll = freshRig.rollDeg;
    if (state.dolly.progress >= 1) {
      smoothRigPos.copy(freshRig.pos);
      smoothRigTarget.copy(freshRig.target);
      smoothRigFov = freshRig.fov;
      smoothRigRoll = freshRig.rollDeg;
    }
    syncViewportMode();
    refreshCanvasRect();
  }
  window.addEventListener("resize", handleViewportResize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", handleViewportResize);
  }

  const initialNodeId = resolveHashToNodeId(window.location.hash);
  if (initialNodeId !== "home") {
    travelToNode(initialNodeId, true, false);
  } else {
    renderSlot(getActiveSlot(), true);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      state.fontsVersion += 1;
      essayLayoutCache.clear();
      if (!isMobileViewport()) getActiveSlot().dirty = true;
    });
  }

  syncViewportMode(true);
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
}
