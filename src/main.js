import "./style.css";
import * as THREE from "three";

// ================================
// Core balancing knobs
// ================================
// Tweak these values to rebalance stats and pressure per run.
const DIFFICULTY_PRESETS = {
  easy: {
    key: "easy",
    label: "Easy",
    calm: 65,
    lungs: 15,
    rivalNerve: 12,
    paranoiaRate: 0.7,
    falsePhraseChance: 0.15,
    glitchBoost: 0.7
  },
  normal: {
    key: "normal",
    label: "Normal",
    calm: 50,
    lungs: 12,
    rivalNerve: 14,
    paranoiaRate: 1,
    falsePhraseChance: 0.22,
    glitchBoost: 1
  },
  cruel: {
    key: "cruel",
    label: "Cruel",
    calm: 45,
    lungs: 10,
    rivalNerve: 17,
    paranoiaRate: 1.35,
    falsePhraseChance: 0.38,
    glitchBoost: 1.4
  }
};

const STORAGE_KEY = "last-cigarette-meta-v1";

const TEXT = {
  enemyLines: [
    "You lit it first.",
    "No. I remember it differently.",
    "Your hands are cleaner than mine.",
    "Smoke hides the shape of guilt.",
    "You already confessed once.",
    "That ash is pointing at you.",
    "One of us is only here because the other forgot.",
    "The camera likes you better when you lie.",
    "Pass it. Or admit why you won't.",
    "Parking lots are where people leave things behind."
  ],
  stareLines: [
    "His left eye follows the smoke too late.",
    "There is lipstick on the filter. Neither of you wear any.",
    "The ash bends toward him.",
    "He taps the metal whenever he lies.",
    "He never inhales. He only performs smoking.",
    "His reflection is a second behind.",
    "His shadow is sitting before he is.",
    "The smoke avoids his mouth.",
    "There are burn marks shaped like fingerprints.",
    "The cigarette smells like rain and old blood."
  ],
  smokeLines: [
    "The smoke enters like a confession.",
    "Your lungs accept the bargain.",
    "The ember brightens. Something notices.",
    "For three seconds, you feel innocent."
  ],
  breatheLines: [
    "You count four seconds in. Six seconds out.",
    "The parking lights stop screaming for a moment.",
    "Your hands remember being yours."
  ],
  lieLines: [
    "You say it with confidence. That makes it worse.",
    "The lie hangs between you like exhaust.",
    "He almost believes you. Or almost forgives you."
  ]
};

const ENDINGS = {
  accuseWin: "You name the lie. The room exhales.",
  nerveWin: "He breaks before the filter does.",
  panicLose: "You panic. He keeps smoking without a mouth.",
  lungsLose: "You breathe in. Nothing comes back.",
  dawnLose: "Dawn never reaches level -2.",
  filterAmbiguous: "The filter dies between your fingers. But now you know his name.",
  filterLose: "The last cigarette dies. So does your version of the story."
};

const app = document.querySelector("#app");
app.innerHTML = `
  <div id="game-root" class="p-low">
    <div id="scene-wrap"></div>

    <div id="vhs-overlay">
      <div class="scanlines"></div>
      <div class="noise"></div>
      <div class="vignette"></div>
      <div class="tear" id="screen-tear"></div>
    </div>

    <section id="menu-screen" class="screen">
      <div class="panel">
        <h1 class="title">LAST CIGARETTE</h1>
        <p class="subtitle">One cigarette. Two stories. One of them dies first.</p>

        <p class="label" style="margin-top:18px;">Difficulty</p>
        <div class="difficulty-row" id="difficulty-row">
          <button type="button" data-difficulty="easy">Easy</button>
          <button type="button" data-difficulty="normal" class="active">Normal</button>
          <button type="button" data-difficulty="cruel">Cruel</button>
        </div>

        <button id="start-btn" type="button" class="primary">Start</button>

        <div class="info-list">
          <span>Smoke to calm down, but destroy your lungs.</span>
          <span>Stare to find truth, but risk paranoia.</span>
          <span>Lie to break him, but lose yourself.</span>
          <span>Accuse only when you know enough.</span>
        </div>

        <p class="label" style="margin-top:16px;">Run Stats</p>
        <div class="meta-grid" id="meta-stats"></div>
      </div>
    </section>

    <section id="hud" class="screen hidden">
      <div class="hud-top">
        <div class="status-line">
          <div class="status-left">
            <span class="rec-dot"></span>
            <span>REC</span>
            <span>CAM 03</span>
            <span>PARKING LEVEL -2</span>
          </div>
          <div class="status-right">
            <span id="timestamp">00:00:00</span>
          </div>
        </div>
        <div class="turn-line">
          <div class="status-left">
            <span id="turn-label">TURN 1/20</span>
            <span id="difficulty-label">NORMAL</span>
          </div>
          <div class="status-right">
            <button id="mute-btn" type="button">Mute</button>
          </div>
        </div>
      </div>

      <div class="hud-main">
        <div class="stats-panel">
          <div class="stat-row" data-stat="calm">
            <span>Calm</span>
            <div class="bar"><div class="fill" data-fill="calm"></div></div>
            <span data-value="calm">50</span>
          </div>
          <div class="stat-row" data-stat="lungs">
            <span>Lungs</span>
            <div class="bar"><div class="fill" data-fill="lungs"></div></div>
            <span data-value="lungs">12</span>
          </div>
          <div class="stat-row" data-stat="truth">
            <span>Truth</span>
            <div class="bar"><div class="fill" data-fill="truth"></div></div>
            <span data-value="truth">0</span>
          </div>
          <div class="stat-row" data-stat="paranoia">
            <span>Paranoia</span>
            <div class="bar"><div class="fill" data-fill="paranoia"></div></div>
            <span data-value="paranoia">0</span>
          </div>
          <div class="stat-row" data-stat="rivalNerve">
            <span>Rival Nerve</span>
            <div class="bar"><div class="fill" data-fill="rivalNerve"></div></div>
            <span data-value="rivalNerve">14</span>
          </div>
          <div class="stat-row" data-stat="cigaretteLength">
            <span>Cigarette</span>
            <div class="bar"><div class="fill" data-fill="cigaretteLength"></div></div>
            <span data-value="cigaretteLength">100</span>
          </div>
        </div>

        <div class="actions-panel">
          <div class="action-wrap">
            <button class="action-btn" data-action="smoke">Smoke</button>
            <span class="action-hint">+calm, -lungs, +paranoia</span>
          </div>
          <div class="action-wrap">
            <button class="action-btn" data-action="pass">Pass</button>
            <span class="action-hint">avoid smoke, lose calm</span>
          </div>
          <div class="action-wrap">
            <button class="action-btn" data-action="stare">Stare</button>
            <span class="action-hint">gain truth, risk paranoia</span>
          </div>
          <div class="action-wrap">
            <button class="action-btn" data-action="lie">Lie</button>
            <span class="action-hint">damage nerve, risky</span>
          </div>
          <div class="action-wrap">
            <button class="action-btn" data-action="breathe">Breathe</button>
            <span class="action-hint">recover calm, enemy steadies</span>
          </div>
          <div class="action-wrap">
            <button class="action-btn" data-action="accuse">Accuse</button>
            <span class="action-hint">win at 8 truth, dangerous early</span>
          </div>
        </div>
      </div>

      <div class="log-panel">
        <div id="log"></div>
      </div>

      <div class="hud-bottom">
        <button id="restart-btn" type="button">Restart</button>
        <button id="back-menu-btn" type="button">Back To Menu</button>
      </div>
    </section>

    <section id="final-screen" class="screen hidden">
      <div class="panel">
        <h2 class="result-title" id="result-title">Outcome</h2>
        <p class="result-text" id="result-text"></p>

        <div class="summary-panel" id="result-summary"></div>

        <div class="menu-row">
          <button id="play-again-btn" type="button">Play Again</button>
          <button id="final-menu-btn" type="button">Back To Menu</button>
        </div>
      </div>
    </section>
  </div>
`;

const dom = {
  root: document.getElementById("game-root"),
  sceneWrap: document.getElementById("scene-wrap"),
  screenTear: document.getElementById("screen-tear"),
  menu: document.getElementById("menu-screen"),
  hud: document.getElementById("hud"),
  finalScreen: document.getElementById("final-screen"),
  startBtn: document.getElementById("start-btn"),
  difficultyRow: document.getElementById("difficulty-row"),
  metaStats: document.getElementById("meta-stats"),
  turnLabel: document.getElementById("turn-label"),
  difficultyLabel: document.getElementById("difficulty-label"),
  timestamp: document.getElementById("timestamp"),
  muteBtn: document.getElementById("mute-btn"),
  log: document.getElementById("log"),
  restartBtn: document.getElementById("restart-btn"),
  backMenuBtn: document.getElementById("back-menu-btn"),
  resultTitle: document.getElementById("result-title"),
  resultText: document.getElementById("result-text"),
  resultSummary: document.getElementById("result-summary"),
  playAgainBtn: document.getElementById("play-again-btn"),
  finalMenuBtn: document.getElementById("final-menu-btn"),
  actionButtons: [...document.querySelectorAll("[data-action]")],
  difficultyButtons: [...document.querySelectorAll("[data-difficulty]")],
  statValues: [...document.querySelectorAll("[data-value]")],
  statFills: [...document.querySelectorAll("[data-fill]")]
};

const BAR_MAX = {
  calm: 100,
  lungs: 15,
  truth: 10,
  paranoia: 10,
  rivalNerve: 20,
  cigaretteLength: 100
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

function chance(probability) {
  return Math.random() < probability;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function corruptText(text, intensity = 0.2) {
  const glyphs = ["#", "%", "*", "=", "?", "/", "_", "|", "~", "\\", "0", "X"];
  const chars = text.split("");
  const corruptChance = clamp(intensity, 0, 1) * 0.22;

  for (let i = 0; i < chars.length; i += 1) {
    if (chars[i] === " " || chars[i] === ".") {
      continue;
    }
    if (chance(corruptChance)) {
      chars[i] = pick(glyphs);
    }
  }

  if (chance(corruptChance * 1.8)) {
    chars.splice(randInt(0, chars.length), 0, pick(glyphs));
  }

  return chars.join("");
}

function loadMetaStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        runsPlayed: 0,
        wins: 0,
        losses: 0,
        bestTruth: 0,
        bestTurns: 0,
        lastEnding: "None"
      };
    }
    return JSON.parse(raw);
  } catch {
    return {
      runsPlayed: 0,
      wins: 0,
      losses: 0,
      bestTruth: 0,
      bestTurns: 0,
      lastEnding: "None"
    };
  }
}

function saveMetaStats(meta) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
}

let metaStats = loadMetaStats();

function renderMetaStats() {
  dom.metaStats.innerHTML = `
    <div class="meta-cell">Runs: <strong>${metaStats.runsPlayed}</strong></div>
    <div class="meta-cell">Wins: <strong>${metaStats.wins}</strong></div>
    <div class="meta-cell">Losses: <strong>${metaStats.losses}</strong></div>
    <div class="meta-cell">Best Truth: <strong>${metaStats.bestTruth}</strong></div>
    <div class="meta-cell">Best Turns: <strong>${metaStats.bestTurns}</strong></div>
    <div class="meta-cell">Last Ending: <strong>${metaStats.lastEnding}</strong></div>
  `;
}

renderMetaStats();

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambientGain = null;
    this.fxGain = null;
    this.muted = false;
    this.heartbeatClock = 0;
    this.glitchClock = 0;
    this.droneA = null;
    this.droneB = null;
    this.buzz = null;
    this.noiseSource = null;
    this.noiseFilter = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return;
    }

    this.ctx = new window.AudioContext();
    this.master = this.ctx.createGain();
    this.ambientGain = this.ctx.createGain();
    this.fxGain = this.ctx.createGain();

    this.master.gain.value = 0.55;
    this.ambientGain.gain.value = 0.22;
    this.fxGain.gain.value = 0.42;

    this.ambientGain.connect(this.master);
    this.fxGain.connect(this.master);
    this.master.connect(this.ctx.destination);

    this.startAmbience();
  }

  setMuted(value) {
    this.muted = value;
    if (this.master) {
      this.master.gain.setTargetAtTime(value ? 0 : 0.55, this.ctx.currentTime, 0.08);
    }
  }

  startAmbience() {
    const now = this.ctx.currentTime;

    this.droneA = this.ctx.createOscillator();
    this.droneA.type = "sine";
    this.droneA.frequency.value = 41;

    this.droneB = this.ctx.createOscillator();
    this.droneB.type = "triangle";
    this.droneB.frequency.value = 59;

    this.buzz = this.ctx.createOscillator();
    this.buzz.type = "sawtooth";
    this.buzz.frequency.value = 118;

    const buzzFilter = this.ctx.createBiquadFilter();
    buzzFilter.type = "lowpass";
    buzzFilter.frequency.value = 320;

    this.noiseSource = this.createLoopingNoiseSource();
    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = "bandpass";
    this.noiseFilter.frequency.value = 1020;
    this.noiseFilter.Q.value = 0.65;

    const droneGainA = this.ctx.createGain();
    const droneGainB = this.ctx.createGain();
    const buzzGain = this.ctx.createGain();
    const noiseGain = this.ctx.createGain();

    droneGainA.gain.value = 0.08;
    droneGainB.gain.value = 0.06;
    buzzGain.gain.value = 0.035;
    noiseGain.gain.value = 0.022;

    this.droneA.connect(droneGainA).connect(this.ambientGain);
    this.droneB.connect(droneGainB).connect(this.ambientGain);
    this.buzz.connect(buzzFilter).connect(buzzGain).connect(this.ambientGain);
    this.noiseSource.connect(this.noiseFilter).connect(noiseGain).connect(this.ambientGain);

    this.droneA.start(now);
    this.droneB.start(now);
    this.buzz.start(now);
    this.noiseSource.start(now);
  }

  createLoopingNoiseSource() {
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  quickTone(type, frequency, duration, gain = 0.08, slideTo = null) {
    if (!this.ctx) {
      return;
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g).connect(this.fxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst(duration = 0.15, gain = 0.08, bandpass = 1800) {
    if (!this.ctx) {
      return;
    }

    const now = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = bandpass;
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    g.gain.value = gain;

    src.connect(filter).connect(g).connect(this.fxGain);
    src.start(now);
  }

  uiClick() {
    this.quickTone("square", 780, 0.05, 0.03, 540);
  }

  inhale() {
    this.noiseBurst(0.23, 0.1, 1200);
    this.quickTone("triangle", 260, 0.16, 0.032, 190);
  }

  exhale() {
    this.noiseBurst(0.34, 0.12, 600);
  }

  metalHit() {
    this.quickTone("square", 168, 0.09, 0.09, 96);
    this.quickTone("triangle", 402, 0.06, 0.05, 320);
  }

  laugh() {
    this.quickTone("sawtooth", 180, 0.14, 0.06, 92);
    this.quickTone("triangle", 130, 0.23, 0.04, 71);
    this.noiseBurst(0.2, 0.04, 780);
  }

  vhsBeep() {
    this.quickTone("sine", 1120, 0.07, 0.028, 890);
  }

  glitchPulse() {
    this.noiseBurst(0.08, 0.11, rand(900, 3200));
  }

  breathe() {
    this.noiseBurst(0.2, 0.07, 740);
  }

  heartbeat() {
    this.quickTone("sine", 76, 0.08, 0.08, 68);
    this.quickTone("sine", 54, 0.1, 0.05, 46);
  }

  update(state, dt) {
    if (!this.ctx) {
      return;
    }

    const paranoiaN = clamp(state.paranoia / 10, 0, 1);
    const calmDanger = clamp((20 - state.calm) / 20, 0, 1);

    if (this.noiseFilter) {
      this.noiseFilter.frequency.setTargetAtTime(900 + paranoiaN * 1600, this.ctx.currentTime, 0.1);
    }

    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0.18 + paranoiaN * 0.08, this.ctx.currentTime, 0.25);
    }

    this.heartbeatClock += dt;
    if (calmDanger > 0.01) {
      const beatInterval = lerp(0.9, 0.45, calmDanger);
      if (this.heartbeatClock > beatInterval) {
        this.heartbeatClock = 0;
        this.heartbeat();
      }
    }

    this.glitchClock += dt;
    if (paranoiaN > 0.4 && this.glitchClock > lerp(3, 1.1, paranoiaN)) {
      this.glitchClock = 0;
      this.glitchPulse();
    }
  }
}

const audio = new AudioEngine();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050508);
scene.fog = new THREE.FogExp2(0x050508, 0.14);

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

dom.sceneWrap.appendChild(renderer.domElement);

const cameraRig = new THREE.Group();
cameraRig.position.set(0, 1.56, 2.45);
scene.add(cameraRig);

const camera = new THREE.PerspectiveCamera(47, 1, 0.1, 70);
cameraRig.add(camera);

const world = {
  floor: null,
  table: null,
  tableAnchor: new THREE.Object3D(),
  fluorescentLights: [],
  primaryLight: null,
  enemyRoot: null,
  enemyCore: null,
  enemyHead: null,
  enemyEyes: [],
  enemyRightArm: null,
  enemyHandAnchor: new THREE.Object3D(),
  enemyMouthAnchor: new THREE.Object3D(),
  playerHands: null,
  playerRightHand: null,
  playerRightGrip: new THREE.Object3D(),
  playerMouthAnchor: new THREE.Object3D(),
  cigarette: null,
  cigaretteBody: null,
  cigaretteFilter: null,
  cigaretteEmber: null,
  cigaretteAsh: null,
  cigaretteTip: new THREE.Object3D(),
  cigaretteLight: null,
  smokeParticles: []
};

scene.add(world.tableAnchor);

const tweens = [];

function tween(target, to, duration = 0.35, options = {}) {
  const from = {};
  const keys = Object.keys(to);

  keys.forEach((key) => {
    from[key] = target[key];
  });

  return new Promise((resolve) => {
    tweens.push({
      target,
      from,
      to,
      keys,
      duration,
      elapsed: 0,
      ease: options.ease ?? easeInOut,
      onUpdate: options.onUpdate,
      onComplete: options.onComplete,
      resolve
    });
  });
}

function updateTweens(dt) {
  for (let i = tweens.length - 1; i >= 0; i -= 1) {
    const t = tweens[i];
    t.elapsed += dt;
    const p = clamp(t.elapsed / t.duration, 0, 1);
    const k = t.ease(p);

    t.keys.forEach((key) => {
      t.target[key] = lerp(t.from[key], t.to[key], k);
    });

    if (t.onUpdate) {
      t.onUpdate(k);
    }

    if (p >= 1) {
      if (t.onComplete) {
        t.onComplete();
      }
      t.resolve();
      tweens.splice(i, 1);
    }
  }
}

function setRendererResolution(scale = 0.55) {
  const width = Math.max(320, Math.floor(window.innerWidth * scale));
  const height = Math.max(180, Math.floor(window.innerHeight * scale));

  renderer.setSize(width, height, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}

function makeFloorAndParking() {
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x13161a, roughness: 0.92, metalness: 0.08 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 38, 1, 1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  world.floor = floor;

  for (let i = -6; i <= 6; i += 2) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.001, 3.1),
      new THREE.MeshBasicMaterial({ color: 0x6f726f })
    );
    line.position.set(i, 0.002, 1.6 + (i % 4 === 0 ? 0.1 : -0.1));
    scene.add(line);
  }

  for (let row = 0; row < 2; row += 1) {
    for (let col = -3; col <= 3; col += 2) {
      const column = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 3.2, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.97, metalness: 0.03 })
      );
      column.castShadow = true;
      column.receiveShadow = true;
      column.position.set(col * 1.8, 1.6, row === 0 ? -3.2 : 4.8);
      scene.add(column);
    }
  }

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 16),
    new THREE.MeshStandardMaterial({ color: 0x0f1113, roughness: 0.9, metalness: 0.1 })
  );
  ceiling.position.set(0, 3.25, 0.5);
  ceiling.rotation.x = Math.PI / 2;
  scene.add(ceiling);

  const signMat = new THREE.MeshBasicMaterial({ color: 0x4a5752, transparent: true, opacity: 0.75 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.45), signMat);
  sign.position.set(-2.8, 1.8, -1.5);
  sign.rotation.y = 0.55;
  scene.add(sign);

  const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.4), signMat);
  sign2.position.set(3.2, 1.6, 2.8);
  sign2.rotation.y = -0.9;
  scene.add(sign2);

  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x1f2529,
    roughness: 0.15,
    metalness: 0.7,
    transparent: true,
    opacity: 0.5
  });

  const puddles = [
    { x: -1.2, z: 0.4, sx: 1.8, sz: 0.9 },
    { x: 1.7, z: 2.1, sx: 1.2, sz: 0.65 },
    { x: -2.3, z: -0.7, sx: 1.5, sz: 0.8 }
  ];

  puddles.forEach((p) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(p.sx, p.sz), puddleMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(p.x, 0.01, p.z);
    scene.add(mesh);
  });
}

function makeCars() {
  const carMat = new THREE.MeshStandardMaterial({ color: 0x0d1014, roughness: 0.94, metalness: 0.11 });
  const windshieldMat = new THREE.MeshStandardMaterial({ color: 0x1e252e, roughness: 0.55, metalness: 0.2 });

  const carPositions = [
    [-4.5, 3.9],
    [4.3, -3.1],
    [-5.2, -1.8],
    [4.9, 4.2],
    [0.1, -4.4]
  ];

  carPositions.forEach(([x, z]) => {
    const car = new THREE.Group();

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 3.8), carMat);
    body.castShadow = true;
    body.receiveShadow = true;
    body.position.y = 0.45;
    car.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 1.95), carMat);
    roof.position.set(0, 0.96, 0.1);
    roof.castShadow = true;
    car.add(roof);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.46, 0.08), windshieldMat);
    windshield.position.set(0, 0.96, 1.05);
    windshield.rotation.x = -0.34;
    car.add(windshield);

    car.position.set(x, 0, z);
    car.rotation.y = rand(-0.24, 0.24);
    scene.add(car);
  });
}

function makeLights() {
  const ambient = new THREE.AmbientLight(0x44505a, 0.34);
  scene.add(ambient);

  const topPositions = [
    [-3.6, 2.95, 1.0],
    [-1.1, 2.95, 1.1],
    [1.4, 2.95, 0.8],
    [3.9, 2.95, 1.15]
  ];

  topPositions.forEach((pos, index) => {
    const casing = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.08, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x6e7978, emissive: 0x39403f, emissiveIntensity: 0.5, roughness: 0.65 })
    );
    casing.position.set(pos[0], pos[1], pos[2]);
    scene.add(casing);

    const light = new THREE.PointLight(0xd0e9f3, 0.46, 8.2, 1.8);
    light.position.set(pos[0], pos[1] - 0.1, pos[2]);
    light.castShadow = index % 2 === 0;
    light.shadow.mapSize.set(512, 512);
    scene.add(light);

    world.fluorescentLights.push({
      mesh: casing,
      light,
      base: 0.42 + Math.random() * 0.18,
      phase: Math.random() * Math.PI * 2
    });
  });

  const primary = new THREE.SpotLight(0xf6d5b0, 1.35, 10, 0.63, 0.58, 2);
  primary.position.set(0, 2.5, 1.7);
  primary.target.position.set(0, 1.0, 1.05);
  primary.castShadow = true;
  primary.shadow.mapSize.set(1024, 1024);
  scene.add(primary);
  scene.add(primary.target);
  world.primaryLight = primary;

  const backLight = new THREE.PointLight(0x683a2a, 0.32, 7, 2);
  backLight.position.set(0, 1.4, -1.6);
  scene.add(backLight);
}

function makeTable() {
  const table = new THREE.Group();

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.2, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.67, metalness: 0.56 })
  );
  top.castShadow = true;
  top.receiveShadow = true;
  top.position.y = 0.94;
  table.add(top);

  for (let i = -1; i <= 1; i += 2) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 0.86, 6),
      new THREE.MeshStandardMaterial({ color: 0x1f2225, roughness: 0.85, metalness: 0.35 })
    );
    leg.position.set(i * 0.67, 0.45, i * 0.27);
    leg.castShadow = true;
    leg.receiveShadow = true;
    table.add(leg);
  }

  table.position.set(0, 0, 1.05);
  scene.add(table);
  world.table = table;
  world.tableAnchor.position.set(0, 1.08, 1.0);
}

function makeEnemy() {
  const enemyRoot = new THREE.Group();
  enemyRoot.position.set(0, 0, 0.02);
  scene.add(enemyRoot);
  world.enemyRoot = enemyRoot;

  const chair = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.25, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.95, metalness: 0.1 })
  );
  chair.position.set(0, 0.35, -0.05);
  chair.castShadow = true;
  chair.receiveShadow = true;
  enemyRoot.add(chair);

  const core = new THREE.Group();
  enemyRoot.add(core);
  world.enemyCore = core;

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.9, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.9, metalness: 0.14 })
  );
  torso.position.set(0, 1.0, 0.0);
  torso.castShadow = true;
  core.add(torso);

  const neck = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.12, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x191c21, roughness: 0.7, metalness: 0.1 })
  );
  neck.position.set(0, 1.45, 0.09);
  core.add(neck);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x252224, roughness: 0.67, metalness: 0.05 })
  );
  head.position.set(0, 1.64, 0.13);
  head.castShadow = true;
  core.add(head);
  world.enemyHead = head;

  const hood = new THREE.Mesh(
    new THREE.ConeGeometry(0.33, 0.5, 6),
    new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.95, metalness: 0.05 })
  );
  hood.position.set(0, 1.71, 0.06);
  hood.rotation.x = Math.PI;
  core.add(hood);

  const eyeMatRed = new THREE.MeshStandardMaterial({ color: 0x622a2a, emissive: 0xa13636, emissiveIntensity: 1.4 });
  const eyeMatWhite = new THREE.MeshStandardMaterial({ color: 0x9f9da4, emissive: 0xffffff, emissiveIntensity: 0.8 });

  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), eyeMatRed);
  leftEye.position.set(-0.08, 1.64, 0.34);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), eyeMatWhite);
  rightEye.position.set(0.08, 1.63, 0.34);

  core.add(leftEye);
  core.add(rightEye);
  world.enemyEyes.push(leftEye, rightEye);

  const leftArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.64, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x12151b, roughness: 0.85, metalness: 0.11 })
  );
  leftArm.position.set(-0.42, 1.02, 0.09);
  leftArm.rotation.z = 0.25;
  leftArm.castShadow = true;
  core.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.17, 0.1);
  core.add(rightArm);
  world.enemyRightArm = rightArm;

  const upperArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.42, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.83, metalness: 0.14 })
  );
  upperArm.position.set(0, -0.2, 0);
  upperArm.castShadow = true;
  rightArm.add(upperArm);

  const forearm = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.36, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x171a20, roughness: 0.81, metalness: 0.15 })
  );
  forearm.position.set(0, -0.55, 0.02);
  forearm.castShadow = true;
  rightArm.add(forearm);

  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x2f2825, roughness: 0.75, metalness: 0.12 })
  );
  hand.position.set(0, -0.74, 0.06);
  hand.castShadow = true;
  rightArm.add(hand);

  world.enemyHandAnchor.position.set(0, -0.77, 0.14);
  rightArm.add(world.enemyHandAnchor);

  world.enemyMouthAnchor.position.set(0, -0.01, 0.27);
  head.add(world.enemyMouthAnchor);
}

function makePlayerHands() {
  const hands = new THREE.Group();
  camera.add(hands);
  hands.position.set(0, -0.05, -0.03);
  world.playerHands = hands;

  const leftHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.11, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x1f242a, roughness: 0.86, metalness: 0.1 })
  );
  leftHand.position.set(-0.33, -0.29, -0.63);
  leftHand.rotation.set(-0.35, 0.3, -0.2);
  hands.add(leftHand);

  const rightHand = new THREE.Group();
  rightHand.position.set(0.29, -0.29, -0.63);
  rightHand.rotation.set(-0.36, -0.23, 0.42);
  hands.add(rightHand);
  world.playerRightHand = rightHand;

  const palm = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.11, 0.31),
    new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.84, metalness: 0.1 })
  );
  rightHand.add(palm);

  const finger = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.07, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x20252c, roughness: 0.86, metalness: 0.07 })
  );
  finger.position.set(0.05, -0.05, -0.13);
  finger.rotation.x = -0.24;
  rightHand.add(finger);

  world.playerRightGrip.position.set(0.04, 0, -0.14);
  rightHand.add(world.playerRightGrip);

  world.playerMouthAnchor.position.set(0.05, -0.06, -0.3);
  camera.add(world.playerMouthAnchor);
}

function createSmokeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  const gradient = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  gradient.addColorStop(0, "rgba(255,255,255,0.9)");
  gradient.addColorStop(0.35, "rgba(220,220,220,0.42)");
  gradient.addColorStop(1, "rgba(180,180,180,0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const smokeTexture = createSmokeTexture();

function spawnSmoke(worldPos, amount = 8, scale = 1) {
  for (let i = 0; i < amount; i += 1) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTexture,
      color: new THREE.Color(0xc8cbcf),
      transparent: true,
      opacity: rand(0.2, 0.45),
      depthWrite: false
    });

    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(worldPos);
    sprite.position.x += rand(-0.04, 0.04);
    sprite.position.y += rand(0, 0.06);
    sprite.position.z += rand(-0.04, 0.04);

    const size = rand(0.05, 0.14) * scale;
    sprite.scale.set(size, size, size);
    scene.add(sprite);

    world.smokeParticles.push({
      sprite,
      velocity: new THREE.Vector3(rand(-0.04, 0.04), rand(0.13, 0.28) * scale, rand(-0.02, 0.02)),
      life: rand(0.4, 1),
      maxLife: rand(0.4, 1),
      spin: rand(-1.2, 1.2)
    });
  }
}

function updateSmoke(dt) {
  for (let i = world.smokeParticles.length - 1; i >= 0; i -= 1) {
    const p = world.smokeParticles[i];
    p.life -= dt;

    if (p.life <= 0) {
      scene.remove(p.sprite);
      p.sprite.material.dispose();
      world.smokeParticles.splice(i, 1);
      continue;
    }

    const n = p.life / p.maxLife;
    p.sprite.material.opacity = 0.36 * n;
    p.sprite.position.addScaledVector(p.velocity, dt);
    const factor = 1 + dt * 0.8;
    p.sprite.scale.multiplyScalar(factor);
    p.sprite.material.rotation += p.spin * dt;
  }
}

function makeCigarette() {
  const cigarette = new THREE.Group();
  scene.add(cigarette);

  const filter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.1, 6),
    new THREE.MeshStandardMaterial({ color: 0x9e7c5f, roughness: 0.84, metalness: 0.04 })
  );
  filter.rotation.z = Math.PI / 2;
  filter.position.x = -0.11;
  cigarette.add(filter);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.22, 6),
    new THREE.MeshStandardMaterial({ color: 0xcac8bf, roughness: 0.95, metalness: 0 })
  );
  body.rotation.z = Math.PI / 2;
  body.position.x = 0.05;
  cigarette.add(body);

  const ash = new THREE.Mesh(
    new THREE.ConeGeometry(0.012, 0.03, 6),
    new THREE.MeshStandardMaterial({ color: 0x9d9c9a, roughness: 0.96, metalness: 0.03 })
  );
  ash.rotation.z = -Math.PI / 2;
  ash.position.x = 0.16;
  cigarette.add(ash);

  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 6, 5),
    new THREE.MeshStandardMaterial({
      color: 0xff7d2d,
      emissive: 0xff5a15,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.1
    })
  );
  ember.position.x = 0.163;
  cigarette.add(ember);

  const emberLight = new THREE.PointLight(0xff8b34, 0.7, 1.2, 2);
  emberLight.position.x = 0.16;
  cigarette.add(emberLight);

  world.cigaretteTip.position.set(0.17, 0, 0);
  cigarette.add(world.cigaretteTip);

  cigarette.position.copy(world.tableAnchor.position);

  world.cigarette = cigarette;
  world.cigaretteBody = body;
  world.cigaretteFilter = filter;
  world.cigaretteEmber = ember;
  world.cigaretteAsh = ash;
  world.cigaretteLight = emberLight;
}

makeFloorAndParking();
makeCars();
makeLights();
makeTable();
makeEnemy();
makePlayerHands();
makeCigarette();

const state = {
  phase: "menu",
  selectedDifficulty: "normal",
  difficulty: DIFFICULTY_PRESETS.normal,
  calm: 50,
  lungs: 12,
  truth: 0,
  paranoia: 0,
  rivalNerve: 14,
  cigaretteLength: 100,
  ash: 0,
  turn: 1,
  maxTurns: 20,
  gameOver: false,
  actionLocked: false,
  pendingPass: false,
  tapeStart: new Date("1998-10-24T23:49:10"),
  runElapsed: 0,
  fakeStatsTimer: 0,
  fakeStats: {},
  screenTearTimer: 0,
  cameraLookTarget: new THREE.Vector2(0, 0),
  cameraLook: new THREE.Vector2(0, 0),
  cameraShake: 0,
  cameraZoom: 0,
  cameraBreathImpulse: 0,
  damageFlash: 0,
  enemyLean: 0,
  enemyTalkJitter: 0,
  enemyHoldStill: 0,
  enemyArmPose: "idle",
  enemyJumpTimer: 0,
  cigaretteMode: "table",
  cigaretteAnimating: false,
  emberBoost: 0,
  renderScale: 0.55,
  turnStartedAt: 0
};

const LOOK_LIMIT = { x: 0.2, y: 0.12 };
const PLAYER_HAND_POSES = {
  idle: {
    px: 0.29,
    py: -0.29,
    pz: -0.63,
    rx: -0.36,
    ry: -0.23,
    rz: 0.42
  },
  reach: {
    px: 0.16,
    py: -0.21,
    pz: -0.5,
    rx: -0.42,
    ry: -0.4,
    rz: 0.35
  },
  mouth: {
    px: 0.06,
    py: -0.1,
    pz: -0.33,
    rx: -0.62,
    ry: -0.2,
    rz: 0.28
  },
  pass: {
    px: 0.05,
    py: -0.22,
    pz: -0.49,
    rx: -0.2,
    ry: -0.12,
    rz: 0.08
  }
};

const ENEMY_ARM_POSES = {
  idle: { x: -0.1, z: -0.13 },
  reach: { x: -0.48, z: -0.5 },
  mouth: { x: -0.74, z: -0.82 },
  tap: { x: -0.3, z: -0.47 }
};

const CIGARETTE_MODE_OFFSETS = {
  table: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.2, 0.15)),
  player: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, -0.1, 1.4)),
  playerMouth: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0.08, 1.36)),
  enemy: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.22, 0.2, -1.05)),
  enemyMouth: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0.1, -0.75))
};

function getAnchorForMode(mode) {
  switch (mode) {
    case "player":
      return world.playerRightGrip;
    case "playerMouth":
      return world.playerMouthAnchor;
    case "enemy":
      return world.enemyHandAnchor;
    case "enemyMouth":
      return world.enemyMouthAnchor;
    case "table":
    default:
      return world.tableAnchor;
  }
}

function getAnchorWorldPosition(mode) {
  const anchor = getAnchorForMode(mode);
  const pos = new THREE.Vector3();
  anchor.getWorldPosition(pos);
  return pos;
}

function movePlayerHand(poseName, duration = 0.24) {
  const pose = PLAYER_HAND_POSES[poseName];
  if (!pose || !world.playerRightHand) {
    return Promise.resolve();
  }

  const hand = world.playerRightHand;
  return Promise.all([
    tween(hand.position, { x: pose.px, y: pose.py, z: pose.pz }, duration),
    tween(hand.rotation, { x: pose.rx, y: pose.ry, z: pose.rz }, duration)
  ]);
}

async function setEnemyArmPose(poseName, duration = 0.22) {
  const pose = ENEMY_ARM_POSES[poseName];
  if (!pose || !world.enemyRightArm) {
    return;
  }
  state.enemyArmPose = poseName;
  await tween(world.enemyRightArm.rotation, { x: pose.x, z: pose.z }, duration);
}

async function animateCigaretteTo(mode, duration = 0.28) {
  state.cigaretteAnimating = true;
  const target = getAnchorWorldPosition(mode);

  await tween(world.cigarette.position, { x: target.x, y: target.y, z: target.z }, duration, {
    onUpdate: () => {
      state.emberBoost = Math.max(state.emberBoost, 0.25);
    }
  });

  state.cigaretteMode = mode;
  state.cigaretteAnimating = false;
}

function setCigaretteMode(mode) {
  state.cigaretteMode = mode;
}

const TRACKED_STATS = ["calm", "lungs", "truth", "paranoia", "rivalNerve", "cigaretteLength"];
const TRACKED_STAT_LABEL = {
  calm: "Calm",
  lungs: "Lungs",
  truth: "Truth",
  paranoia: "Paranoia",
  rivalNerve: "Rival Nerve",
  cigaretteLength: "Cigarette"
};

function snapshotTrackedStats() {
  return {
    calm: state.calm,
    lungs: state.lungs,
    truth: state.truth,
    paranoia: state.paranoia,
    rivalNerve: state.rivalNerve,
    cigaretteLength: state.cigaretteLength
  };
}

function formatSignedDelta(delta) {
  const rounded = Math.abs(delta) < 1 ? Math.round(delta * 10) / 10 : Math.round(delta);
  if (Math.abs(rounded) < 0.05) {
    return null;
  }
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return `${safe > 0 ? "+" : ""}${safe}`;
}

function logStatDelta(prefix, before, after, type = "delta") {
  const chunks = [];

  TRACKED_STATS.forEach((key) => {
    const delta = (after[key] ?? 0) - (before[key] ?? 0);
    const signed = formatSignedDelta(delta);
    if (signed) {
      chunks.push(`${TRACKED_STAT_LABEL[key]} ${signed}`);
    }
  });

  if (chunks.length === 0) {
    return;
  }

  addLog(`${prefix}: ${chunks.join(" | ")}`, type);
}

function addLog(rawText, type = "system") {
  const intensity = clamp((state.paranoia - 2) / 8, 0, 1) * state.difficulty.glitchBoost;
  const text = intensity > 0.08 && chance(0.65) ? corruptText(rawText, intensity) : rawText;

  const line = document.createElement("div");
  line.className = `log-line ${type}`;
  line.textContent = text;
  dom.log.appendChild(line);
  const panel = dom.log.parentElement;
  if (panel) {
    panel.scrollTop = panel.scrollHeight;
  }

  while (dom.log.children.length > 24) {
    dom.log.removeChild(dom.log.firstChild);
  }
}

function applyParanoia(delta) {
  state.paranoia = clamp(state.paranoia + delta * state.difficulty.paranoiaRate, 0, 10);
}

function flashDamage() {
  dom.root.classList.remove("flash-damage");
  void dom.root.offsetWidth;
  dom.root.classList.add("flash-damage");
}

function updateDifficultyButtons() {
  dom.difficultyButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.difficulty === state.selectedDifficulty);
  });
}

function updateHud() {
  const display = {
    calm: Math.round(state.calm),
    lungs: Math.round(state.lungs),
    truth: Math.round(state.truth),
    paranoia: Math.round(state.paranoia),
    rivalNerve: Math.round(state.rivalNerve),
    cigaretteLength: Math.round(state.cigaretteLength)
  };

  if (state.fakeStatsTimer > 0) {
    Object.keys(state.fakeStats).forEach((key) => {
      display[key] = state.fakeStats[key];
    });
  }

  dom.turnLabel.textContent = `TURN ${state.turn}/${state.maxTurns}`;
  dom.difficultyLabel.textContent = state.difficulty.label.toUpperCase();

  dom.statValues.forEach((node) => {
    const key = node.dataset.value;
    node.textContent = `${display[key] ?? 0}`;
  });

  dom.statFills.forEach((fill) => {
    const key = fill.dataset.fill;
    const max = key === "lungs" ? state.difficulty.lungs : BAR_MAX[key] ?? 100;
    const value = clamp(display[key] ?? 0, 0, max);
    fill.style.width = `${(value / max) * 100}%`;

    fill.classList.remove("danger", "warn");
    if (key === "calm" && value < 30) {
      fill.classList.add("danger");
    } else if (key === "lungs" && value < 4) {
      fill.classList.add("danger");
    } else if (key === "paranoia" && value >= 6) {
      fill.classList.add("warn");
    }
  });
}

function updateTimestamp() {
  const fake = new Date(state.tapeStart.getTime() + state.runElapsed * 1000);
  const hh = String(fake.getHours()).padStart(2, "0");
  const mm = String(fake.getMinutes()).padStart(2, "0");
  const ss = String(fake.getSeconds()).padStart(2, "0");
  dom.timestamp.textContent = `${hh}:${mm}:${ss}`;
}

function setScreen(mode) {
  dom.menu.classList.toggle("hidden", mode !== "menu");
  dom.hud.classList.toggle("hidden", mode !== "game");
  dom.finalScreen.classList.toggle("hidden", mode !== "final");
}

function enableActions(enabled) {
  dom.actionButtons.forEach((button) => {
    button.disabled = !enabled;
  });
}

function prepareRun(difficultyKey) {
  const difficulty = DIFFICULTY_PRESETS[difficultyKey] ?? DIFFICULTY_PRESETS.normal;
  state.selectedDifficulty = difficulty.key;
  state.difficulty = difficulty;

  state.calm = difficulty.calm;
  state.lungs = difficulty.lungs;
  state.truth = 0;
  state.paranoia = 0;
  state.rivalNerve = difficulty.rivalNerve;
  state.cigaretteLength = 100;
  state.ash = 0;
  state.turn = 1;
  state.maxTurns = 20;
  state.gameOver = false;
  state.actionLocked = false;
  state.pendingPass = false;
  state.runElapsed = 0;
  state.fakeStatsTimer = 0;
  state.fakeStats = {};
  state.cameraShake = 0;
  state.cameraZoom = 0;
  state.cameraBreathImpulse = 0;
  state.enemyLean = 0;
  state.enemyTalkJitter = 0;
  state.enemyHoldStill = 0;
  state.enemyJumpTimer = 0;
  state.emberBoost = 0;
  state.cigaretteMode = "table";
  state.cigaretteAnimating = false;
  state.turnStartedAt = 0;

  dom.log.innerHTML = "";

  world.cigarette.position.copy(world.tableAnchor.position);
  world.cigarette.rotation.set(0, 0.2, 0.1);
  movePlayerHand("idle", 0.05);
  setEnemyArmPose("idle", 0.05);

  setCigaretteMode("table");

  addLog("A fluorescent tube hums above both of you.", "system");
  addLog(`Difficulty set to ${difficulty.label}.`, "system");
  addLog(`He stares through the smoke. "${pick(TEXT.enemyLines)}"`, "enemy");

  updateHud();
}

function startGame() {
  audio.ensure();
  audio.vhsBeep();

  prepareRun(state.selectedDifficulty);
  state.phase = "game";
  setScreen("game");
  enableActions(true);
}

function backToMenu() {
  state.phase = "menu";
  state.actionLocked = false;
  setScreen("menu");
  enableActions(false);
  renderMetaStats();
}

function recordEnding(type, text) {
  metaStats.runsPlayed += 1;
  if (type === "win") {
    metaStats.wins += 1;
  }
  if (type === "loss") {
    metaStats.losses += 1;
  }

  metaStats.bestTruth = Math.max(metaStats.bestTruth, Math.round(state.truth));
  metaStats.bestTurns = Math.max(metaStats.bestTurns, Math.max(1, state.turn - 1));
  metaStats.lastEnding = text;

  saveMetaStats(metaStats);
  renderMetaStats();
}

function showFinal(type, text) {
  state.phase = "final";
  state.gameOver = true;
  state.actionLocked = false;

  let title = "DEFEAT";
  if (type === "win") {
    title = "VICTORY";
  }
  if (type === "ambiguous") {
    title = "AMBIGUOUS";
  }

  dom.resultTitle.textContent = title;
  dom.resultText.textContent = text;

  const summary = {
    turns: Math.max(1, state.turn - 1),
    truth: Math.round(state.truth),
    paranoia: Math.round(state.paranoia),
    lungs: Math.round(state.lungs),
    cigarette: Math.round(state.cigaretteLength)
  };

  dom.resultSummary.innerHTML = `
    <div>Turns Survived: <strong>${summary.turns}</strong></div>
    <div>Truth Found: <strong>${summary.truth}</strong></div>
    <div>Paranoia: <strong>${summary.paranoia}</strong></div>
    <div>Lungs Left: <strong>${summary.lungs}</strong></div>
    <div>Cigarette Left: <strong>${summary.cigarette}</strong></div>
  `;

  setScreen("final");
  recordEnding(type, text);
  audio.vhsBeep();
}

function maybeCorruptEnemyLine(line) {
  if (chance(state.difficulty.falsePhraseChance + state.paranoia * 0.02)) {
    return corruptText(line, 0.35 + state.paranoia * 0.04);
  }
  return line;
}

function makeFakeStats() {
  state.fakeStats = {
    calm: clamp(Math.round(state.calm + rand(-16, 10)), 0, 100),
    lungs: clamp(Math.round(state.lungs + rand(-3, 2)), 0, state.difficulty.lungs),
    truth: clamp(Math.round(state.truth + rand(-2, 2)), 0, 10),
    paranoia: clamp(Math.round(state.paranoia + rand(-2, 3)), 0, 10),
    rivalNerve: clamp(Math.round(state.rivalNerve + rand(-3, 3)), 0, 20),
    cigaretteLength: clamp(Math.round(state.cigaretteLength + rand(-10, 8)), 0, 100)
  };
  state.fakeStatsTimer = 0.5;
}

function checkOutcome() {
  if (state.gameOver) {
    return true;
  }

  if (state.rivalNerve <= 0) {
    showFinal("win", ENDINGS.nerveWin);
    return true;
  }

  if (state.calm <= 0) {
    showFinal("loss", ENDINGS.panicLose);
    return true;
  }

  if (state.lungs <= 0) {
    showFinal("loss", ENDINGS.lungsLose);
    return true;
  }

  if (state.cigaretteLength <= 0) {
    if (state.truth >= 6) {
      showFinal("ambiguous", ENDINGS.filterAmbiguous);
    } else {
      showFinal("loss", ENDINGS.filterLose);
    }
    return true;
  }

  if (state.turn > state.maxTurns) {
    showFinal("loss", ENDINGS.dawnLose);
    return true;
  }

  return false;
}

async function actionSmoke() {
  state.actionLocked = true;
  enableActions(false);

  state.calm += 15;
  state.lungs -= 1;
  applyParanoia(1);
  state.cigaretteLength -= randInt(8, 14);
  state.ash += randInt(5, 9);

  if (chance(0.3)) {
    state.rivalNerve -= 1;
  }

  addLog(pick(TEXT.smokeLines));

  await movePlayerHand("reach", 0.24);
  setCigaretteMode("player");
  await animateCigaretteTo("player", 0.18);
  await movePlayerHand("mouth", 0.25);
  await animateCigaretteTo("playerMouth", 0.2);

  state.emberBoost = 1.4;
  state.cameraBreathImpulse = 0.75;
  audio.inhale();

  const tipPos = new THREE.Vector3();
  world.cigaretteTip.getWorldPosition(tipPos);
  spawnSmoke(tipPos, 10, 1.2);

  await wait(220);
  audio.exhale();
  const exhalePos = new THREE.Vector3(0, 1.54, 2.08);
  spawnSmoke(exhalePos, 12, 1.5);

  await movePlayerHand("idle", 0.28);
  setCigaretteMode("table");
  await animateCigaretteTo("table", 0.2);

  state.actionLocked = false;
}

async function actionPass() {
  state.actionLocked = true;
  enableActions(false);

  state.calm -= 8;
  applyParanoia(0.7);
  state.pendingPass = true;
  addLog("You slide the cigarette over cold metal.");

  await movePlayerHand("reach", 0.2);
  setCigaretteMode("player");
  await animateCigaretteTo("player", 0.16);
  await movePlayerHand("pass", 0.26);

  setCigaretteMode("table");
  await animateCigaretteTo("table", 0.2);

  await movePlayerHand("idle", 0.22);

  state.actionLocked = false;
}

async function actionStare() {
  state.actionLocked = true;
  enableActions(false);

  state.calm -= 4;
  state.cameraZoom = Math.max(state.cameraZoom, 0.75);

  if (chance(0.6)) {
    state.truth += 1;
    addLog(pick(TEXT.stareLines));
  } else {
    addLog("His stare stays unreadable.");
  }

  if (chance(0.25)) {
    applyParanoia(1);
  }

  state.enemyTalkJitter = 0.7;
  state.enemyLean = Math.max(state.enemyLean, 0.4);
  addLog(`He answers without blinking. "${maybeCorruptEnemyLine(pick(TEXT.enemyLines))}"`, "enemy");

  await wait(320);
  state.actionLocked = false;
}

async function actionLie() {
  state.actionLocked = true;
  enableActions(false);

  const successChance = state.paranoia < 5 ? 0.5 : 0.3;
  const success = chance(successChance);

  addLog(pick(TEXT.lieLines));
  state.cameraShake = Math.max(state.cameraShake, 0.8);

  if (success) {
    state.rivalNerve -= 2;
    state.enemyHoldStill = 0.5;
    addLog("He flinches. Just once.", "enemy");
  } else {
    state.calm -= 10;
    applyParanoia(1.3);
    flashDamage();
    audio.glitchPulse();
    dom.screenTear.style.opacity = "0.55";
    setTimeout(() => {
      dom.screenTear.style.opacity = "0";
    }, 90);
    addLog("The lie shatters before it lands.", "enemy");
  }

  addLog(`"${maybeCorruptEnemyLine(pick(TEXT.enemyLines))}"`, "enemy");

  await wait(380);
  state.actionLocked = false;
}

async function actionBreathe() {
  state.actionLocked = true;
  enableActions(false);

  state.calm += 8;
  applyParanoia(-1);
  state.rivalNerve += 1;

  state.cameraBreathImpulse = -0.45;
  audio.breathe();
  addLog(pick(TEXT.breatheLines));

  await wait(260);
  state.actionLocked = false;
}

async function actionAccuse() {
  state.actionLocked = true;
  enableActions(false);

  state.cameraZoom = 1.8;
  state.cameraShake = 1.2;
  state.enemyLean = 1;

  audio.glitchPulse();
  audio.vhsBeep();

  dom.screenTear.style.opacity = "0.75";
  dom.screenTear.style.transform = `translateY(${rand(-5, 5)}%)`;
  setTimeout(() => {
    dom.screenTear.style.opacity = "0";
  }, 120);

  if (state.truth >= 8) {
    addLog("You finally say his name.", "system");
    showFinal("win", ENDINGS.accuseWin);
    return;
  }

  state.calm -= 12;
  applyParanoia(2);
  audio.laugh();
  addLog("He laughs. Something else laughs with him.", "enemy");

  await wait(380);
  state.actionLocked = false;
}

async function enemyActionSmoke() {
  addLog(`He takes it. "${maybeCorruptEnemyLine(pick(TEXT.enemyLines))}"`, "enemy");

  await setEnemyArmPose("reach", 0.2);
  setCigaretteMode("enemy");
  await animateCigaretteTo("enemy", 0.18);

  state.enemyLean = Math.max(state.enemyLean, 0.62);
  await setEnemyArmPose("mouth", 0.2);
  await animateCigaretteTo("enemyMouth", 0.2);

  state.emberBoost = 1.3;
  applyParanoia(0.9);
  const mouth = new THREE.Vector3();
  world.enemyMouthAnchor.getWorldPosition(mouth);
  spawnSmoke(mouth, 9, 1.1);
  audio.exhale();

  if (state.pendingPass || chance(0.45)) {
    state.truth += 1;
    addLog(pick(TEXT.stareLines));
  }

  await wait(180);
  await setEnemyArmPose("idle", 0.22);
  setCigaretteMode("table");
  await animateCigaretteTo("table", 0.18);
}

async function enemyActionLie() {
  state.enemyHoldStill = 0.65;
  applyParanoia(1);
  state.calm -= 2;
  addLog(`He says it flat. "${maybeCorruptEnemyLine(pick(TEXT.enemyLines))}"`, "enemy");
  await wait(260);
}

async function enemyActionTap() {
  await setEnemyArmPose("tap", 0.13);
  audio.metalHit();
  state.calm -= 3;
  applyParanoia(0.6);
  addLog("His knuckles tap the table. Once. Twice.", "enemy");
  await wait(90);
  await setEnemyArmPose("idle", 0.18);
}

async function enemyActionSilence() {
  state.enemyHoldStill = 0.95;
  state.calm -= 2;
  addLog("He goes still for too long.", "enemy");
  await wait(330);
}

async function enemyActionLook() {
  state.enemyLean = Math.max(state.enemyLean, 0.34);
  addLog(`"${maybeCorruptEnemyLine(pick(TEXT.enemyLines))}"`, "enemy");
  await wait(220);
}

async function enemyTurn() {
  const actions = [];

  if (state.pendingPass) {
    actions.push("smoke", "smoke", "smoke", "tap", "lie");
  } else {
    actions.push("look", "smoke", "lie", "silence", "tap");
    if (state.difficulty.key === "cruel") {
      actions.push("lie", "tap");
    }
  }

  const action = pick(actions);
  state.pendingPass = false;

  switch (action) {
    case "smoke":
      await enemyActionSmoke();
      break;
    case "lie":
      await enemyActionLie();
      break;
    case "tap":
      await enemyActionTap();
      break;
    case "silence":
      await enemyActionSilence();
      break;
    case "look":
    default:
      await enemyActionLook();
      break;
  }

  return action;
}

async function endTurn() {
  const passiveBefore = snapshotTrackedStats();

  // Passive burn after each turn.
  state.cigaretteLength -= randInt(2, 4);
  state.ash += randInt(2, 4);
  state.calm -= 2;
  logStatDelta("Time passes", passiveBefore, snapshotTrackedStats(), "delta");

  if (state.paranoia >= 6 && chance(0.35)) {
    makeFakeStats();
  }

  if (checkOutcome()) {
    return;
  }

  const enemyBefore = snapshotTrackedStats();
  const enemyAction = await enemyTurn();
  const enemyActionLabel = {
    smoke: "He smokes",
    lie: "He lies",
    tap: "He taps the table",
    silence: "He goes silent",
    look: "He watches"
  };
  logStatDelta(enemyActionLabel[enemyAction] ?? "He shifts", enemyBefore, snapshotTrackedStats(), "enemy");

  if (checkOutcome()) {
    return;
  }

  state.turn += 1;
  checkOutcome();
}

async function performAction(actionKey) {
  if (state.phase !== "game" || state.actionLocked || state.gameOver) {
    return;
  }

  audio.ensure();
  audio.uiClick();
  const playerBefore = snapshotTrackedStats();

  switch (actionKey) {
    case "smoke":
      await actionSmoke();
      break;
    case "pass":
      await actionPass();
      break;
    case "stare":
      await actionStare();
      break;
    case "lie":
      await actionLie();
      break;
    case "breathe":
      await actionBreathe();
      break;
    case "accuse":
      await actionAccuse();
      break;
    default:
      return;
  }

  const playerActionLabel = {
    smoke: "You smoke",
    pass: "You pass it",
    stare: "You stare",
    lie: "You lie",
    breathe: "You breathe",
    accuse: "You accuse"
  };
  logStatDelta(playerActionLabel[actionKey] ?? "You act", playerBefore, snapshotTrackedStats(), "delta");

  if (checkOutcome()) {
    updateHud();
    return;
  }

  await endTurn();
  updateHud();

  if (!state.gameOver && state.phase === "game") {
    enableActions(true);
  }
}

function applyParanoiaVisualTier() {
  dom.root.classList.remove("p-low", "p-mid", "p-high", "p-max");

  if (state.paranoia >= 9) {
    dom.root.classList.add("p-max");
  } else if (state.paranoia >= 6) {
    dom.root.classList.add("p-high");
  } else if (state.paranoia >= 3) {
    dom.root.classList.add("p-mid");
  } else {
    dom.root.classList.add("p-low");
  }
}

function updateCigaretteVisual() {
  const burn = clamp(state.cigaretteLength / 100, 0, 1);
  const bodyLength = Math.max(0.03, 0.22 * burn);
  const bodyScale = bodyLength / 0.22;

  world.cigaretteBody.scale.y = bodyScale;
  world.cigaretteBody.position.x = -0.06 + bodyLength * 0.5;

  const tipX = -0.06 + bodyLength + 0.01;
  world.cigaretteEmber.position.x = tipX;
  world.cigaretteLight.position.x = tipX;
  world.cigaretteTip.position.x = tipX + 0.004;

  const ashLength = clamp(state.ash / 100, 0, 1) * 0.055;
  world.cigaretteAsh.scale.y = clamp(0.5 + ashLength * 12, 0.5, 1.7);
  world.cigaretteAsh.position.x = tipX + 0.008;

  const emberIntensity = 0.8 + state.emberBoost * 0.85 + (1 - burn) * 0.45;
  world.cigaretteEmber.material.emissiveIntensity = emberIntensity;
  world.cigaretteLight.intensity = 0.62 + state.emberBoost * 0.55;
}

const tmpAnchorPos = new THREE.Vector3();
const tmpAnchorQuat = new THREE.Quaternion();
const tmpTargetQuat = new THREE.Quaternion();

function updateCigaretteAttachment(dt) {
  if (!world.cigarette || state.cigaretteAnimating) {
    return;
  }

  const anchor = getAnchorForMode(state.cigaretteMode);
  anchor.getWorldPosition(tmpAnchorPos);
  anchor.getWorldQuaternion(tmpAnchorQuat);

  world.cigarette.position.lerp(tmpAnchorPos, clamp(dt * 9, 0, 1));

  const offset = CIGARETTE_MODE_OFFSETS[state.cigaretteMode] ?? CIGARETTE_MODE_OFFSETS.table;
  tmpTargetQuat.copy(tmpAnchorQuat).multiply(offset);
  world.cigarette.quaternion.slerp(tmpTargetQuat, clamp(dt * 9, 0, 1));
}

function updateEnemy(dt, elapsed) {
  if (!world.enemyCore) {
    return;
  }

  const breathing = Math.sin(elapsed * 1.6) * 0.03;
  const calmDrift = Math.sin(elapsed * 0.5) * 0.012;

  if (state.enemyHoldStill > 0) {
    state.enemyHoldStill = Math.max(0, state.enemyHoldStill - dt);
  }

  const stillFactor = state.enemyHoldStill > 0 ? 0.12 : 1;

  state.enemyLean = Math.max(0, state.enemyLean - dt * 0.85);
  state.enemyTalkJitter = Math.max(0, state.enemyTalkJitter - dt * 1.2);

  let jumpOffset = 0;
  if (state.paranoia >= 9 && chance(dt * 1.7)) {
    state.enemyJumpTimer = 0.06;
  }
  if (state.enemyJumpTimer > 0) {
    state.enemyJumpTimer -= dt;
    jumpOffset = 0.17;
  }

  world.enemyRoot.position.z = 0.02 + jumpOffset;

  world.enemyCore.position.y = breathing * stillFactor;
  world.enemyCore.position.z = -state.enemyLean * 0.14;
  world.enemyCore.rotation.x = -0.08 - state.enemyLean * 0.24 + calmDrift * stillFactor;
  world.enemyCore.rotation.y = Math.sin(elapsed * 0.4) * 0.03 * stillFactor;

  const jitter = state.enemyTalkJitter * 0.06;
  world.enemyHead.rotation.y = Math.sin(elapsed * 31) * jitter;
  world.enemyHead.rotation.x = Math.sin(elapsed * 26) * jitter * 0.6;

  const eyePulse = 0.75 + Math.sin(elapsed * 4.5) * 0.18 + state.paranoia * 0.05;
  world.enemyEyes[0].material.emissiveIntensity = eyePulse;
  world.enemyEyes[1].material.emissiveIntensity = eyePulse * 0.65;
}

function updateLights(dt, elapsed) {
  const paranoiaN = clamp(state.paranoia / 10, 0, 1);

  world.fluorescentLights.forEach((item, index) => {
    const flicker = Math.sin(elapsed * (3.5 + index) + item.phase) * 0.08;
    const harshDrop = chance((0.015 + paranoiaN * 0.05) * dt * 60) ? rand(0.15, 0.5) : 1;
    const intensity = clamp((item.base + flicker) * harshDrop, 0.08, 0.85);
    item.light.intensity = intensity;
    item.mesh.material.emissiveIntensity = intensity * 1.2;
  });

  if (world.primaryLight) {
    const pulse = Math.sin(elapsed * 2.8) * 0.1;
    world.primaryLight.intensity = 1.2 + pulse + paranoiaN * 0.22;
  }
}

function updateCamera(dt, elapsed) {
  const panic = clamp((30 - state.calm) / 30, 0, 1);
  const paranoiaN = clamp(state.paranoia / 10, 0, 1);

  state.cameraLook.x = lerp(state.cameraLook.x, state.cameraLookTarget.x, clamp(dt * 4.5, 0, 1));
  state.cameraLook.y = lerp(state.cameraLook.y, state.cameraLookTarget.y, clamp(dt * 4.5, 0, 1));

  state.cameraShake = Math.max(0, state.cameraShake - dt * 1.9);
  state.cameraZoom = Math.max(0, state.cameraZoom - dt * 0.9);
  state.cameraBreathImpulse = lerp(state.cameraBreathImpulse, 0, clamp(dt * 2.6, 0, 1));

  const breath = Math.sin(elapsed * (1.8 + paranoiaN * 0.8)) * (0.01 + panic * 0.012);
  const shake = (Math.random() - 0.5) * (0.007 * panic + 0.01 * paranoiaN + state.cameraShake * 0.02);

  cameraRig.position.y = 1.56 + breath + state.cameraBreathImpulse * 0.03;
  cameraRig.position.x = shake * 0.8;
  cameraRig.position.z = 2.45 + state.cameraBreathImpulse * 0.02;

  camera.rotation.order = "YXZ";
  camera.rotation.y = state.cameraLook.x + shake * 0.4;
  camera.rotation.x = -state.cameraLook.y + breath * 0.5 + shake * 0.2;

  const zoomTarget = 47 - state.cameraZoom * 7.8 - paranoiaN * 1.4;
  camera.fov = lerp(camera.fov, clamp(zoomTarget, 34, 52), clamp(dt * 4, 0, 1));
  camera.updateProjectionMatrix();
}

function updateParanoiaEffects(dt) {
  applyParanoiaVisualTier();

  if (state.fakeStatsTimer > 0) {
    state.fakeStatsTimer -= dt;
    if (state.fakeStatsTimer <= 0) {
      state.fakeStats = {};
    }
  }

  state.screenTearTimer -= dt;
  if (state.paranoia >= 6 && state.screenTearTimer <= 0 && chance(0.2)) {
    state.screenTearTimer = rand(0.7, 2.1);
    dom.screenTear.style.opacity = `${rand(0.2, 0.65)}`;
    dom.screenTear.style.transform = `translateY(${rand(-20, 35)}%)`;

    setTimeout(() => {
      dom.screenTear.style.opacity = "0";
    }, 90);
  }

  const targetScale = 0.58 - clamp((state.paranoia - 2) / 18, 0, 0.18) - (state.difficulty.key === "cruel" ? 0.02 : 0);
  state.renderScale = lerp(state.renderScale, targetScale, clamp(dt * 1.8, 0, 1));
}

function updateTimestampAndHud(dt) {
  if (state.phase !== "game") {
    return;
  }

  state.runElapsed += dt;
  updateTimestamp();
  updateHud();
}

dom.difficultyRow.addEventListener("click", (event) => {
  const button = event.target.closest("[data-difficulty]");
  if (!button) {
    return;
  }

  state.selectedDifficulty = button.dataset.difficulty;
  updateDifficultyButtons();
  audio.ensure();
  audio.uiClick();
});

dom.startBtn.addEventListener("click", () => {
  startGame();
});

dom.actionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    performAction(button.dataset.action);
  });
});

dom.restartBtn.addEventListener("click", () => {
  audio.ensure();
  audio.uiClick();
  startGame();
});

dom.backMenuBtn.addEventListener("click", () => {
  audio.ensure();
  audio.uiClick();
  backToMenu();
});

dom.playAgainBtn.addEventListener("click", () => {
  audio.ensure();
  audio.uiClick();
  startGame();
});

dom.finalMenuBtn.addEventListener("click", () => {
  audio.ensure();
  audio.uiClick();
  backToMenu();
});

dom.muteBtn.addEventListener("click", () => {
  audio.ensure();
  audio.uiClick();
  audio.setMuted(!audio.muted);
  dom.muteBtn.textContent = audio.muted ? "Unmute" : "Mute";
});

window.addEventListener("pointerdown", () => {
  audio.ensure();
});

dom.sceneWrap.addEventListener("mousemove", (event) => {
  const rect = dom.sceneWrap.getBoundingClientRect();
  const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
  const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;

  state.cameraLookTarget.x = clamp(nx * LOOK_LIMIT.x, -LOOK_LIMIT.x, LOOK_LIMIT.x);
  state.cameraLookTarget.y = clamp(ny * LOOK_LIMIT.y, -LOOK_LIMIT.y, LOOK_LIMIT.y);
});

window.addEventListener("resize", () => {
  setRendererResolution(state.renderScale);
});

setRendererResolution(state.renderScale);
updateDifficultyButtons();
updateHud();
backToMenu();

const clock = new THREE.Clock();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  updateTweens(dt);
  updateEnemy(dt, elapsed);
  updateLights(dt, elapsed);
  updateCamera(dt, elapsed);

  if (state.phase === "game") {
    updateTimestampAndHud(dt);
    updateParanoiaEffects(dt);
  }

  updateCigaretteAttachment(dt);
  updateCigaretteVisual();
  updateSmoke(dt);

  state.emberBoost = Math.max(0, state.emberBoost - dt * 2.1);

  // Render resolution shifts with paranoia for PS1 style pixelation.
  setRendererResolution(state.renderScale);

  audio.update(state, dt);
  renderer.render(scene, camera);

  requestAnimationFrame(tick);
}

tick();
