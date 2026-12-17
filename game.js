"use strict";

const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const audioNotice = document.getElementById("audio-notice");
const soundButtons = [
  document.getElementById("sound-toggle"),
  document.getElementById("game-sound-toggle"),
];
const TUTORIAL_LEVEL = "THE CARILLON LESSON";
const MEDIUM_LEVEL = "THE INTERLOCKED CROSSING";
const FLOOD_LEVEL = "THE FLOODGATE BASIN";
const HARD_LEVEL = "THE RAINSONG CONFLUENCE";
const FINAL_LEVEL = "THE MONSOON CROWN";
const STORY_LEVELS = [TUTORIAL_LEVEL, MEDIUM_LEVEL, FLOOD_LEVEL, HARD_LEVEL, FINAL_LEVEL];
const OPTIONAL_LEVELS = [
  "THE WOODLAND EDGE",
  "THE STONE BRIDGE",
  "THE LANTERN GROVE",
  "THE PADDY TERRACES",
  "THE WATERFALL PASS",
];
const PROGRESS_STORAGE_KEY = "monsoon-carillon.progress.v1";
const LEVEL_REWARDS = {
  [TUTORIAL_LEVEL]: { title: "Carillon Initiate", reward: "Rainseed medallion" },
  [MEDIUM_LEVEL]: { title: "Linked by Song", reward: "Twin-gate pin" },
  [FLOOD_LEVEL]: { title: "Keeper of the Basin", reward: "Waterkeeper's reed" },
  [HARD_LEVEL]: { title: "Ridge Resonance", reward: "Echo lantern" },
  [FINAL_LEVEL]: { title: "Crown of the Monsoon", reward: "Carillon crown crest" },
};
const ACHIEVEMENTS = [
  {
    id: "first-trail",
    title: "First Footsteps",
    description: "Complete any path.",
    reward: "Wayfinder's token",
    type: "first-completion",
  },
  {
    id: "first-harmony",
    title: "First Harmony",
    description: "Solve your first distinct carillon puzzle.",
    reward: "Tuning-stone badge",
    type: "puzzles",
    target: 1,
  },
  {
    id: "five-harmonies",
    title: "Chord Collector",
    description: "Solve five distinct carillon puzzles.",
    reward: "Five-note charm",
    type: "puzzles",
    target: 5,
  },
  {
    id: "thirteen-harmonies",
    title: "The Complete Songbook",
    description: "Solve all thirteen puzzles across the five carillon levels.",
    reward: "Golden carillon",
    type: "core-puzzles",
    target: 13,
  },
  ...STORY_LEVELS.map((level, index) => ({
    id: `level-${index + 1}`,
    title: LEVEL_REWARDS[level].title,
    description: `Complete ${level.toLowerCase()}.`,
    reward: LEVEL_REWARDS[level].reward,
    type: "level",
    level,
  })),
  {
    id: "all-levels-unlocked",
    title: "The Valley Opens",
    description: "Unlock all five carillon levels.",
    reward: "Atlas of the Monsoon",
    type: "all-levels",
  },
];
const soundState = document.getElementById("sound-state");
const gameSoundState = document.querySelector(".game-sound-state");
const soundSwitch = document.querySelector(".sound-switch");
const bellSoundSwitch = document.querySelector(".bell-sound-switch");
const rainSoundSwitch = document.querySelector(".rain-sound-switch");
const waterSoundSwitch = document.querySelector(".water-sound-switch");
const masterVolume = document.getElementById("master-volume");
const masterVolumeValue = document.getElementById("master-volume-value");
const motionSwitch = document.querySelector(".motion-switch");

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;
const LEVEL_SCENES = {
  "THE CARILLON LESSON": {
    seed: 11,
    mistOffset: -8,
    sky: ["#a6b0a1", "#718571", "#294634"],
    glow: "rgba(224, 199, 139, 0.3)",
    mountains: [
      { points: [[0, 270], [120, 194], [230, 238], [365, 127], [500, 229], [635, 161], [800, 234], [960, 181]], color: "#879282" },
      { points: [[0, 310], [115, 245], [230, 280], [360, 185], [505, 272], [635, 215], [790, 274], [960, 229]], color: "#5b755c" },
    ],
    snowcaps: [],
    falls: [{ x: 790, top: 169, height: 194, width: 23 }],
    land: [[0, 301], [180, 271], [348, 301], [530, 333], [704, 294], [837, 272], [960, 306]],
    terraces: { firstY: 308, gap: 47, height: 42, colors: ["#375b3d", "#426b43", "#33573b", "#4b7145", "#365b3d"] },
    trees: [
      { x: 62, y: 354, scale: 1.3, kind: "broadleaf", color: "#294632" },
      { x: 137, y: 328, scale: 0.82, kind: "bamboo", color: "#486443" },
      { x: 898, y: 353, scale: 1.36, kind: "broadleaf", color: "#253e2e" },
      { x: 828, y: 330, scale: 0.8, kind: "bamboo", color: "#3c5a3b" },
    ],
  },
  "THE INTERLOCKED CROSSING": {
    seed: 23,
    mistOffset: 18,
    sky: ["#9da9a7", "#687c76", "#263f36"],
    glow: "rgba(195, 207, 176, 0.22)",
    mountains: [
      { points: [[0, 284], [92, 207], [188, 242], [302, 113], [408, 220], [523, 147], [650, 246], [770, 126], [882, 220], [960, 174]], color: "#77877f" },
      { points: [[0, 320], [104, 247], [215, 287], [327, 177], [439, 272], [565, 199], [692, 287], [808, 187], [930, 266], [960, 254]], color: "#4e6a58" },
    ],
    snowcaps: [],
    falls: [
      { x: 308, top: 145, height: 183, width: 25 },
      { x: 776, top: 157, height: 205, width: 30 },
    ],
    land: [[0, 303], [150, 282], [320, 316], [480, 294], [650, 320], [810, 282], [960, 306]],
    terraces: { firstY: 307, gap: 46, height: 43, colors: ["#315745", "#477456", "#356047", "#537b52", "#3b6647"] },
    trees: [
      { x: 42, y: 357, scale: 1.36, kind: "pine", color: "#29493b" },
      { x: 112, y: 340, scale: 0.92, kind: "bamboo", color: "#3e6546" },
      { x: 884, y: 358, scale: 1.42, kind: "pine", color: "#253e34" },
      { x: 822, y: 338, scale: 0.92, kind: "broadleaf", color: "#3c6344" },
    ],
  },
  "THE FLOODGATE BASIN": {
    seed: 37,
    mistOffset: -16,
    sky: ["#929e9b", "#61766d", "#263e32"],
    glow: "rgba(176, 201, 188, 0.2)",
    mountains: [
      { points: [[0, 233], [110, 178], [232, 222], [353, 154], [480, 203], [608, 159], [734, 221], [850, 170], [960, 226]], color: "#7b8880" },
      { points: [[0, 290], [115, 245], [244, 270], [360, 218], [480, 256], [600, 211], [730, 275], [844, 225], [960, 274]], color: "#526c58" },
    ],
    snowcaps: [],
    falls: [
      { x: 151, top: 189, height: 151, width: 27 },
      { x: 811, top: 183, height: 166, width: 31 },
    ],
    land: [[0, 289], [160, 309], [320, 331], [480, 340], [640, 331], [800, 307], [960, 288]],
    terraces: { firstY: 309, gap: 46, height: 43, colors: ["#315047", "#3d6652", "#2f5949", "#47725a", "#345846"] },
    trees: [
      { x: 52, y: 359, scale: 1.34, kind: "bamboo", color: "#315241" },
      { x: 124, y: 347, scale: 0.87, kind: "broadleaf", color: "#41664a" },
      { x: 906, y: 360, scale: 1.38, kind: "bamboo", color: "#294738" },
      { x: 836, y: 342, scale: 0.86, kind: "broadleaf", color: "#3c6147" },
    ],
  },
  "THE RAINSONG CONFLUENCE": {
    seed: 53,
    mistOffset: 8,
    sky: ["#798b8d", "#506b66", "#20392f"],
    glow: "rgba(193, 195, 154, 0.17)",
    mountains: [
      { points: [[0, 282], [98, 187], [203, 229], [325, 102], [433, 221], [548, 136], [668, 231], [785, 97], [897, 210], [960, 150]], color: "#687b76" },
      { points: [[0, 318], [102, 248], [218, 278], [339, 176], [455, 271], [570, 190], [690, 279], [803, 166], [915, 259], [960, 239]], color: "#405e50" },
    ],
    snowcaps: [
      [[325, 102], [298, 139], [325, 129], [348, 151], [359, 135]],
      [[785, 97], [757, 136], [786, 123], [810, 149], [821, 127]],
    ],
    falls: [
      { x: 330, top: 139, height: 204, width: 29 },
      { x: 782, top: 134, height: 218, width: 34 },
      { x: 600, top: 181, height: 141, width: 19 },
    ],
    land: [[0, 306], [160, 276], [330, 309], [480, 333], [640, 300], [800, 321], [960, 291]],
    terraces: { firstY: 310, gap: 46, height: 43, colors: ["#2f5040", "#3c6246", "#2d513d", "#476a43", "#34583e"] },
    trees: [
      { x: 38, y: 362, scale: 1.48, kind: "pine", color: "#203c31" },
      { x: 120, y: 345, scale: 1.02, kind: "broadleaf", color: "#31563b" },
      { x: 911, y: 363, scale: 1.48, kind: "pine", color: "#1d382d" },
      { x: 830, y: 344, scale: 1, kind: "bamboo", color: "#34583a" },
    ],
  },
  "THE MONSOON CROWN": {
    seed: 71,
    mistOffset: -12,
    sky: ["#a7b0ac", "#6f8176", "#2a4535"],
    glow: "rgba(231, 221, 185, 0.23)",
    mountains: [
      { points: [[0, 286], [104, 229], [209, 250], [318, 100], [431, 217], [542, 87], [658, 217], [769, 111], [875, 226], [960, 169]], color: "#89938a" },
      { points: [[0, 324], [104, 268], [216, 293], [326, 177], [438, 281], [550, 160], [668, 282], [780, 190], [889, 285], [960, 237]], color: "#536c58" },
    ],
    snowcaps: [
      [[318, 100], [288, 141], [316, 126], [338, 151], [350, 130]],
      [[542, 87], [510, 132], [539, 116], [563, 143], [576, 119]],
      [[769, 111], [741, 149], [767, 136], [790, 157], [802, 137]],
    ],
    falls: [
      { x: 323, top: 137, height: 216, width: 28 },
      { x: 546, top: 125, height: 233, width: 34 },
      { x: 774, top: 146, height: 205, width: 27 },
    ],
    land: [[0, 307], [160, 286], [320, 317], [480, 299], [640, 319], [800, 282], [960, 304]],
    terraces: { firstY: 309, gap: 46, height: 43, colors: ["#355b40", "#47724a", "#33583a", "#4e7745", "#385e3d"] },
    trees: [
      { x: 34, y: 363, scale: 1.53, kind: "broadleaf", color: "#213b2d" },
      { x: 111, y: 347, scale: 1.03, kind: "pine", color: "#2b4a36" },
      { x: 918, y: 364, scale: 1.52, kind: "broadleaf", color: "#1f392b" },
      { x: 838, y: 347, scale: 1.05, kind: "pine", color: "#304f37" },
    ],
  },
  "THE WOODLAND EDGE": { seed: 3, mistOffset: 0 },
  "THE STONE BRIDGE": { seed: 17, mistOffset: 28 },
  "THE LANTERN GROVE": { seed: 31, mistOffset: -22 },
  "THE PADDY TERRACES": { seed: 47, mistOffset: 14 },
  "THE WATERFALL PASS": { seed: 61, mistOffset: -34 },
};
const progressState = loadProgress();
const GROUND_Y = 510;
const PLATFORM_GRAVITY = 1450;
const walkablePlatforms = [
  { x: 112, y: 438, width: 194 },
  { x: 370, y: 392, width: 180 },
  { x: 650, y: 435, width: 205 },
];
const bells = [
  { x: 397, y: 329, note: "C5", frequency: 523.25, ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 439, y: 329, note: "E5", frequency: 659.25, ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 481, y: 329, note: "G5", frequency: 783.99, ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 523, y: 329, note: "C6", frequency: 1046.5, ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 671, y: 329, note: "D5", frequency: 587.33, rack: "secondary", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 713, y: 329, note: "F#5", frequency: 739.99, rack: "secondary", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 755, y: 329, note: "A5", frequency: 880, rack: "secondary", ringTime: 0, resultTime: 0, strikes: 0 },
];
const chordPuzzles = [
  { title: "C MAJOR", notes: ["C5", "E5", "G5"] },
  { title: "OPEN FIFTH", notes: ["C5", "G5", "C6"] },
  { title: "MONSOON CADENCE", notes: ["C5", "E5", "G5", "C6"] },
];
const interconnectedPuzzles = [
  { title: "LOWER C TRIAD", notes: ["C5", "E5", "G5"] },
  {
    title: "UPPER D TRIAD",
    notes: ["G5", "D5", "F#5", "A5"],
    chordNotes: ["D5", "F#5", "A5"],
  },
];
const floodPuzzles = [
  { title: "LOWER DRAIN", notes: ["C5", "E5", "G5"] },
  { title: "CROSS-FLOW", notes: ["G5", "D5", "F#5", "A5"] },
  {
    title: "UPPER RESERVOIR",
    notes: ["A5", "C6", "E5"],
    chordNotes: ["A5", "C6", "E5"],
  },
];
const finalBells = [
  { x: 70, y: 329, note: "C5", frequency: 523.25, rack: "lower", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 130, y: 329, note: "E5", frequency: 659.25, rack: "lower", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 190, y: 329, note: "G5", frequency: 783.99, rack: "lower", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 295, y: 329, note: "D5", frequency: 587.33, rack: "middle", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 355, y: 329, note: "F#5", frequency: 739.99, rack: "middle", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 415, y: 329, note: "A5", frequency: 880, rack: "middle", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 520, y: 329, note: "B5", frequency: 987.77, rack: "upper", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 580, y: 329, note: "C6", frequency: 1046.5, rack: "upper", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 640, y: 329, note: "E6", frequency: 1318.51, rack: "upper", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 745, y: 329, note: "D6", frequency: 1174.66, rack: "summit", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 805, y: 329, note: "G6", frequency: 1567.98, rack: "summit", ringTime: 0, resultTime: 0, strikes: 0 },
  { x: 865, y: 329, note: "B6", frequency: 1975.53, rack: "summit", ringTime: 0, resultTime: 0, strikes: 0 },
];
const finalPuzzles = [
  {
    title: "LOWER RAIN CYCLE",
    notes: ["C5", "E5", "G5", "E5", "C5"],
    chordNotes: ["C5", "E5", "G5"],
  },
  {
    title: "CROSS-RIDGE ECHO",
    notes: ["D5", "F#5", "A5", "C6", "A5", "F#5"],
    chordNotes: ["D5", "F#5", "A5", "C6"],
  },
  {
    title: "UPPER RAIN TURN",
    notes: ["B5", "C6", "E6", "C6", "B5", "A5", "E6"],
    chordNotes: ["B5", "D5", "F#5", "A5"],
  },
  {
    title: "GRAND MONSOON CADENCE",
    notes: ["C5", "G5", "D5", "A5", "B5", "E6", "D6", "G6", "B6", "C5"],
    chordNotes: ["C5", "E5", "G5", "C6"],
  },
];
const finalCarillonRacks = [
  { id: "lower", label: "LOWER RING", beamX: 40, beamWidth: 190, floorY: 438, gearX: 135, gearY: 390 },
  { id: "middle", label: "MIDDLE RING", beamX: 265, beamWidth: 190, floorY: 392, gearX: 360, gearY: 350 },
  { id: "upper", label: "UPPER RING", beamX: 490, beamWidth: 190, floorY: 435, gearX: 585, gearY: 390 },
  { id: "summit", label: "SUMMIT RING", beamX: 715, beamWidth: 190, floorY: 392, gearX: 810, gearY: 350 },
];
const hardBellPositions = [82, 152, 222, 364, 434, 504, 646, 716, 786];
const hardBells = finalBells.slice(0, 9).map((bell, index) => ({
  ...bell,
  x: hardBellPositions[index],
  rack: ["lower", "middle", "upper"][Math.floor(index / 3)],
}));
const hardPuzzles = finalPuzzles.slice(0, 3);
const hardCarillonRacks = [
  { id: "lower", label: "LOWER RING", beamX: 48, beamWidth: 208, floorY: 438, gearX: 152, gearY: 390 },
  { id: "middle", label: "MIDDLE RING", beamX: 330, beamWidth: 208, floorY: 392, gearX: 434, gearY: 350 },
  { id: "upper", label: "UPPER RING", beamX: 612, beamWidth: 208, floorY: 435, gearX: 716, gearY: 390 },
];
const acousticGates = [
  { x: 306, floorY: 438, openProgress: 0, openTarget: 0, ringGlow: 0, gearAngle: 0, flashTime: 0 },
  { x: 550, floorY: 392, openProgress: 0, openTarget: 0, ringGlow: 0, gearAngle: 0, flashTime: 0 },
  { x: 855, floorY: 435, openProgress: 0, openTarget: 0, ringGlow: 0, gearAngle: 0, flashTime: 0 },
];
const finalGates = [
  { x: 235, floorY: 438, openProgress: 0, openTarget: 0, ringGlow: 0, gearAngle: 0, flashTime: 0 },
  { x: 460, floorY: 392, openProgress: 0, openTarget: 0, ringGlow: 0, gearAngle: 0, flashTime: 0 },
  { x: 685, floorY: 435, openProgress: 0, openTarget: 0, ringGlow: 0, gearAngle: 0, flashTime: 0 },
  { x: 910, floorY: 392, openProgress: 0, openTarget: 0, ringGlow: 0, gearAngle: 0, flashTime: 0 },
];
const FLOOD_START_LEVEL = 535;
const FLOOD_OVERFLOW_LEVEL = 350;
const floodState = {
  waterLevel: FLOOD_START_LEVEL,
  drainTarget: null,
  riseRate: 2.8,
  divertedCount: 0,
  stabilized: false,
};

canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const keys = new Set();
let jumpQueued = false;
const pointer = {
  active: false,
  x: VIEW_WIDTH / 2,
  y: VIEW_HEIGHT / 2,
};

const player = {
  x: 76,
  y: GROUND_Y,
  width: 24,
  height: 42,
  velocityX: 0,
  velocityY: 0,
  speed: 235,
  grounded: true,
  groundedOn: null,
  facing: 1,
  walkTime: 0,
  animationTime: 0,
  landingImpact: 0,
  crouching: false,
  color: "#d1b677",
};

let isPlaying = false;
let selectedLevel = TUTORIAL_LEVEL;
let soundEnabled = progressState.settings.soundEnabled;
let bellSoundEnabled = progressState.settings.bellSoundEnabled;
let rainSoundEnabled = progressState.settings.rainSoundEnabled;
let waterSoundEnabled = progressState.settings.waterSoundEnabled;
let masterVolumeLevel = progressState.settings.masterVolumeLevel;
let reduceMotionEnabled = progressState.settings.reduceMotionEnabled;
let soundNeedsActivation = soundEnabled;
let audioContext;
let rainGain;
let waterGain;
let sceneTime = 0;
const sceneParticles = [];
const MAX_SCENE_PARTICLES = 180;
let bellFeedback = "";
let bellFeedbackTime = 0;
let hoveredBell = null;
let activePuzzleIndex = 0;
let puzzleStep = 0;
let puzzleStatus = "ready";
let puzzleStatusTime = 0;
let victoryAnimation = null;
let isPaused = false;
let lastWaterStatus = "";
const tutorialProgress = {
  walked: false,
  jumped: false,
  rang: false,
};
const completionScreen = document.getElementById("completion-screen");
const pauseScreen = document.getElementById("pause-screen");

const rainDrops = Array.from({ length: 92 }, (_, index) => ({
  x: (index * 137.5) % VIEW_WIDTH,
  y: (index * 83.7) % VIEW_HEIGHT,
  length: 8 + ((index * 19) % 12),
  speed: 150 + ((index * 23) % 110),
  opacity: 0.12 + ((index * 7) % 18) / 100,
}));
const monsoonDrops = Array.from({ length: 260 }, (_, index) => ({
  x: (index * 89.3) % VIEW_WIDTH,
  y: (index * 61.7) % VIEW_HEIGHT,
  length: 12 + ((index * 17) % 16),
  speed: 220 + ((index * 29) % 150),
  opacity: 0.18 + ((index * 11) % 20) / 100,
}));
const stormDrops = Array.from({ length: 360 }, (_, index) => ({
  x: (index * 71.9) % VIEW_WIDTH,
  y: (index * 53.1) % VIEW_HEIGHT,
  length: 14 + ((index * 13) % 20),
  speed: 270 + ((index * 31) % 190),
  opacity: 0.2 + ((index * 9) % 24) / 100,
}));

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function createDefaultSettings() {
  const systemPrefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return {
    soundEnabled: false,
    bellSoundEnabled: true,
    rainSoundEnabled: true,
    waterSoundEnabled: true,
    masterVolumeLevel: 0.65,
    reduceMotionEnabled: systemPrefersReducedMotion,
  };
}

function createDefaultProgress() {
  return {
    unlockedLevels: [TUTORIAL_LEVEL, ...OPTIONAL_LEVELS],
    completedLevels: [],
    solvedPuzzles: [],
    earnedAchievements: [],
    settings: createDefaultSettings(),
  };
}

function reportProgressStorageError(action, error) {
  console.error(`Unable to ${action} Monsoon Carillon progress.`, error);
  const notice = document.getElementById("progress-storage-notice");
  if (notice) {
    const verb = action === "load" ? "loaded" : "saved";
    notice.textContent = `Progress could not be ${verb} in this browser session.`;
  }
}

function loadProgress() {
  try {
    const saved = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!saved) return createDefaultProgress();

    const parsed = JSON.parse(saved);
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.unlockedLevels) ||
      !Array.isArray(parsed.completedLevels) ||
      !Array.isArray(parsed.solvedPuzzles) ||
      !Array.isArray(parsed.earnedAchievements)
    ) {
      throw new Error("Saved progress has an unsupported format.");
    }

    const defaultSettings = createDefaultSettings();
    const savedSettings =
      parsed.settings && typeof parsed.settings === "object" && !Array.isArray(parsed.settings)
        ? parsed.settings
        : {};
    if (parsed.settings !== undefined && savedSettings !== parsed.settings) {
      console.error("Saved game settings have an unsupported format; defaults will be used.");
    }
    const validLevels = new Set(Object.keys(LEVEL_SCENES));
    const validAchievements = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));
    const progress = {
      unlockedLevels: [...new Set(parsed.unlockedLevels.filter((level) => validLevels.has(level)))],
      completedLevels: [...new Set(parsed.completedLevels.filter((level) => validLevels.has(level)))],
      solvedPuzzles: [...new Set(parsed.solvedPuzzles.filter((puzzle) => typeof puzzle === "string"))],
      earnedAchievements: [...new Set(parsed.earnedAchievements.filter((id) => validAchievements.has(id)))],
      settings: {
        soundEnabled:
          typeof savedSettings.soundEnabled === "boolean"
            ? savedSettings.soundEnabled
            : defaultSettings.soundEnabled,
        bellSoundEnabled:
          typeof savedSettings.bellSoundEnabled === "boolean"
            ? savedSettings.bellSoundEnabled
            : defaultSettings.bellSoundEnabled,
        rainSoundEnabled:
          typeof savedSettings.rainSoundEnabled === "boolean"
            ? savedSettings.rainSoundEnabled
            : defaultSettings.rainSoundEnabled,
        waterSoundEnabled:
          typeof savedSettings.waterSoundEnabled === "boolean"
            ? savedSettings.waterSoundEnabled
            : defaultSettings.waterSoundEnabled,
        masterVolumeLevel:
          typeof savedSettings.masterVolumeLevel === "number" &&
          Number.isFinite(savedSettings.masterVolumeLevel)
            ? clamp(savedSettings.masterVolumeLevel, 0, 1)
            : defaultSettings.masterVolumeLevel,
        reduceMotionEnabled:
          typeof savedSettings.reduceMotionEnabled === "boolean"
            ? savedSettings.reduceMotionEnabled
            : defaultSettings.reduceMotionEnabled,
      },
    };

    for (const level of [TUTORIAL_LEVEL, ...OPTIONAL_LEVELS]) {
      if (!progress.unlockedLevels.includes(level)) progress.unlockedLevels.push(level);
    }
    for (let index = 0; index < STORY_LEVELS.length; index += 1) {
      if (progress.completedLevels.includes(STORY_LEVELS[index])) {
        if (!progress.unlockedLevels.includes(STORY_LEVELS[index])) {
          progress.unlockedLevels.push(STORY_LEVELS[index]);
        }
        const nextLevel = STORY_LEVELS[index + 1];
        if (nextLevel && !progress.unlockedLevels.includes(nextLevel)) {
          progress.unlockedLevels.push(nextLevel);
        }
      }
    }
    return progress;
  } catch (error) {
    reportProgressStorageError("load", error);
    return createDefaultProgress();
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({ version: 1, ...progressState }),
    );
    const notice = document.getElementById("progress-storage-notice");
    if (notice) notice.textContent = "";
  } catch (error) {
    reportProgressStorageError("save", error);
  }
}

function saveSettings() {
  progressState.settings = {
    soundEnabled,
    bellSoundEnabled,
    rainSoundEnabled,
    waterSoundEnabled,
    masterVolumeLevel,
    reduceMotionEnabled,
  };
  saveProgress();
}

function isLevelUnlocked(level) {
  return OPTIONAL_LEVELS.includes(level) || progressState.unlockedLevels.includes(level);
}

function isAchievementEarned(achievement) {
  if (achievement.type === "first-completion") {
    return progressState.completedLevels.length > 0;
  }
  if (achievement.type === "puzzles") {
    return progressState.solvedPuzzles.length >= achievement.target;
  }
  if (achievement.type === "core-puzzles") {
    return getSolvedStoryPuzzleCount() >= achievement.target;
  }
  if (achievement.type === "level") {
    return progressState.completedLevels.includes(achievement.level);
  }
  if (achievement.type === "all-levels") {
    return STORY_LEVELS.every((level) => progressState.unlockedLevels.includes(level));
  }
  return false;
}

function getSolvedStoryPuzzleCount() {
  return progressState.solvedPuzzles.filter((puzzleId) =>
    STORY_LEVELS.includes(puzzleId.slice(0, puzzleId.lastIndexOf(":"))),
  ).length;
}

function claimEligibleAchievements() {
  const newlyEarned = [];
  for (const achievement of ACHIEVEMENTS) {
    if (
      isAchievementEarned(achievement) &&
      !progressState.earnedAchievements.includes(achievement.id)
    ) {
      progressState.earnedAchievements.push(achievement.id);
      newlyEarned.push(achievement);
    }
  }
  return newlyEarned;
}

function getAchievementProgress(achievement) {
  if (achievement.type === "puzzles") {
    return `${Math.min(progressState.solvedPuzzles.length, achievement.target)} / ${achievement.target} puzzles`;
  }
  if (achievement.type === "core-puzzles") {
    return `${Math.min(getSolvedStoryPuzzleCount(), achievement.target)} / ${achievement.target} puzzles`;
  }
  if (achievement.type === "level") {
    return progressState.completedLevels.includes(achievement.level)
      ? "PATH COMPLETE"
      : "COMPLETE THIS PATH";
  }
  if (achievement.type === "all-levels") {
    const unlockedCount = STORY_LEVELS.filter((level) =>
      progressState.unlockedLevels.includes(level),
    ).length;
    return `${unlockedCount} / ${STORY_LEVELS.length} levels unlocked`;
  }
  return progressState.completedLevels.length > 0
    ? "PATH COMPLETE"
    : "COMPLETE ANY PATH";
}

function refreshProgressUI() {
  const unlockedCount = STORY_LEVELS.filter((level) =>
    progressState.unlockedLevels.includes(level),
  ).length;
  const unlockCount = document.getElementById("core-unlock-count");
  const unlockFill = document.getElementById("core-unlock-fill");
  const unlockMeter = document.querySelector(".achievement-progress__track");
  if (unlockCount) unlockCount.textContent = `${unlockedCount} / ${STORY_LEVELS.length}`;
  if (unlockFill) unlockFill.style.width = `${(unlockedCount / STORY_LEVELS.length) * 100}%`;
  if (unlockMeter) unlockMeter.setAttribute("aria-valuenow", String(unlockedCount));

  const earnedCount = progressState.earnedAchievements.length;
  const achievementCount = document.getElementById("achievement-count");
  if (achievementCount) {
    achievementCount.textContent = `${earnedCount} / ${ACHIEVEMENTS.length}`;
  }

  document.querySelectorAll(".level-card").forEach((button) => {
    const level = button.dataset.level;
    const isCoreLevel = STORY_LEVELS.includes(level);
    const isUnlocked = isLevelUnlocked(level);
    const isComplete = progressState.completedLevels.includes(level);
    button.disabled = !isUnlocked;
    button.classList.toggle("is-locked", !isUnlocked);
    let status = button.querySelector(".level-card__status");
    if (!status) {
      status = document.createElement("span");
      status.className = "level-card__status";
      status.setAttribute("aria-hidden", "true");
      button.insertBefore(status, button.querySelector(".level-card__mark"));
    }
    status.textContent = !isCoreLevel
      ? "SCENIC"
      : !isUnlocked
        ? "LOCKED"
        : isComplete
          ? "COMPLETE"
          : "OPEN";
    const mark = button.querySelector(".level-card__mark");
    if (mark) mark.textContent = isUnlocked ? "↗" : "×";
  });

  const achievementList = document.getElementById("achievement-list");
  if (!achievementList) return;
  achievementList.replaceChildren();
  for (const achievement of ACHIEVEMENTS) {
    const earned = progressState.earnedAchievements.includes(achievement.id);
    const card = document.createElement("article");
    card.className = `achievement-card${earned ? " is-earned" : ""}`;
    card.setAttribute("role", "listitem");

    const seal = document.createElement("span");
    seal.className = "achievement-card__seal";
    seal.setAttribute("aria-hidden", "true");
    seal.textContent = earned ? "✦" : "◇";

    const copy = document.createElement("div");
    copy.className = "achievement-card__copy";
    const title = document.createElement("h3");
    title.textContent = achievement.title;
    const description = document.createElement("p");
    description.textContent = achievement.description;
    const reward = document.createElement("p");
    reward.className = "achievement-card__reward";
    reward.textContent = `Reward · ${achievement.reward}`;
    copy.append(title, description, reward);

    const status = document.createElement("span");
    status.className = "achievement-card__status";
    status.textContent = earned ? "EARNED" : getAchievementProgress(achievement);
    card.append(seal, copy, status);
    achievementList.append(card);
  }
}

function recordPuzzleSolved(level, puzzleIndex) {
  const puzzleId = `${level}:${puzzleIndex}`;
  if (progressState.solvedPuzzles.includes(puzzleId)) return [];
  progressState.solvedPuzzles.push(puzzleId);
  const newlyEarned = claimEligibleAchievements();
  saveProgress();
  refreshProgressUI();
  return newlyEarned;
}

function recordLevelCompletion() {
  const newlyCompleted = !progressState.completedLevels.includes(selectedLevel);
  if (newlyCompleted) {
    progressState.completedLevels.push(selectedLevel);
  }

  const storyIndex = STORY_LEVELS.indexOf(selectedLevel);
  let newlyUnlockedLevel = null;
  if (storyIndex >= 0) {
    if (!progressState.unlockedLevels.includes(selectedLevel)) {
      progressState.unlockedLevels.push(selectedLevel);
    }
    const nextLevel = STORY_LEVELS[storyIndex + 1];
    if (nextLevel && !progressState.unlockedLevels.includes(nextLevel)) {
      newlyUnlockedLevel = nextLevel;
      progressState.unlockedLevels.push(newlyUnlockedLevel);
    }
  }

  const newlyEarned = claimEligibleAchievements();
  saveProgress();
  refreshProgressUI();
  return { newlyCompleted, newlyUnlockedLevel, newlyEarned };
}

function spawnSceneParticles(x, y, count, colors, maximumSpeed = 82) {
  if (document.documentElement.classList.contains("reduce-motion")) return;

  for (let index = 0; index < count; index += 1) {
    const angle = Math.PI + Math.random() * Math.PI;
    const speed = 24 + Math.random() * maximumSpeed;
    const lifetime = 0.55 + Math.random() * 0.65;
    sceneParticles.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 12,
      velocityX: Math.cos(angle) * speed,
      velocityY: Math.sin(angle) * speed,
      gravity: 42 + Math.random() * 28,
      life: lifetime,
      lifetime,
      size: 1.2 + Math.random() * 2.4,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  if (sceneParticles.length > MAX_SCENE_PARTICLES) {
    sceneParticles.splice(0, sceneParticles.length - MAX_SCENE_PARTICLES);
  }
}

function updateSceneParticles(deltaTime) {
  if (document.documentElement.classList.contains("reduce-motion")) {
    sceneParticles.length = 0;
    return;
  }

  for (let index = sceneParticles.length - 1; index >= 0; index -= 1) {
    const particle = sceneParticles[index];
    particle.life -= deltaTime;
    if (particle.life <= 0) {
      sceneParticles.splice(index, 1);
      continue;
    }

    particle.x += particle.velocityX * deltaTime;
    particle.y += particle.velocityY * deltaTime;
    particle.velocityY += particle.gravity * deltaTime;
    particle.velocityX *= Math.exp(-1.35 * deltaTime);
  }
}

function drawSceneParticles() {
  if (sceneParticles.length === 0) return;

  context.save();
  for (const particle of sceneParticles) {
    const opacity = clamp(particle.life / particle.lifetime, 0, 1);
    context.globalAlpha = opacity;
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(
      particle.x,
      particle.y,
      particle.size * (0.55 + opacity * 0.45),
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.restore();
}

function getLevelBells() {
  if (selectedLevel === TUTORIAL_LEVEL) return bells.slice(0, 3);
  if (selectedLevel === MEDIUM_LEVEL) {
    return [...bells.slice(0, 3), ...bells.slice(4, 7)];
  }
  if (selectedLevel === HARD_LEVEL) return hardBells;
  if (selectedLevel === FINAL_LEVEL) return finalBells;
  if (selectedLevel === FLOOD_LEVEL) return bells;
  return bells.slice(0, 4);
}

function getLevelPuzzles() {
  if (selectedLevel === TUTORIAL_LEVEL) return chordPuzzles.slice(0, 1);
  if (selectedLevel === MEDIUM_LEVEL) return interconnectedPuzzles;
  if (selectedLevel === FLOOD_LEVEL) return floodPuzzles;
  if (selectedLevel === HARD_LEVEL) return hardPuzzles;
  if (selectedLevel === FINAL_LEVEL) return finalPuzzles;
  return chordPuzzles;
}

function getLevelGates() {
  if (selectedLevel === TUTORIAL_LEVEL) return acousticGates.slice(0, 1);
  if (selectedLevel === MEDIUM_LEVEL) {
    return [acousticGates[0], acousticGates[2]];
  }
  if (selectedLevel === HARD_LEVEL) return acousticGates;
  if (selectedLevel === FINAL_LEVEL) return finalGates;
  return acousticGates;
}

function isWaterChallengeLevel() {
  return [FLOOD_LEVEL, HARD_LEVEL, FINAL_LEVEL].includes(selectedLevel);
}

function getWaterOverflowLevel() {
  if (selectedLevel === FINAL_LEVEL) return 390;
  return selectedLevel === HARD_LEVEL ? 370 : FLOOD_OVERFLOW_LEVEL;
}

function updatePuzzleStatus() {
  const puzzles = getLevelPuzzles();
  const complete = activePuzzleIndex >= puzzles.length;
  const puzzle = puzzles[activePuzzleIndex];
  const sequence = document.getElementById("puzzle-sequence");
  const harmonyProgress = document.getElementById("harmony-progress");

  document.getElementById("harmony-count").textContent = complete
    ? `HARMONIES ${puzzles.length} / ${puzzles.length}`
    : `HARMONY ${activePuzzleIndex + 1} / ${puzzles.length}`;
  document.getElementById("puzzle-title").textContent = complete
    ? "ALL HARMONIES RESOLVED"
    : puzzle.title;
  document.getElementById("puzzle-step").textContent = complete
    ? "GATES OPEN"
    : `${puzzleStep} / ${puzzle.notes.length} NOTES`;

  sequence.replaceChildren();
  if (complete) {
    const message = document.createElement("li");
    message.className = "puzzle-sequence__complete";
    message.textContent = "The carillon is yours to play.";
    sequence.append(message);
  } else {
    puzzle.notes.forEach((note, index) => {
      const step = document.createElement("li");
      const played = index < puzzleStep;
      const next = index === puzzleStep;
      step.textContent = note;
      if (played) step.classList.add("is-played");
      if (next) step.classList.add("is-next");
      if (next && puzzleStatus === "incorrect" && puzzleStatusTime > 0) {
        step.classList.add("is-wrong");
      }
      sequence.append(step);
    });
  }

  harmonyProgress.replaceChildren();
  for (let index = 0; index < puzzles.length; index += 1) {
    const segment = document.createElement("span");
    segment.setAttribute("aria-hidden", "true");
    if (index < activePuzzleIndex) segment.classList.add("is-complete");
    harmonyProgress.append(segment);
  }
  harmonyProgress.setAttribute(
    "aria-label",
    `${activePuzzleIndex} of ${puzzles.length} harmonies complete`,
  );
}

function updateWaterStatus() {
  const waterPanel = document.getElementById("water-status");
  waterPanel.hidden = !isWaterChallengeLevel();
  if (!isWaterChallengeLevel()) {
    lastWaterStatus = "";
    return;
  }

  const risk = clamp(
    (FLOOD_START_LEVEL - floodState.waterLevel) /
      (FLOOD_START_LEVEL - getWaterOverflowLevel()),
    0,
    1,
  );
  const percent = Math.round(risk * 100);
  const puzzles = getLevelPuzzles();
  const label = selectedLevel === FLOOD_LEVEL ? "WATERLINE" : "STORM SURGE";
  const message = floodState.stabilized
    ? "Water is receding. The terraces are safe."
    : percent >= 72
      ? "High water. Reach a terrace and open the next gate."
      : `Open gates to divert the water · ${floodState.divertedCount}/${puzzles.length}`;
  const signature = `${percent}:${floodState.divertedCount}:${floodState.stabilized}:${label}`;
  if (signature === lastWaterStatus) return;

  lastWaterStatus = signature;
  document.getElementById("water-label").textContent = label;
  document.getElementById("water-reading").textContent = `${percent}%`;
  document.getElementById("water-message").textContent = message;
  document.getElementById("water-meter").setAttribute("aria-valuenow", String(percent));
  document.getElementById("water-meter-fill").style.width = `${percent}%`;
  waterPanel.classList.toggle("is-danger", percent >= 72);
}

function pointerPosition(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * VIEW_WIDTH,
    y: ((event.clientY - bounds.top) / bounds.height) * VIEW_HEIGHT,
  };
}

function getNearbyBell() {
  const playerCenterY = player.y - player.height / 2;
  let nearest = null;
  let nearestDistance = 112;

  for (const bell of getLevelBells()) {
    const distance = Math.hypot(bell.x - player.x, bell.y - playerCenterY);
    if (distance < nearestDistance) {
      nearest = bell;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function getBellAtPoint(point) {
  return (
    getLevelBells().find(
      (bell) => Math.hypot(bell.x - point.x, bell.y - point.y) < 22,
    ) ||
    null
  );
}

function playBellTone(frequency, volume = 1) {
  if (!soundEnabled || !bellSoundEnabled || masterVolumeLevel <= 0 || !audioContext) return;

  try {
    if (audioContext.state === "suspended") {
      audioContext.resume().catch((error) => {
        console.error("Unable to resume audio for the bell.", error);
      });
    }

    const now = audioContext.currentTime;
    const fundamental = audioContext.createOscillator();
    const overtone = audioContext.createOscillator();
    const shimmer = audioContext.createOscillator();
    const fundamentalGain = audioContext.createGain();
    const overtoneGain = audioContext.createGain();
    const shimmerGain = audioContext.createGain();
    const level = volume * masterVolumeLevel;

    fundamental.type = "sine";
    fundamental.frequency.setValueAtTime(frequency, now);
    fundamentalGain.gain.setValueAtTime(0.0001, now);
    fundamentalGain.gain.exponentialRampToValueAtTime(0.13 * level, now + 0.015);
    fundamentalGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime(frequency * 2.76, now);
    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.035 * level, now + 0.012);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    shimmer.type = "triangle";
    shimmer.frequency.setValueAtTime(frequency * 5.42, now);
    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.009 * level, now + 0.01);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    fundamental.connect(fundamentalGain);
    overtone.connect(overtoneGain);
    shimmer.connect(shimmerGain);
    fundamentalGain.connect(audioContext.destination);
    overtoneGain.connect(audioContext.destination);
    shimmerGain.connect(audioContext.destination);
    fundamental.start(now);
    overtone.start(now);
    shimmer.start(now);
    fundamental.stop(now + 1.85);
    overtone.stop(now + 0.95);
    shimmer.stop(now + 0.47);
  } catch (error) {
    console.error("Unable to play the terrace bell.", error);
  }
}

function playBellChord(notes) {
  for (const note of notes) {
    const bell = getLevelBells().find((entry) => entry.note === note);
    if (bell) playBellTone(bell.frequency, 0.45);
  }
}

function redirectFloodwater() {
  if (!isWaterChallengeLevel()) return;

  floodState.divertedCount += 1;
  floodState.drainTarget = FLOOD_START_LEVEL;
  const reduction =
    selectedLevel === FINAL_LEVEL ? 1.05 : selectedLevel === HARD_LEVEL ? 0.9 : 0.65;
  const minimumRiseRate = selectedLevel === FINAL_LEVEL ? 1.3 : selectedLevel === HARD_LEVEL ? 1.2 : 0.8;
  floodState.riseRate = Math.max(minimumRiseRate, floodState.riseRate - reduction);
  if (floodState.divertedCount >= getLevelPuzzles().length) {
    floodState.stabilized = true;
    floodState.riseRate = 0;
  }
  refreshAmbientGains();
}

function registerPuzzleStrike(bell) {
  const puzzles = getLevelPuzzles();
  if (activePuzzleIndex >= puzzles.length) {
    puzzleStatus = "complete";
    puzzleStatusTime = 1.4;
    return { status: "complete", message: `FREE PLAY  ·  ${bell.note}` };
  }

  const puzzle = puzzles[activePuzzleIndex];
  if (bell.note !== puzzle.notes[puzzleStep]) {
    puzzleStep = 0;
    puzzleStatus = "incorrect";
    puzzleStatusTime = 1.5;
    return {
      status: "incorrect",
      message: `DISSONANT  ·  RESET  ·  START WITH ${puzzle.notes[0]}`,
    };
  }

  puzzleStep += 1;
  puzzleStatusTime = 1.5;
  if (puzzleStep === puzzle.notes.length) {
    puzzleStep = 0;
    const newlyEarned = recordPuzzleSolved(selectedLevel, activePuzzleIndex);
    const gate = getLevelGates()[activePuzzleIndex];
    gate.openTarget = 1;
    gate.flashTime = 1.15;
    spawnSceneParticles(
      gate.x,
      gate.floorY - 66,
      34,
      ["#fff1c4", "#e7cb83", "#c5dda2"],
      112,
    );
    redirectFloodwater();
    activePuzzleIndex += 1;
    puzzleStatus = "solved";
    return {
      status: "solved",
      message: `${puzzle.title}  ·  HARMONY COMPLETE`,
      notes: puzzle.chordNotes || puzzle.notes,
      newlyEarned,
    };
  }

  puzzleStatus = "correct";
  return {
    status: "correct",
    message: `${bell.note}  ·  ${puzzleStep}/${puzzle.notes.length}  ·  NEXT ${puzzle.notes[puzzleStep]}`,
  };
}

function strikeBell(bell) {
  bell.ringTime = 1.25;
  bell.resultTime = 0.85;
  bell.strikes += 1;
  tutorialProgress.rang = true;

  const result = registerPuzzleStrike(bell);
  bell.result = result.status;
  const earnedRewards = result.newlyEarned?.length
    ? `  ·  REWARD  ·  ${result.newlyEarned.map((achievement) => achievement.reward).join(", ")}`
    : "";
  bellFeedback = `${result.message}${earnedRewards}${soundEnabled && bellSoundEnabled ? "" : "  ·  SOUND OFF"}`;
  bellFeedbackTime = 1.8;
  updatePuzzleStatus();
  spawnSceneParticles(
    bell.x,
    bell.y,
    result.status === "incorrect" ? 7 : 12,
    result.status === "incorrect"
      ? ["#df8978", "#e7bb9c"]
      : ["#fff1c4", "#e7cb83", "#c5dda2"],
    70,
  );

  if (result.status === "solved") {
    playBellChord(result.notes);
  } else {
    playBellTone(bell.frequency);
  }
}

function updateAcousticMechanisms(deltaTime) {
  const reduceMotion = document.documentElement.classList.contains("reduce-motion");
  const gates = getLevelGates();
  for (let index = 0; index < gates.length; index += 1) {
    const gate = gates[index];
    gate.flashTime = Math.max(0, gate.flashTime - deltaTime);
    const ringTarget =
      gate.openTarget || index === activePuzzleIndex ? 1 : 0.12;

    if (reduceMotion) {
      gate.openProgress = gate.openTarget;
      gate.ringGlow = ringTarget;
      gate.flashTime = 0;
      continue;
    }

    const easing = 1 - Math.exp(-5 * deltaTime);
    gate.openProgress += (gate.openTarget - gate.openProgress) * easing;
    gate.ringGlow += (ringTarget - gate.ringGlow) * easing;
    if (gate.openTarget || index === activePuzzleIndex) {
      gate.gearAngle += deltaTime * (gate.openTarget ? 3.8 : 0.28);
    }
  }
}

function updateFloodwater(deltaTime) {
  if (!isWaterChallengeLevel()) return;

  if (floodState.drainTarget !== null) {
    if (floodState.waterLevel < floodState.drainTarget) {
      floodState.waterLevel = Math.min(
        floodState.drainTarget,
        floodState.waterLevel + 44 * deltaTime,
      );
    }
    if (floodState.waterLevel >= floodState.drainTarget) {
      floodState.drainTarget = null;
    }
  } else if (!floodState.stabilized) {
    floodState.waterLevel -= floodState.riseRate * deltaTime;
  }

  const playerHead = player.y - player.height;
  if (
    floodState.waterLevel <= getWaterOverflowLevel() ||
    floodState.waterLevel <= playerHead + 3
  ) {
    failFloodLevel();
  }
}

function playerHasSupport() {
  const left = player.x - player.width / 2;
  const right = player.x + player.width / 2;

  if (player.y >= GROUND_Y) return true;
  return walkablePlatforms.some(
    (platform) =>
      player.groundedOn === platform &&
      right > platform.x &&
      left < platform.x + platform.width,
  );
}

function updatePlayer(deltaTime) {
  const wasGrounded = player.grounded;
  player.animationTime += deltaTime;
  player.landingImpact *= Math.exp(-8 * deltaTime);

  for (const bell of getLevelBells()) {
    bell.ringTime = Math.max(0, bell.ringTime - deltaTime);
    bell.resultTime = Math.max(0, bell.resultTime - deltaTime);
  }
  bellFeedbackTime = Math.max(0, bellFeedbackTime - deltaTime);
  puzzleStatusTime = Math.max(0, puzzleStatusTime - deltaTime);

  let horizontal = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) horizontal -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) horizontal += 1;

  if (horizontal === 0 && pointer.active) {
    const distance = pointer.x - player.x;
    if (Math.abs(distance) > 8) horizontal = Math.sign(distance);
    else pointer.active = false;
  } else if (horizontal !== 0) {
    pointer.active = false;
  }

  const targetVelocity = horizontal * player.speed;
  const acceleration = horizontal === 0 ? 1900 : 1550;
  const velocityDifference = targetVelocity - player.velocityX;
  player.velocityX +=
    clamp(velocityDifference, -acceleration * deltaTime, acceleration * deltaTime);
  if (Math.abs(player.velocityX) < 2) player.velocityX = 0;

  if (horizontal !== 0) player.facing = horizontal;
  if (jumpQueued && player.grounded) {
    player.velocityY = -555;
    player.grounded = false;
    player.groundedOn = null;
    tutorialProgress.jumped = true;
  }
  if (horizontal !== 0) tutorialProgress.walked = true;
  jumpQueued = false;
  player.crouching = keys.has("ArrowDown");

  if (player.grounded && !playerHasSupport()) {
    player.grounded = false;
    player.groundedOn = null;
  }

  const previousFoot = player.y;
  const previousX = player.x;
  player.x = clamp(
    player.x + player.velocityX * deltaTime,
    player.width / 2,
    VIEW_WIDTH - player.width / 2,
  );

  if (player.grounded && !playerHasSupport()) {
    player.x = previousX;
    player.velocityX = 0;
    player.grounded = false;
    player.groundedOn = null;
  }

  player.velocityY += PLATFORM_GRAVITY * deltaTime;
  player.y += player.velocityY * deltaTime;
  player.grounded = false;
  player.groundedOn = null;

  const playerLeft = player.x - player.width / 2;
  const playerRight = player.x + player.width / 2;
  let landingY = Infinity;
  let landingPlatform = null;

  if (
    player.velocityY >= 0 &&
    previousFoot <= GROUND_Y &&
    player.y >= GROUND_Y
  ) {
    landingY = GROUND_Y;
  }

  if (player.velocityY >= 0) {
    for (const platform of walkablePlatforms) {
      const overlapsPlatform =
        playerRight > platform.x && playerLeft < platform.x + platform.width;
      if (
        overlapsPlatform &&
        previousFoot <= platform.y &&
        player.y >= platform.y &&
        platform.y < landingY
      ) {
        landingY = platform.y;
        landingPlatform = platform;
      }
    }
  }

  if (landingY !== Infinity) {
    player.y = landingY;
    player.velocityY = 0;
    player.grounded = true;
    player.groundedOn = landingPlatform;
    if (!wasGrounded) player.landingImpact = 1;
  }

  const walking = player.grounded
    ? clamp(Math.abs(player.velocityX) / player.speed, 0, 1)
    : 0;
  if (walking > 0) {
    player.walkTime += deltaTime * (4 + walking * 7);
  }
}

function drawCloud(x, y, scale, opacity) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.globalAlpha = opacity;
  context.fillStyle = "#e3e1cf";
  context.beginPath();
  context.ellipse(0, 7, 42, 12, 0, 0, Math.PI * 2);
  context.ellipse(-22, 2, 20, 13, 0, 0, Math.PI * 2);
  context.ellipse(1, -3, 25, 19, 0, 0, Math.PI * 2);
  context.ellipse(25, 4, 22, 14, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawMountain(points, color) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0], points[index][1]);
  }
  context.lineTo(VIEW_WIDTH, 360);
  context.lineTo(0, 360);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function drawTree(x, baseY, scale, color, trunkColor, kind = "broadleaf") {
  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.fillStyle = trunkColor;
  if (kind === "pine") {
    context.fillRect(-4, -67, 8, 70);
    context.fillStyle = color;
    for (let layer = 0; layer < 3; layer += 1) {
      const top = -91 + layer * 21;
      context.beginPath();
      context.moveTo(0, top);
      context.lineTo(-27 + layer * 5, top + 39);
      context.lineTo(27 - layer * 5, top + 39);
      context.closePath();
      context.fill();
    }
  } else if (kind === "bamboo") {
    for (let stalk = -1; stalk <= 1; stalk += 1) {
      const offset = stalk * 12;
      context.fillRect(offset - 3, -79 + Math.abs(stalk) * 9, 6, 82 - Math.abs(stalk) * 9);
      context.fillStyle = "rgba(201, 190, 128, 0.72)";
      for (let node = -67 + Math.abs(stalk) * 9; node < -5; node += 21) {
        context.fillRect(offset - 4, node, 8, 2);
      }
      context.fillStyle = color;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(offset, -54);
      context.lineTo(offset - 21, -67);
      context.moveTo(offset, -38);
      context.lineTo(offset + 22, -52);
      context.moveTo(offset, -70);
      context.lineTo(offset + 15, -83);
      context.strokeStyle = color;
      context.stroke();
    }
  } else {
    context.fillRect(-5, -55, 10, 58);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, -68, 28, 35, 0, 0, Math.PI * 2);
    context.ellipse(-17, -48, 20, 26, -0.5, 0, Math.PI * 2);
    context.ellipse(17, -48, 20, 27, 0.5, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawTerrace(y, height, index, colors) {
  const topCurve = y + ((index % 2) * 8);
  const bottomCurve = topCurve + height;

  context.beginPath();
  context.moveTo(0, topCurve + 11);
  context.quadraticCurveTo(250, topCurve - 16, 500, topCurve + 7);
  context.quadraticCurveTo(750, topCurve + 25, VIEW_WIDTH, topCurve - 4);
  context.lineTo(VIEW_WIDTH, bottomCurve - 7);
  context.quadraticCurveTo(730, bottomCurve + 18, 480, bottomCurve - 3);
  context.quadraticCurveTo(220, bottomCurve - 20, 0, bottomCurve + 7);
  context.closePath();
  context.fillStyle = colors[index % colors.length];
  context.fill();

  context.beginPath();
  context.moveTo(0, topCurve + 11);
  context.quadraticCurveTo(250, topCurve - 16, 500, topCurve + 7);
  context.quadraticCurveTo(750, topCurve + 25, VIEW_WIDTH, topCurve - 4);
  context.strokeStyle = "rgba(190, 166, 112, 0.8)";
  context.lineWidth = 5;
  context.stroke();

  context.beginPath();
  context.moveTo(40, topCurve + 20);
  context.quadraticCurveTo(280, topCurve - 1, 520, topCurve + 19);
  context.quadraticCurveTo(750, topCurve + 34, 930, topCurve + 9);
  context.strokeStyle = "rgba(177, 198, 155, 0.34)";
  context.lineWidth = 2;
  context.stroke();
}

function drawWaterfall(x, top, height, width) {
  const left = x - width / 2;
  const right = x + width / 2;
  const bottom = top + height;
  const water = context.createLinearGradient(left, top, right, bottom);
  water.addColorStop(0, "rgba(221, 226, 205, 0.8)");
  water.addColorStop(0.55, "rgba(174, 202, 187, 0.72)");
  water.addColorStop(1, "rgba(118, 160, 143, 0.18)");

  context.beginPath();
  context.moveTo(left, top);
  context.bezierCurveTo(left + width * 0.45, top + height * 0.27, left - width * 0.3, top + height * 0.52, x - width * 0.12, top + height * 0.72);
  context.bezierCurveTo(x + width * 0.22, top + height * 0.83, left + width * 0.18, top + height * 0.91, x - width * 0.2, bottom);
  context.lineTo(x + width * 0.56, bottom);
  context.bezierCurveTo(x + width * 0.3, top + height * 0.83, right + width * 0.3, top + height * 0.69, x + width * 0.2, top + height * 0.55);
  context.bezierCurveTo(right - width * 0.25, top + height * 0.31, right + width * 0.2, top + height * 0.16, right, top);
  context.closePath();
  context.fillStyle = water;
  context.fill();

  context.strokeStyle = "rgba(245, 240, 218, 0.65)";
  context.lineWidth = Math.max(1.2, width * 0.08);
  for (let index = 0; index < 3; index += 1) {
    const streakX = left + width * (0.25 + index * 0.25);
    context.beginPath();
    context.moveTo(streakX, top + height * (0.06 + index * 0.05));
    context.bezierCurveTo(streakX + width * 0.32, top + height * 0.35, streakX - width * 0.2, top + height * 0.65, streakX + width * 0.2, bottom - 8);
    context.stroke();
  }

  context.beginPath();
  context.ellipse(x, bottom, width * 1.55, 9, 0, 0, Math.PI * 2);
  context.fillStyle = "rgba(154, 190, 169, 0.52)";
  context.fill();
}

function drawStoneChannels() {
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(770, 360);
  context.bezierCurveTo(705, 386, 813, 398, 748, 425);
  context.bezierCurveTo(680, 452, 805, 467, 737, 495);
  context.strokeStyle = "#897f62";
  context.lineWidth = 12;
  context.stroke();

  context.beginPath();
  context.moveTo(770, 360);
  context.bezierCurveTo(705, 386, 813, 398, 748, 425);
  context.bezierCurveTo(680, 452, 805, 467, 737, 495);
  context.strokeStyle = "rgba(155, 190, 171, 0.82)";
  context.lineWidth = 6;
  context.stroke();

  context.fillStyle = "#a99a73";
  for (let index = 0; index < 9; index += 1) {
    const x = 710 + ((index * 79) % 240);
    const y = 389 + index * 15;
    context.beginPath();
    context.ellipse(x, y, 7 + (index % 3), 3, -0.15, 0, Math.PI * 2);
    context.fill();
  }
}

function drawRain(time) {
  const heavyRain = isWaterChallengeLevel();
  const rainFade = selectedLevel === FINAL_LEVEL && victoryAnimation
    ? 1 - clamp(victoryAnimation.elapsed / victoryAnimation.duration, 0, 1)
    : 1;
  const drops = selectedLevel === FINAL_LEVEL
    ? stormDrops
    : isWaterChallengeLevel()
      ? monsoonDrops
      : rainDrops;
  context.lineWidth = heavyRain ? 1.4 : 1;
  const surfaceY = heavyRain ? floodState.waterLevel : GROUND_Y;
  for (let index = 0; index < drops.length; index += 1) {
    const drop = drops[index];
    const y = (drop.y + time * drop.speed) % (VIEW_HEIGHT + drop.length);
    const opacity = Math.min(0.55, drop.opacity * (heavyRain ? 1.25 : 1)) * rainFade;
    context.strokeStyle = `rgba(222, 231, 218, ${opacity})`;
    context.beginPath();
    context.moveTo(drop.x, y);
    context.lineTo(drop.x - 4, y + drop.length);
    context.stroke();

    const impactY = y + drop.length;
    if (index % 7 === 0 && Math.abs(impactY - surfaceY) < 7) {
      const splashAlpha = (1 - Math.abs(impactY - surfaceY) / 7) * opacity * 1.8;
      context.beginPath();
      context.ellipse(drop.x - 2, surfaceY, 5, 1.6, 0, 0, Math.PI * 2);
      context.strokeStyle = `rgba(215, 229, 208, ${splashAlpha})`;
      context.lineWidth = 1.2;
      context.stroke();
    }
  }
}

function drawWalkablePlatforms() {
  context.fillStyle = "rgba(18, 38, 26, 0.6)";
  context.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  context.strokeStyle = "rgba(190, 166, 112, 0.78)";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(0, GROUND_Y);
  context.lineTo(VIEW_WIDTH, GROUND_Y);
  context.stroke();

  for (const platform of walkablePlatforms) {
    const { x, y, width } = platform;
    context.fillStyle = "#665f49";
    context.fillRect(x, y + 5, width, 15);
    context.fillStyle = "#9c8b65";
    context.fillRect(x + 4, y + 7, width - 8, 2);

    context.fillStyle = "#385c3b";
    context.beginPath();
    context.moveTo(x, y + 5);
    context.quadraticCurveTo(x + 5, y - 2, x + 12, y);
    context.lineTo(x + width - 12, y);
    context.quadraticCurveTo(x + width - 5, y - 2, x + width, y + 5);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(199, 177, 123, 0.9)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x + 3, y + 5);
    context.lineTo(x + width - 3, y + 5);
    context.stroke();

    context.fillStyle = "rgba(212, 193, 139, 0.7)";
    for (let stone = x + 20; stone < x + width - 8; stone += 38) {
      context.fillRect(stone, y + 10, 2, 6);
    }
  }
}

function drawTutorialGuide() {
  if (selectedLevel !== TUTORIAL_LEVEL) return;

  const steps = [
    { complete: tutorialProgress.walked, text: "Walk  ·  A / D or ← →" },
    { complete: tutorialProgress.jumped, text: "Jump  ·  ↑ or Space" },
    { complete: tutorialProgress.rang, text: "Ring  ·  E nearby or click" },
    {
      complete: activePuzzleIndex > 0,
      text: "Harmony  ·  C5 → E5 → G5",
    },
  ];
  const nextStep = steps.findIndex((step) => !step.complete);
  const x = 650;
  const y = 16;
  const width = 294;
  const height = 112;

  context.fillStyle = "rgba(20, 35, 25, 0.84)";
  context.fillRect(x, y, width, height);
  context.strokeStyle = "rgba(205, 184, 131, 0.46)";
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  context.fillStyle = "#d4bd86";
  context.font = "600 9px sans-serif";
  context.textAlign = "left";
  context.fillText("THE CARILLON LESSON", x + 12, y + 16);

  for (let index = 0; index < steps.length; index += 1) {
    const rowY = y + 35 + index * 19;
    const { complete, text } = steps[index];
    const isNext = index === nextStep;
    const color = complete ? "#c8d7aa" : isNext ? "#f0d99e" : "#abb29c";

    context.beginPath();
    context.arc(x + 16, rowY - 3, 5, 0, Math.PI * 2);
    context.fillStyle = complete ? "#91aa75" : "rgba(238, 233, 217, 0.08)";
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.stroke();
    if (complete) {
      context.strokeStyle = "#243927";
      context.lineWidth = 1.4;
      context.beginPath();
      context.moveTo(x + 13, rowY - 3);
      context.lineTo(x + 15, rowY - 1);
      context.lineTo(x + 19, rowY - 6);
      context.stroke();
    }

    context.fillStyle = color;
    context.font = isNext ? "600 10px sans-serif" : "10px sans-serif";
    context.fillText(text, x + 28, rowY);
  }
}

function drawInterconnectedGuide() {
  if (selectedLevel !== MEDIUM_LEVEL) return;

  const x = 650;
  const y = 16;
  const width = 294;
  const firstSolved = activePuzzleIndex > 0;
  const secondActive = activePuzzleIndex === 1;
  const rows = [
    { complete: firstSolved, active: !firstSolved, text: "LOWER  ·  C5 → E5 → G5" },
    { complete: activePuzzleIndex > 1, active: secondActive, text: "UPPER  ·  G5 → D5 → F#5 → A5" },
  ];

  context.fillStyle = "rgba(20, 35, 25, 0.84)";
  context.fillRect(x, y, width, 91);
  context.strokeStyle = "rgba(205, 184, 131, 0.46)";
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, width - 1, 90);
  context.fillStyle = "#d4bd86";
  context.font = "600 9px sans-serif";
  context.textAlign = "left";
  context.fillText("THE INTERLOCKED CROSSING", x + 12, y + 16);

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const rowY = y + 39 + index * 21;
    const color = row.complete ? "#c8d7aa" : row.active ? "#f0d99e" : "#abb29c";
    context.beginPath();
    context.arc(x + 16, rowY - 3, 5, 0, Math.PI * 2);
    context.fillStyle = row.complete ? "#91aa75" : "rgba(238, 233, 217, 0.08)";
    context.fill();
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = color;
    context.font = row.active ? "600 10px sans-serif" : "10px sans-serif";
    context.fillText(row.text, x + 28, rowY);
  }

  context.fillStyle = "#b8b49f";
  context.font = "9px sans-serif";
  context.fillText("Carry the shared G5 between both racks.", x + 12, y + 82);
}

function drawFloodwater(time) {
  if (!isWaterChallengeLevel() || floodState.waterLevel >= VIEW_HEIGHT) return;

  context.beginPath();
  for (let x = 0; x <= VIEW_WIDTH; x += 20) {
    const waveY = floodState.waterLevel + Math.sin(x * 0.018 + time * 2.2) * 3;
    if (x === 0) context.moveTo(x, waveY);
    else context.lineTo(x, waveY);
  }
  context.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  context.lineTo(0, VIEW_HEIGHT);
  context.closePath();

  const water = context.createLinearGradient(0, floodState.waterLevel, 0, VIEW_HEIGHT);
  water.addColorStop(0, "rgba(133, 177, 158, 0.86)");
  water.addColorStop(0.35, "rgba(80, 132, 119, 0.9)");
  water.addColorStop(1, "rgba(35, 75, 67, 0.96)");
  context.fillStyle = water;
  context.fill();

  context.beginPath();
  context.moveTo(0, floodState.waterLevel);
  for (let x = 0; x <= VIEW_WIDTH; x += 20) {
    context.lineTo(x, floodState.waterLevel + Math.sin(x * 0.018 + time * 2.2) * 3);
  }
  context.strokeStyle = "rgba(217, 226, 198, 0.85)";
  context.lineWidth = 2;
  context.stroke();
}

function traceFloodChannel(index) {
  context.beginPath();
  if (selectedLevel === FINAL_LEVEL) {
    const gate = finalGates[index];
    const endpoints = [110, 345, 590, 830];
    const endX = endpoints[index];
    context.moveTo(gate.x, gate.floorY);
    context.bezierCurveTo(
      gate.x - 18,
      gate.floorY + 36,
      endX + 28,
      482,
      endX,
      530,
    );
    return;
  }

  if (index === 0) {
    context.moveTo(306, 438);
    context.bezierCurveTo(282, 464, 233, 482, 192, 530);
  } else if (index === 1) {
    context.moveTo(550, 392);
    context.bezierCurveTo(586, 425, 613, 462, 650, 530);
  } else {
    context.moveTo(855, 435);
    context.bezierCurveTo(830, 468, 860, 498, 904, 530);
  }
}

function drawFloodChannels(time) {
  if (!isWaterChallengeLevel()) return;

  const gates = getLevelGates();
  for (let index = 0; index < gates.length; index += 1) {
    const gate = gates[index];
    const flow = gate.openProgress;
    traceFloodChannel(index);
    context.strokeStyle = "#786e53";
    context.lineWidth = 14;
    context.lineCap = "round";
    context.stroke();

    traceFloodChannel(index);
    context.strokeStyle = `rgba(111, 157, 145, ${0.22 + flow * 0.68})`;
    context.lineWidth = 7;
    context.stroke();

    if (flow > 0.08 && !document.documentElement.classList.contains("reduce-motion")) {
      traceFloodChannel(index);
      context.setLineDash([6, 12]);
      context.lineDashOffset = -time * (22 + flow * 45);
      context.strokeStyle = `rgba(213, 232, 206, ${flow * 0.9})`;
      context.lineWidth = 2;
      context.stroke();
      context.setLineDash([]);
    }
  }
}

function drawFloodGuide() {
  if (!isWaterChallengeLevel()) return;

  const x = 650;
  const y = 16;
  const width = 294;
  const overflowLevel = getWaterOverflowLevel();
  const risk = clamp(
    (FLOOD_START_LEVEL - floodState.waterLevel) /
      (FLOOD_START_LEVEL - overflowLevel),
    0,
    1,
  );
  const dangerColor = risk > 0.72 ? "#df8978" : risk > 0.4 ? "#e5cb8d" : "#c8d7aa";

  context.fillStyle = "rgba(20, 35, 25, 0.88)";
  context.fillRect(x, y, width, 112);
  context.strokeStyle = "rgba(205, 184, 131, 0.46)";
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, width - 1, 111);
  context.textAlign = "left";
  context.font = "600 9px sans-serif";
  context.fillStyle = "#d4bd86";
  context.fillText(
    selectedLevel === FINAL_LEVEL
      ? "THE MONSOON CROWN  ·  STORM TIDE"
      : selectedLevel === HARD_LEVEL
        ? "RAINSONG CONFLUENCE  ·  HIGH WATER"
        : "THE FLOODGATE BASIN  ·  HEAVY RAIN",
    x + 12,
    y + 16,
  );
  context.fillStyle = dangerColor;
  context.fillText(`WATERLINE  ·  ${Math.round(risk * 100)}%`, x + 12, y + 34);

  context.fillStyle = "rgba(238, 233, 217, 0.16)";
  context.fillRect(x + 12, y + 42, width - 24, 7);
  context.fillStyle = dangerColor;
  context.fillRect(x + 12, y + 42, (width - 24) * risk, 7);

  context.font = "10px sans-serif";
  context.fillStyle = "#e7e2d1";
  context.fillText(
    `DRAINS OPEN  ·  ${floodState.divertedCount}/${getLevelPuzzles().length}`,
    x + 12,
    y + 69,
  );
  context.fillStyle = floodState.stabilized ? "#c8d7aa" : "#b8b49f";
  context.font = "9px sans-serif";
  context.fillText(
    floodState.stabilized
      ? selectedLevel === FINAL_LEVEL
        ? "Four rings aligned. The water is safe."
        : selectedLevel === HARD_LEVEL
          ? "Three rings aligned. The ridge is safe."
          : "Water diverted. The basin is safe."
      : selectedLevel === FINAL_LEVEL || selectedLevel === HARD_LEVEL
        ? "Open gates to slow the storm surge."
        : "Solve each chord to open a drain.",
    x + 12,
    y + 91,
  );
}

function drawHardGuide() {
  if (selectedLevel !== HARD_LEVEL && selectedLevel !== FINAL_LEVEL) return;

  const x = 340;
  const y = 16;
  const ringCount = selectedLevel === FINAL_LEVEL ? 4 : 3;
  context.fillStyle = "rgba(20, 35, 25, 0.88)";
  context.fillRect(x, y, 286, 86);
  context.strokeStyle = "rgba(205, 184, 131, 0.46)";
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, 285, 85);
  context.textAlign = "left";
  context.font = "600 9px sans-serif";
  context.fillStyle = "#d4bd86";
  context.fillText(`${ringCount} CARILLONS  ·  ONE GEAR TRAIN`, x + 12, y + 17);
  context.font = "9px sans-serif";
  context.fillStyle = "#e7e2d1";
  context.fillText(
    ringCount === 4 ? "Lower → middle → upper → summit" : "Lower → middle → upper rings",
    x + 12,
    y + 39,
  );
  context.fillText("Each phrase opens a gate and slows the surge.", x + 12, y + 59);
}

function drawGear(x, y, radius, rotation, active) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.beginPath();
  for (let point = 0; point < 32; point += 1) {
    const angle = (point / 32) * Math.PI * 2;
    const pointRadius = point % 2 === 0 ? radius : radius * 0.78;
    const pointX = Math.cos(angle) * pointRadius;
    const pointY = Math.sin(angle) * pointRadius;
    if (point === 0) context.moveTo(pointX, pointY);
    else context.lineTo(pointX, pointY);
  }
  context.closePath();
  context.fillStyle = active ? "#a88a53" : "#59624c";
  context.fill();
  context.strokeStyle = active ? "#e1c47f" : "#8a8669";
  context.lineWidth = 1.5;
  context.stroke();

  context.beginPath();
  context.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
  context.fillStyle = "#344330";
  context.fill();
  context.strokeStyle = active ? "#e1c47f" : "#8a8669";
  context.stroke();

  context.fillStyle = active ? "#e1c47f" : "#9c9877";
  for (let hole = 0; hole < 6; hole += 1) {
    const angle = (hole / 6) * Math.PI * 2;
    context.beginPath();
    context.arc(
      Math.cos(angle) * radius * 0.72,
      Math.sin(angle) * radius * 0.72,
      1.1,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.restore();
}

function drawGearLink(from, to) {
  const controlX = (from.x + to.x) / 2;
  const controlY = (from.y + to.y) / 2 - 20;
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.quadraticCurveTo(controlX, controlY, to.x, to.y);
  context.strokeStyle = "rgba(54, 48, 35, 0.9)";
  context.lineWidth = 6;
  context.stroke();
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.quadraticCurveTo(controlX, controlY, to.x, to.y);
  context.strokeStyle = "rgba(186, 157, 97, 0.75)";
  context.lineWidth = 1.5;
  context.stroke();
}

function drawAcousticMechanisms(time) {
  const gates = getLevelGates();
  const gears = gates.map((gate) => ({
    x: gate.x - 34,
    y: gate.floorY - 49,
  }));

  context.lineCap = "round";
  context.lineJoin = "round";
  if ([HARD_LEVEL, FINAL_LEVEL].includes(selectedLevel)) {
    const racks = selectedLevel === FINAL_LEVEL ? finalCarillonRacks : hardCarillonRacks;
    for (let index = 0; index < gears.length; index += 1) {
      drawGearLink(racks[index], gears[index]);
      if (index < gears.length - 1) {
        drawGearLink(racks[index], racks[index + 1]);
        drawGearLink(gears[index], gears[index + 1]);
      }
    }
  } else {
    for (let index = 0; index < gears.length - 1; index += 1) {
      drawGearLink(gears[index], gears[index + 1]);
    }
    const carillonWheel = { x: 566, y: 373 };
    const driveGear = gears[Math.floor((gears.length - 1) / 2)];
    if (driveGear) drawGearLink(driveGear, carillonWheel);
    if ([MEDIUM_LEVEL, FLOOD_LEVEL].includes(selectedLevel) && gears.length > 1) {
      drawGearLink(gears[1], { x: 825, y: 412 });
    }
  }

  for (let index = 0; index < gates.length; index += 1) {
    const gate = gates[index];
    const top = gate.floorY - 108;
    const panelHeight = 82;
    const isActive = index === activePuzzleIndex;
    const isOpen = gate.openProgress > 0.92;
    const ringX = gate.x + 27;
    const ringY = top + 10;
    const glowAlpha = Math.max(gate.openProgress * 0.16, gate.flashTime * 0.34);

    if (glowAlpha > 0.005) {
      const portalGlow = context.createRadialGradient(
        gate.x,
        top + 40,
        5,
        gate.x,
        top + 40,
        82,
      );
      portalGlow.addColorStop(0, `rgba(226, 218, 164, ${glowAlpha})`);
      portalGlow.addColorStop(0.55, `rgba(163, 205, 158, ${glowAlpha * 0.48})`);
      portalGlow.addColorStop(1, "rgba(163, 205, 158, 0)");
      context.save();
      context.globalCompositeOperation = "screen";
      context.fillStyle = portalGlow;
      context.fillRect(gate.x - 82, top - 22, 164, gate.floorY - top + 34);
      context.restore();
    }

    context.fillStyle = "#544a35";
    context.fillRect(gate.x - 25, top, 6, gate.floorY - top);
    context.fillRect(gate.x + 19, top, 6, gate.floorY - top);
    context.fillRect(gate.x - 30, top - 5, 60, 8);
    context.fillStyle = "#c2a56b";
    context.fillRect(gate.x - 27, top - 4, 54, 2);
    context.fillStyle = "#78684a";
    context.fillRect(gate.x - 29, gate.floorY - 3, 58, 4);

    const panelTop = gate.floorY - panelHeight - gate.openProgress * 104;
    if (gate.openProgress < 0.98) {
      const barrierAlpha = (1 - gate.openProgress) * (isActive ? 0.6 : 0.34);
      context.fillStyle = `rgba(208, 190, 132, ${barrierAlpha})`;
      context.fillRect(gate.x - 4, panelTop, 8, panelHeight);
      context.strokeStyle = `rgba(230, 213, 159, ${barrierAlpha + 0.12})`;
      context.lineWidth = 1.5;
      for (let wave = 0; wave < 3; wave += 1) {
        const waveY = panelTop + 16 + wave * 25;
        context.beginPath();
        context.moveTo(gate.x - 22, waveY);
        context.bezierCurveTo(
          gate.x - 9,
          waveY - 9,
          gate.x + 9,
          waveY + 9,
          gate.x + 22,
          waveY,
        );
        context.stroke();
      }
    }

    const ringPulse =
      1 + (isActive ? Math.sin(time * 4) * 0.08 : 0) + gate.flashTime * 0.1;
    const ringColor = isOpen ? "#c9dda5" : isActive ? "#e5cb8d" : "#899078";
    context.save();
    context.globalAlpha = 0.48 + gate.ringGlow * 0.52;
    context.strokeStyle = ringColor;
    context.lineWidth = isActive ? 3 : 2;
    context.beginPath();
    context.arc(ringX, ringY, 12 * ringPulse, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(ringX, ringY, 5, 0, Math.PI * 2);
    context.fillStyle = ringColor;
    context.fill();
    context.restore();

    context.fillStyle = isOpen ? "#d8e6b6" : "#d3c59c";
    context.font = "8px sans-serif";
    context.textAlign = "center";
    context.fillText(isOpen ? "OPEN" : `GATE ${index + 1}`, gate.x, gate.floorY + 17);
    drawGear(
      gears[index].x,
      gears[index].y,
      13,
      gate.gearAngle,
      isActive || gate.openTarget > 0,
    );
  }
}

function drawCarillonBell(bell, beamY) {
  const ringing = bell.ringTime > 0;
  const resultColor =
    bell.result === "incorrect"
      ? "#df8978"
      : bell.result === "correct"
        ? "#c8dfa9"
        : "#f2d48a";
  const swing = ringing ? Math.sin((1.25 - bell.ringTime) * 34) * 0.13 : 0;

  context.strokeStyle = "#69583c";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(bell.x, beamY + 8);
  context.lineTo(bell.x, bell.y - 14);
  context.stroke();

  context.save();
  context.translate(bell.x, bell.y);
  context.rotate(swing);
  context.fillStyle = "#8b7044";
  context.beginPath();
  context.moveTo(-5, -12);
  context.lineTo(5, -12);
  context.lineTo(7, -3);
  context.quadraticCurveTo(10, 5, 14, 8);
  context.quadraticCurveTo(0, 13, -14, 8);
  context.quadraticCurveTo(-10, 5, -7, -3);
  context.closePath();
  context.fill();

  const bellGradient = context.createLinearGradient(-9, -8, 9, 8);
  bellGradient.addColorStop(
    0,
    bell.resultTime > 0 ? resultColor : ringing ? "#f2d48a" : "#d2b56f",
  );
  bellGradient.addColorStop(0.52, "#b08d4e");
  bellGradient.addColorStop(1, "#755b35");
  context.fillStyle = bellGradient;
  context.beginPath();
  context.moveTo(-5, -12);
  context.lineTo(5, -12);
  context.lineTo(7, -3);
  context.quadraticCurveTo(10, 5, 13, 7);
  context.quadraticCurveTo(0, 11, -13, 7);
  context.quadraticCurveTo(-10, 5, -7, -3);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(255, 236, 184, 0.72)";
  context.lineWidth = 1;
  context.stroke();

  context.fillStyle = "#644c2e";
  context.beginPath();
  context.ellipse(0, 8, 3, 2, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  if (ringing) {
    const progress = 1.25 - bell.ringTime;
    context.strokeStyle =
      bell.result === "incorrect"
        ? `rgba(223, 137, 120, ${bell.ringTime / 1.25})`
        : `rgba(241, 220, 159, ${bell.ringTime / 1.25})`;
    context.lineWidth = 1.5;
    for (let side = -1; side <= 1; side += 2) {
      context.beginPath();
      context.arc(
        bell.x + side * (11 + progress * 9),
        bell.y - 2,
        9 + progress * 6,
        side < 0 ? -0.85 : Math.PI + 0.85,
        side < 0 ? 0.85 : Math.PI - 0.85,
      );
      context.stroke();
    }

    context.fillStyle = "#f4e7c2";
    context.font = "italic 15px Georgia, serif";
    context.textAlign = "center";
    context.fillText(
      bell.note,
      bell.x + Math.sin(progress * 9) * 7,
      bell.y - 19 - progress * 21,
    );
  }

  context.fillStyle = "#f1dfb3";
  context.font = "9px sans-serif";
  context.textAlign = "center";
  context.fillText(bell.note, bell.x, bell.y + 24);
}

function drawSecondaryCarillon(time) {
  const beamX = 612;
  const beamY = 279;
  const beamWidth = 202;
  const floorY = 435;

  context.fillStyle = "#493f2e";
  context.fillRect(beamX + 5, beamY + 5, beamWidth, 8);
  context.fillStyle = "#92754a";
  context.fillRect(beamX, beamY, beamWidth, 8);
  context.fillStyle = "#c2a56b";
  context.fillRect(beamX + 3, beamY + 1, beamWidth - 6, 2);

  for (const postX of [beamX + 7, beamX + beamWidth - 13]) {
    const height = floorY - beamY - 7;
    context.fillStyle = "#594832";
    context.fillRect(postX, beamY + 7, 7, height);
    context.fillStyle = "#a18858";
    context.fillRect(postX + 2, beamY + 8, 2, height - 3);
  }

  context.strokeStyle = "#6e5838";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(beamX + 13, beamY + 96);
  context.lineTo(beamX + 54, beamY + 12);
  context.moveTo(beamX + beamWidth - 13, beamY + 96);
  context.lineTo(beamX + beamWidth - 54, beamY + 12);
  context.stroke();

  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(814, 397);
  context.bezierCurveTo(821, 402, 835, 407, 850, 414);
  context.strokeStyle = "#786e53";
  context.lineWidth = 12;
  context.stroke();
  context.beginPath();
  context.moveTo(814, 397);
  context.bezierCurveTo(821, 402, 835, 407, 850, 414);
  context.strokeStyle = "rgba(151, 188, 165, 0.9)";
  context.lineWidth = 5;
  context.stroke();

  const secondGate = getLevelGates()[1];
  const turning =
    getLevelBells().some((bell) => bell.rack === "secondary" && bell.ringTime > 0) ||
    (secondGate && secondGate.openTarget > 0 && secondGate.openProgress < 0.99);
  context.save();
  context.translate(825, 412);
  if (turning && !document.documentElement.classList.contains("reduce-motion")) {
    context.rotate(time * 1.4);
  }
  context.strokeStyle = "#574631";
  context.lineWidth = 5;
  context.beginPath();
  context.arc(0, 0, 14, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = "#c0a36a";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, 0, 10, 0, Math.PI * 2);
  for (let spoke = 0; spoke < 8; spoke += 1) {
    const angle = (spoke / 8) * Math.PI * 2;
    context.moveTo(Math.cos(angle) * 3, Math.sin(angle) * 3);
    context.lineTo(Math.cos(angle) * 11, Math.sin(angle) * 11);
  }
  context.stroke();
  context.fillStyle = "#e0c47e";
  context.beginPath();
  context.arc(0, 0, 3.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawLinkedCarillons(time) {
  const beamY = 279;
  const reduceMotion = document.documentElement.classList.contains("reduce-motion");
  const racks = selectedLevel === FINAL_LEVEL ? finalCarillonRacks : hardCarillonRacks;
  const bellsForLevel = getLevelBells();
  const puzzles = getLevelPuzzles();
  const gates = getLevelGates();
  const nextNote = puzzles[activePuzzleIndex]?.notes[puzzleStep];

  for (let index = 0; index < racks.length; index += 1) {
    const rack = racks[index];
    const beamX = rack.beamX;
    const beamWidth = rack.beamWidth;
    const floorY = rack.floorY;
    const rackBells = bellsForLevel.filter((bell) => bell.rack === rack.id);
    const gate = gates[index];
    const active =
      rackBells.some((bell) => bell.note === nextNote || bell.ringTime > 0) ||
      gate.openTarget > 0;

    context.fillStyle = "#493f2e";
    context.fillRect(beamX + 5, beamY + 5, beamWidth, 8);
    context.fillStyle = "#92754a";
    context.fillRect(beamX, beamY, beamWidth, 8);
    context.fillStyle = "#c2a56b";
    context.fillRect(beamX + 3, beamY + 1, beamWidth - 6, 2);

    for (const postX of [beamX + 7, beamX + beamWidth - 13]) {
      const height = floorY - beamY - 7;
      context.fillStyle = "#594832";
      context.fillRect(postX, beamY + 7, 7, height);
      context.fillStyle = "#a18858";
      context.fillRect(postX + 2, beamY + 8, 2, height - 3);
    }

    context.strokeStyle = "#6e5838";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(beamX + 13, floorY - 20);
    context.lineTo(beamX + 54, beamY + 12);
    context.moveTo(beamX + beamWidth - 13, floorY - 20);
    context.lineTo(beamX + beamWidth - 54, beamY + 12);
    context.stroke();

    context.fillStyle = "#e0c47e";
    context.font = "600 8px sans-serif";
    context.textAlign = "center";
    context.fillText(rack.label, beamX + beamWidth / 2, beamY - 8);
    for (const bell of rackBells) {
      drawCarillonBell(bell, beamY);
    }
    drawGear(
      rack.gearX,
      rack.gearY,
      17,
      active && !reduceMotion ? time * 1.6 : 0,
      active,
    );
  }
}

function drawCarillonOverlay(beamY) {
  const nearbyBell = getNearbyBell();
  const promptBell = hoveredBell || nearbyBell;
  if (promptBell) {
    const prompt = hoveredBell
      ? `CLICK TO RING  ${promptBell.note}`
      : `E  ·  STRIKE  ${promptBell.note}`;
    context.font = "600 10px sans-serif";
    const promptWidth = context.measureText(prompt).width + 20;
    const promptX = clamp(promptBell.x - promptWidth / 2, 8, VIEW_WIDTH - promptWidth - 8);
    const promptY = beamY - 28;
    context.fillStyle = "rgba(20, 35, 25, 0.78)";
    context.fillRect(promptX, promptY, promptWidth, 19);
    context.fillStyle = "#e8d39e";
    context.textAlign = "center";
    context.fillText(prompt, promptX + promptWidth / 2, promptY + 13);
  }

  if (bellFeedbackTime > 0) {
    const fade = Math.min(1, bellFeedbackTime * 2);
    context.font = "600 13px sans-serif";
    const feedbackWidth = Math.max(200, context.measureText(bellFeedback).width + 28);
    context.globalAlpha = fade;
    context.fillStyle = "rgba(20, 35, 25, 0.8)";
    context.fillRect(VIEW_WIDTH / 2 - feedbackWidth / 2, 18, feedbackWidth, 34);
    context.fillStyle = "#f1dfb3";
    context.textAlign = "center";
    context.fillText(bellFeedback, VIEW_WIDTH / 2, 40);
    context.globalAlpha = 1;
  }
}

function drawCarillon(time) {
  if ([HARD_LEVEL, FINAL_LEVEL].includes(selectedLevel)) {
    drawLinkedCarillons(time);
    drawCarillonOverlay(279);
    return;
  }

  const beamX = 359;
  const beamY = 279;
  const beamWidth = 202;

  context.fillStyle = "#493f2e";
  context.fillRect(beamX + 5, beamY + 5, beamWidth, 8);
  context.fillStyle = "#92754a";
  context.fillRect(beamX, beamY, beamWidth, 8);
  context.fillStyle = "#c2a56b";
  context.fillRect(beamX + 3, beamY + 1, beamWidth - 6, 2);

  for (const postX of [beamX + 7, beamX + beamWidth - 13]) {
    context.fillStyle = "#594832";
    context.fillRect(postX, beamY + 7, 7, 106);
    context.fillStyle = "#a18858";
    context.fillRect(postX + 2, beamY + 8, 2, 103);
  }

  context.strokeStyle = "#6e5838";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(beamX + 13, beamY + 73);
  context.lineTo(beamX + 54, beamY + 12);
  context.moveTo(beamX + beamWidth - 13, beamY + 73);
  context.lineTo(beamX + beamWidth - 54, beamY + 12);
  context.stroke();

  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(552, 382);
  context.bezierCurveTo(580, 387, 607, 406, 650, 412);
  context.strokeStyle = "#786e53";
  context.lineWidth = 13;
  context.stroke();
  context.beginPath();
  context.moveTo(552, 382);
  context.bezierCurveTo(580, 387, 607, 406, 650, 412);
  context.strokeStyle = "rgba(151, 188, 165, 0.9)";
  context.lineWidth = 6;
  context.stroke();

  context.save();
  context.translate(566, 373);
  if (getLevelBells().some((bell) => bell.ringTime > 0)) {
    context.rotate(time * 1.4);
  }
  context.strokeStyle = "#574631";
  context.lineWidth = 5;
  context.beginPath();
  context.arc(0, 0, 15, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = "#c0a36a";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, 0, 11, 0, Math.PI * 2);
  for (let spoke = 0; spoke < 8; spoke += 1) {
    const angle = (spoke / 8) * Math.PI * 2;
    context.moveTo(Math.cos(angle) * 3, Math.sin(angle) * 3);
    context.lineTo(Math.cos(angle) * 12, Math.sin(angle) * 12);
  }
  context.stroke();
  context.fillStyle = "#e0c47e";
  context.beginPath();
  context.arc(0, 0, 3.5, 0, Math.PI * 2);
  context.fill();
  context.restore();

  if ([MEDIUM_LEVEL, FLOOD_LEVEL].includes(selectedLevel)) {
    drawSecondaryCarillon(time);
  }

  for (const bell of getLevelBells()) {
    drawCarillonBell(bell, beamY);
  }

  drawCarillonOverlay(beamY);
}

function drawEnvironment(time) {
  const scene = LEVEL_SCENES[selectedLevel] || LEVEL_SCENES["THE WOODLAND EDGE"];
  const still = document.documentElement.classList.contains("reduce-motion");
  const animationTime = still ? 0 : time;
  const mountains = scene.mountains || [
    { points: [[0, 280], [112, 198], [190, 236], [335, 118], [461, 225], [592, 158], [735, 241], [864, 177], [960, 233]], color: "#738071" },
    { points: [[0, 309], [108, 244], [214, 275], [352, 185], [474, 269], [608, 207], [731, 269], [835, 218], [960, 280]], color: "#526b54" },
  ];
  const terraces = scene.terraces || {
    firstY: 308,
    gap: 47,
    height: 42,
    colors: ["#375b3d", "#426b43", "#33573b", "#4b7145", "#365b3d"],
  };
  const sky = scene.sky || ["#7c897d", "#596d59", "#243c2c"];
  const trees = scene.trees || [
    { x: 62, y: 354, scale: 1.3, kind: "broadleaf", color: "#294632" },
    { x: 137, y: 328, scale: 0.82, kind: "broadleaf", color: "#38593a" },
    { x: 898, y: 353, scale: 1.36, kind: "broadleaf", color: "#253e2e" },
    { x: 828, y: 330, scale: 0.8, kind: "broadleaf", color: "#3c5a3b" },
  ];
  const gradient = context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, sky[0]);
  gradient.addColorStop(0.47, sky[1]);
  gradient.addColorStop(1, sky[2]);
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  const glowX = 390 + (scene.seed % 8) * 24;
  const glowY = 166 + (scene.seed % 5) * 12;
  const glow = context.createRadialGradient(glowX, glowY, 10, glowX, glowY, 440);
  glow.addColorStop(0, scene.glow || "rgba(211, 190, 132, 0.3)");
  glow.addColorStop(1, "rgba(211, 190, 132, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  drawCloud(((110 + animationTime * 5 + scene.mistOffset) % 1160) - 100, 77 + (scene.seed % 4) * 12, 1.05, 0.48);
  drawCloud(((568 + animationTime * 3 + scene.seed * 2) % 1180) - 110, 128 + (scene.seed % 3) * 10, 0.72, 0.36);

  for (const mountain of mountains) {
    drawMountain(mountain.points, mountain.color);
  }
  for (const peak of scene.snowcaps || []) {
    context.beginPath();
    context.moveTo(peak[0][0], peak[0][1]);
    for (let index = 1; index < peak.length; index += 1) {
      context.lineTo(peak[index][0], peak[index][1]);
    }
    context.closePath();
    context.fillStyle = "rgba(225, 230, 218, 0.48)";
    context.fill();
  }
  for (const fall of scene.falls || [{ x: 766, top: 151, height: 219, width: 35 }]) {
    drawWaterfall(fall.x, fall.top, fall.height, fall.width);
  }

  context.beginPath();
  const land = scene.land || [[0, 300], [180, 268], [348, 301], [530, 333], [704, 294], [837, 272], [960, 306]];
  context.moveTo(land[0][0], land[0][1]);
  for (let index = 1; index < land.length - 1; index += 1) {
    const point = land[index];
    const nextPoint = land[index + 1];
    context.quadraticCurveTo(
      point[0],
      point[1],
      (point[0] + nextPoint[0]) / 2,
      (point[1] + nextPoint[1]) / 2,
    );
  }
  context.lineTo(land[land.length - 1][0], land[land.length - 1][1]);
  context.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  context.lineTo(0, VIEW_HEIGHT);
  context.closePath();
  context.fillStyle = scene.landColor || "#294732";
  context.fill();

  for (let index = 0; index < 5; index += 1) {
    drawTerrace(
      terraces.firstY + index * terraces.gap,
      terraces.height,
      index + scene.seed,
      terraces.colors,
    );
  }

  drawStoneChannels();
  for (const tree of trees) {
    drawTree(tree.x, tree.y, tree.scale, tree.color, tree.trunkColor || "#473e2e", tree.kind);
  }

  context.fillStyle = "rgba(18, 38, 26, 0.38)";
  context.fillRect(0, 500, VIEW_WIDTH, 40);
  drawWalkablePlatforms();
  drawAcousticMechanisms(animationTime);
  drawCarillon(animationTime);
  drawFloodwater(animationTime);
  drawFloodChannels(animationTime);
  drawRain(animationTime);
  drawSceneParticles();
  drawTutorialGuide();
  drawInterconnectedGuide();
  drawHardGuide();
}

function drawPlayer() {
  const reduceMotion = document.documentElement.classList.contains("reduce-motion");
  const crouched = player.crouching && player.grounded;
  const walking = player.grounded
    ? clamp(Math.abs(player.velocityX) / player.speed, 0, 1)
    : 0;
  const walkBlend = reduceMotion ? 0 : walking;
  const idleBlend = player.grounded && walking < 0.03 && !reduceMotion ? 1 : 0;
  const breath = Math.sin(player.animationTime * 2.2) * 0.8 * idleBlend;
  const bodyBob = Math.abs(Math.sin(player.walkTime * 2)) * 2.1 * walkBlend;
  const impact = reduceMotion ? 0 : player.landingImpact;
  const bodyOffset = breath - bodyBob + impact * 1.5;
  const torsoLean =
    reduceMotion || !player.grounded
      ? 0
      : clamp(player.velocityX / player.speed, -1, 1) * 0.055 +
        Math.sin(player.animationTime * 1.1) * 0.018 * idleBlend;
  const bodyTop = crouched ? -25 : -31;
  const headY = crouched ? -31 : -36;
  const airborne = !player.grounded;
  const jumpLift =
    airborne && !reduceMotion ? clamp(-player.velocityY / 555, -0.5, 1) : 0;

  context.beginPath();
  context.ellipse(
    player.x,
    player.y + 3,
    airborne ? 14 - Math.min(4, Math.abs(player.y - GROUND_Y) * 0.025) : 14,
    4,
    0,
    0,
    Math.PI * 2,
  );
  context.fillStyle = `rgba(12, 27, 19, ${airborne ? 0.25 : 0.42})`;
  context.fill();

  context.save();
  context.translate(player.x, player.y);
  context.scale(player.facing, 1);
  context.rotate(torsoLean);
  context.lineCap = "round";
  context.lineJoin = "round";

  for (let index = 0; index < 2; index += 1) {
    const side = index === 0 ? -1 : 1;
    const hipX = side * 5;
    const phase = player.walkTime + (index === 0 ? 0 : Math.PI);
    const swing = Math.sin(phase) * 7 * walkBlend;
    const lift = Math.max(0, Math.cos(phase)) * 4.5 * walkBlend;
    const kneeX = airborne
      ? hipX + side * (2 + jumpLift * 2)
      : hipX + swing * 0.35;
    const kneeY = airborne
      ? -7 - jumpLift * 1.5
      : -6 + bodyOffset * 0.35 - lift * 0.35;
    const footX = airborne ? hipX + side * (4 + jumpLift * 2) : hipX + swing;
    const footY = airborne ? -3 - jumpLift * 2 : -lift;

    context.strokeStyle = "#453d2f";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(hipX, -12 + bodyOffset * 0.45);
    context.lineTo(kneeX, kneeY);
    context.lineTo(footX, footY);
    context.stroke();

    context.strokeStyle = "#c5aa70";
    context.lineWidth = 3.5;
    context.beginPath();
    context.moveTo(footX - 2, footY);
    context.lineTo(footX + side * 4, footY);
    context.stroke();
  }

  context.save();
  context.translate(0, bodyOffset);
  context.scale(1, 1 - impact * 0.035);
  context.strokeStyle = "#b9935f";
  context.lineWidth = 4;
  context.beginPath();
  const armSwing = !airborne ? Math.sin(player.walkTime + Math.PI) * 6 * walkBlend : 0;
  const leftHandX = airborne ? -13 : -12 - armSwing;
  const rightHandX = airborne ? 13 : 12 + armSwing;
  const handY = airborne ? -25 - jumpLift * 2 : -9;
  context.moveTo(-9, -18);
  context.lineTo(leftHandX, handY);
  context.moveTo(9, -18);
  context.lineTo(rightHandX, handY);
  context.stroke();
  context.fillStyle = "#d8bd8c";
  context.beginPath();
  context.arc(leftHandX, handY, 2.3, 0, Math.PI * 2);
  context.arc(rightHandX, handY, 2.3, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = player.color;
  context.beginPath();
  context.moveTo(-8, bodyTop + 3);
  context.quadraticCurveTo(0, bodyTop - 1, 8, bodyTop + 3);
  context.lineTo(10, -11);
  context.quadraticCurveTo(0, -7, -10, -11);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(244, 224, 172, 0.82)";
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(-4, bodyTop + 6);
  context.lineTo(3, -14);
  context.stroke();

  context.beginPath();
  context.arc(0, headY, 8, 0, Math.PI * 2);
  context.fillStyle = "#d8bd8c";
  context.fill();
  context.beginPath();
  context.arc(0, headY - 2, 8.5, Math.PI, Math.PI * 2);
  context.lineTo(8, headY + 1);
  context.quadraticCurveTo(0, headY + 5, -8, headY + 1);
  context.closePath();
  context.fillStyle = "#344b35";
  context.fill();

  const blinkPhase = player.animationTime % 5.2;
  const blinking = !reduceMotion && blinkPhase > 0.12 && blinkPhase < 0.24;
  context.strokeStyle = "#f4e8c5";
  context.lineWidth = 1.2;
  context.beginPath();
  if (blinking) {
    context.moveTo(1.5, headY + 1);
    context.lineTo(4.5, headY + 1);
  } else {
    context.arc(3, headY + 1, 1.1, 0, Math.PI * 2);
  }
  context.stroke();
  context.restore();
  context.restore();
}

function render() {
  drawEnvironment(sceneTime);
  drawPlayer();
  if (victoryAnimation) drawGrandVictory();
}

function showPanel(panelId, trigger) {
  const panel = document.getElementById(panelId);
  panel.hidden = false;
  panel.returnFocus = trigger;
  panel.querySelector(".dialog-close").focus({ preventScroll: true });
}

function closePanel(panel) {
  panel.hidden = true;
  const trigger = panel.returnFocus;
  if (trigger) trigger.focus({ preventScroll: true });
}

function pauseGame() {
  if (!isPlaying) return;

  isPlaying = false;
  isPaused = true;
  keys.clear();
  jumpQueued = false;
  pointer.active = false;
  hoveredBell = null;
  document.getElementById("pause-level").textContent = selectedLevel;
  document.getElementById("pause-button").setAttribute("aria-pressed", "true");
  document.getElementById("pause-button").setAttribute("aria-label", "Resume game");
  pauseScreen.hidden = false;
  document.getElementById("resume-button").focus({ preventScroll: true });
}

function resumeGame() {
  if (!isPaused) return;

  isPaused = false;
  isPlaying = true;
  pauseScreen.hidden = true;
  document.getElementById("pause-button").setAttribute("aria-pressed", "false");
  document.getElementById("pause-button").setAttribute("aria-label", "Pause game");
  document.getElementById("pause-button").focus({ preventScroll: true });
}

function openLevelSelectionFromGame() {
  isPlaying = false;
  isPaused = false;
  victoryAnimation = null;
  keys.clear();
  jumpQueued = false;
  pointer.active = false;
  hoveredBell = null;
  pauseScreen.hidden = true;
  completionScreen.hidden = true;
  gameScreen.hidden = true;
  menuScreen.hidden = false;
  window.scrollTo(0, 0);
  showPanel("levels-panel", document.getElementById("play-button"));
}

function startGame() {
  if (!isLevelUnlocked(selectedLevel)) {
    selectedLevel = TUTORIAL_LEVEL;
    refreshProgressUI();
    return;
  }

  completionScreen.hidden = true;
  document.getElementById("completion-reward").hidden = true;
  pauseScreen.hidden = true;
  completionScreen.classList.remove("is-victory", "is-failure");
  isPaused = false;
  document.getElementById("pause-button").setAttribute("aria-pressed", "false");
  document.getElementById("pause-button").setAttribute("aria-label", "Pause game");
  document.getElementById("game-level").textContent = selectedLevel;
  document.getElementById("game-hint").innerHTML =
    selectedLevel === FLOOD_LEVEL
      ? "Solve each chord to open a sluice and drain the basin. <span>·</span> Jump onto terraces to stay above the rising water."
      : selectedLevel === FINAL_LEVEL
        ? "← / → or A / D walk <span>·</span> ↑ / Space jump <span>·</span> Solve four motifs before the storm surge reaches the terraces."
      : selectedLevel === HARD_LEVEL
        ? "← / → or A / D walk <span>·</span> ↑ / Space jump <span>·</span> Carry each phrase across three linked carillons."
      : "← / → or A / D to walk <span>·</span> ↑ / Space to jump <span>·</span> Follow the chord notes at top left";
  player.x = 76;
  player.y = GROUND_Y;
  player.velocityX = 0;
  player.velocityY = 0;
  player.grounded = true;
  player.groundedOn = null;
  player.walkTime = 0;
  player.animationTime = 0;
  player.landingImpact = 0;
  player.crouching = false;
  jumpQueued = false;
  keys.clear();
  pointer.active = false;
  hoveredBell = null;
  bellFeedback = "";
  bellFeedbackTime = 0;
  activePuzzleIndex = 0;
  puzzleStep = 0;
  puzzleStatus = "ready";
  puzzleStatusTime = 0;
  victoryAnimation = null;
  sceneParticles.length = 0;
  floodState.waterLevel = FLOOD_START_LEVEL;
  floodState.drainTarget = null;
  floodState.riseRate =
    selectedLevel === FINAL_LEVEL ? 5 : selectedLevel === HARD_LEVEL ? 4.2 : 2.8;
  floodState.divertedCount = 0;
  floodState.stabilized = false;
  tutorialProgress.walked = false;
  tutorialProgress.jumped = false;
  tutorialProgress.rang = false;
  [...bells, ...hardBells, ...finalBells].forEach((bell) => {
    bell.ringTime = 0;
    bell.result = "ready";
    bell.resultTime = 0;
    bell.strikes = 0;
  });
  acousticGates.forEach((gate) => {
    gate.openProgress = 0;
    gate.openTarget = 0;
    gate.ringGlow = 0;
    gate.gearAngle = 0;
    gate.flashTime = 0;
  });
  finalGates.forEach((gate) => {
    gate.openProgress = 0;
    gate.openTarget = 0;
    gate.ringGlow = 0;
    gate.gearAngle = 0;
    gate.flashTime = 0;
  });
  lastWaterStatus = "";
  updatePuzzleStatus();
  updateWaterStatus();
  refreshAmbientGains();
  menuScreen.hidden = true;
  gameScreen.hidden = false;
  isPlaying = true;
  window.scrollTo(0, 0);
  canvas.focus({ preventScroll: true });
}

function finishLevel() {
  isPlaying = false;
  isPaused = false;
  pauseScreen.hidden = true;
  keys.clear();
  jumpQueued = false;
  pointer.active = false;
  const completion = recordLevelCompletion();
  const completionReward = document.getElementById("completion-reward");
  const levelReward = LEVEL_REWARDS[selectedLevel];
  const rewardMessages = [];
  if (levelReward) {
    rewardMessages.push(
      `${completion.newlyCompleted ? "NEW KEEPSAKE" : "KEEPSAKE"} · ${levelReward.reward}`,
    );
  }
  if (completion.newlyUnlockedLevel) {
    rewardMessages.push(`NEXT LEVEL OPEN · ${completion.newlyUnlockedLevel}`);
  }
  for (const achievement of completion.newlyEarned) {
    if (achievement.type !== "level") {
      rewardMessages.push(`ACHIEVEMENT · ${achievement.title} · ${achievement.reward}`);
    }
  }
  completionReward.textContent = rewardMessages.join("  /  ") || "SCENIC PATH COMPLETE";
  completionReward.hidden = false;
  if (selectedLevel === FINAL_LEVEL) {
    const reducedMotion = document.documentElement.classList.contains("reduce-motion");
    victoryAnimation = { elapsed: 0, duration: reducedMotion ? 1.8 : 5.2 };
    completionScreen.classList.remove("is-failure");
    completionScreen.classList.add("is-victory");
    completionScreen.hidden = true;
    return;
  }

  const isTutorial = selectedLevel === TUTORIAL_LEVEL;
  const isFloodLevel = selectedLevel === FLOOD_LEVEL;
  const isHardLevel = selectedLevel === HARD_LEVEL;
  document.getElementById("completion-eyebrow").textContent = isTutorial
    ? "LESSON COMPLETE"
    : isFloodLevel
      ? "BASIN STABILIZED"
      : isHardLevel
        ? "CONFLUENCE COMPLETE"
      : "PATH COMPLETE";
  document.getElementById("completion-title").textContent = isTutorial
    ? "You found the harmony."
    : isFloodLevel
      ? "The water finds its way."
      : isHardLevel
        ? "The ridges answer together."
      : "The carillon sings.";
  document.getElementById("completion-message").textContent = isTutorial
    ? "You walked, jumped, played the C major chord, and opened your first acoustic gate."
    : isFloodLevel
      ? "All three sluices are open, the flood has receded, and the terraces are safe."
      : isHardLevel
        ? "Three carillons are linked, each ridge gate is open, and the storm has eased."
      : "Every chord is complete, and all the acoustic gates stand open.";
  completionScreen.classList.remove("is-failure");
  completionScreen.classList.add("is-victory");
  completionScreen.hidden = false;
  document.getElementById("completion-replay").focus({ preventScroll: true });
}

function drawGrandVictory() {
  if (!victoryAnimation) return;

  const progress = clamp(victoryAnimation.elapsed / victoryAnimation.duration, 0, 1);
  const reduceMotion = document.documentElement.classList.contains("reduce-motion");
  const pulse = reduceMotion ? 0.5 : 0.5 + Math.sin(victoryAnimation.elapsed * 4) * 0.18;
  const glow = context.createRadialGradient(480, 246, 30, 480, 246, 490);
  glow.addColorStop(0, `rgba(224, 196, 126, ${0.22 + pulse * 0.08})`);
  glow.addColorStop(1, "rgba(224, 196, 126, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  if (!reduceMotion) {
    for (let rackIndex = 0; rackIndex < finalCarillonRacks.length; rackIndex += 1) {
      const rack = finalCarillonRacks[rackIndex];
      const originX = rack.beamX + rack.beamWidth / 2;
      const originY = 250;
      for (let ring = 0; ring < 3; ring += 1) {
        const radius =
          24 + ((victoryAnimation.elapsed * 95 + ring * 43 + rackIndex * 21) % 150);
        const alpha = clamp(1 - (radius - 24) / 150, 0, 0.7);
        context.beginPath();
        context.arc(originX, originY, radius, 0, Math.PI * 2);
        context.strokeStyle = `rgba(238, 216, 159, ${alpha})`;
        context.lineWidth = 2;
        context.stroke();
      }

      for (let spark = 0; spark < 18; spark += 1) {
        const age = victoryAnimation.elapsed - (spark % 6) * 0.12;
        if (age < 0) continue;
        const travel = (age % 2.4) / 2.4;
        const angle = spark * 2.399 + rackIndex * 0.62;
        const distance = 14 + travel * 112;
        const x = originX + Math.cos(angle) * distance;
        const y = originY + Math.sin(angle) * distance * 0.68;
        const alpha = 1 - travel;
        context.beginPath();
        context.arc(x, y, 1.4 + (spark % 3) * 0.35, 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 237, 188, ${alpha})`;
        context.fill();
      }
    }
  }

  context.textAlign = "center";
  context.fillStyle = `rgba(15, 30, 21, ${0.5 * (1 - progress)})`;
  context.fillRect(128, 178, 704, 102);
  context.font = "600 27px Georgia, serif";
  context.fillStyle = "#fff0c8";
  context.fillText("THE MONSOON BECOMES MUSIC", VIEW_WIDTH / 2, 220);
  context.font = "600 11px sans-serif";
  context.fillStyle = "#e7d29a";
  context.fillText("FOUR CARILLONS  ·  FOUR GATES  ·  ONE SONG", VIEW_WIDTH / 2, 249);
}

function updateGrandVictory(deltaTime) {
  if (!victoryAnimation) return;

  victoryAnimation.elapsed += deltaTime;
  if (victoryAnimation.elapsed < victoryAnimation.duration) return;

  victoryAnimation = null;
  document.getElementById("completion-eyebrow").textContent = "THE MONSOON CROWN";
  document.getElementById("completion-title").textContent = "The whole valley sings.";
  document.getElementById("completion-message").textContent =
    "Four carillons, four open gates, and a storm turned to song. You have brought the monsoon to harmony.";
  completionScreen.classList.remove("is-failure");
  completionScreen.classList.add("is-victory");
  completionScreen.hidden = false;
  document.getElementById("completion-replay").focus({ preventScroll: true });
}

function failFloodLevel() {
  if (!isPlaying) return;

  isPlaying = false;
  isPaused = false;
  victoryAnimation = null;
  pauseScreen.hidden = true;
  keys.clear();
  jumpQueued = false;
  pointer.active = false;
  const isHardLevel = selectedLevel === HARD_LEVEL;
  const isFinalLevel = selectedLevel === FINAL_LEVEL;
  document.getElementById("completion-eyebrow").textContent =
    isFinalLevel
      ? "THE CROWN GATE FLOODED"
      : isHardLevel
        ? "THE RIDGE CHANNELS FLOODED"
        : "THE BASIN OVERFLOWED";
  document.getElementById("completion-title").textContent =
    isFinalLevel
      ? "The storm broke the chain."
      : isHardLevel
        ? "The ridge gates fell silent."
        : "The rain rose too high.";
  document.getElementById("completion-message").textContent =
    isFinalLevel
      ? "The surge reached the crown terraces before all four gates were opened. Rebuild the gear chain and play each motif sooner."
      : isHardLevel
        ? "The rising water overtook the ridge before all three gates were opened. Retry the linked motifs and keep moving to higher ground."
        : "The flood reached the terraces before all three sluices were opened. Try again and keep moving to higher ground.";
  completionScreen.classList.remove("is-victory");
  completionScreen.classList.add("is-failure");
  document.getElementById("completion-reward").hidden = true;
  completionScreen.hidden = false;
  document.getElementById("completion-replay").focus({ preventScroll: true });
}

function updateSoundControls() {
  const stateLabel = soundEnabled ? "on" : "off";
  soundState.textContent = stateLabel;
  gameSoundState.textContent = stateLabel;
  soundSwitch.setAttribute("aria-checked", String(soundEnabled));
  bellSoundSwitch.setAttribute("aria-checked", String(bellSoundEnabled));
  rainSoundSwitch.setAttribute("aria-checked", String(rainSoundEnabled));
  waterSoundSwitch.setAttribute("aria-checked", String(waterSoundEnabled));
  masterVolume.value = String(Math.round(masterVolumeLevel * 100));
  masterVolumeValue.value = `${Math.round(masterVolumeLevel * 100)}%`;
  soundButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(soundEnabled));
    button.setAttribute(
      "aria-label",
      `Turn game sounds ${soundEnabled ? "off" : "on"}`,
    );
  });
}

function createAmbientChannel(buffer, highPassFrequency, lowPassFrequency) {
  const source = audioContext.createBufferSource();
  const highPass = audioContext.createBiquadFilter();
  const lowPass = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  source.buffer = buffer;
  source.loop = true;
  highPass.type = "highpass";
  highPass.frequency.value = highPassFrequency;
  lowPass.type = "lowpass";
  lowPass.frequency.value = lowPassFrequency;
  gain.gain.value = 0.0001;
  source.connect(highPass);
  highPass.connect(lowPass);
  lowPass.connect(gain);
  gain.connect(audioContext.destination);
  source.start();
  return gain;
}

function createAmbientSounds() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return false;

  audioContext = new AudioContextConstructor();
  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 3, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < channel.length; index += 1) {
    channel[index] = (Math.random() * 2 - 1) * 0.45;
  }

  rainGain = createAmbientChannel(buffer, 580, 6200);
  waterGain = createAmbientChannel(buffer, 90, 1150);
  return true;
}

function refreshAmbientGains() {
  if (!audioContext || !rainGain || !waterGain) return;

  const now = audioContext.currentTime;
  const rainLevel = isWaterChallengeLevel() ? 1 : 0.72;
  const waterLevel = isWaterChallengeLevel()
    ? 1.16
    : selectedLevel === "THE WATERFALL PASS"
      ? 1.05
      : 0.56;
  const rainTarget =
    soundEnabled && rainSoundEnabled ? 0.046 * masterVolumeLevel * rainLevel : 0.0001;
  const waterTarget =
    soundEnabled && waterSoundEnabled ? 0.034 * masterVolumeLevel * waterLevel : 0.0001;
  rainGain.gain.setTargetAtTime(rainTarget, now, 0.32);
  waterGain.gain.setTargetAtTime(waterTarget, now, 0.45);
}

async function setSoundEnabled(enabled) {
  audioNotice.textContent = "";
  if (!enabled) {
    soundEnabled = false;
    soundNeedsActivation = false;
    updateSoundControls();
    refreshAmbientGains();
    saveSettings();
    return;
  }

  try {
    if (!audioContext && !createAmbientSounds()) {
      soundEnabled = false;
      soundNeedsActivation = false;
      updateSoundControls();
      saveSettings();
      audioNotice.textContent = "Sound is not supported in this browser.";
      return;
    }
    if (audioContext.state === "suspended") await audioContext.resume();
    soundEnabled = true;
    soundNeedsActivation = false;
    updateSoundControls();
    refreshAmbientGains();
    saveSettings();
  } catch (error) {
    soundEnabled = false;
    soundNeedsActivation = false;
    const failedContext = audioContext;
    audioContext = null;
    rainGain = null;
    waterGain = null;
    updateSoundControls();
    saveSettings();
    audioNotice.textContent = "Sound could not be started. Please check your browser audio settings.";
    console.error("Unable to start the game soundscape.", error);
    if (failedContext) {
      failedContext.close().catch((closeError) => {
        console.error("Unable to close the failed audio context.", closeError);
      });
    }
  }
}

function activateRestoredSound(event) {
  if (!soundNeedsActivation) return;
  if (
    event.target instanceof Element &&
    event.target.closest(".sound-toggle, .sound-switch")
  ) {
    return;
  }
  soundNeedsActivation = false;
  setSoundEnabled(true);
}

window.addEventListener("pointerdown", activateRestoredSound, { capture: true });
window.addEventListener("keydown", activateRestoredSound, { capture: true });

soundButtons.forEach((button) => {
  button.addEventListener("click", () => setSoundEnabled(!soundEnabled));
});

soundSwitch.addEventListener("click", () => setSoundEnabled(!soundEnabled));
bellSoundSwitch.addEventListener("click", () => {
  bellSoundEnabled = !bellSoundEnabled;
  updateSoundControls();
  saveSettings();
});
rainSoundSwitch.addEventListener("click", () => {
  rainSoundEnabled = !rainSoundEnabled;
  updateSoundControls();
  refreshAmbientGains();
  saveSettings();
});
waterSoundSwitch.addEventListener("click", () => {
  waterSoundEnabled = !waterSoundEnabled;
  updateSoundControls();
  refreshAmbientGains();
  saveSettings();
});
masterVolume.addEventListener("input", () => {
  masterVolumeLevel = Number(masterVolume.value) / 100;
  masterVolumeValue.value = `${masterVolume.value}%`;
  refreshAmbientGains();
  saveSettings();
});

document.getElementById("play-button").addEventListener("click", startGame);
document.getElementById("pause-button").addEventListener("click", pauseGame);
document.getElementById("resume-button").addEventListener("click", resumeGame);
document.getElementById("restart-button").addEventListener("click", startGame);
document.getElementById("pause-restart-button").addEventListener("click", startGame);
document.getElementById("pause-levels-button").addEventListener("click", openLevelSelectionFromGame);
document.getElementById("completion-replay").addEventListener("click", () => {
  startGame();
});
document.getElementById("completion-levels").addEventListener("click", openLevelSelectionFromGame);
document.getElementById("back-button").addEventListener("click", () => {
  isPlaying = false;
  isPaused = false;
  victoryAnimation = null;
  pauseScreen.hidden = true;
  pointer.active = false;
  hoveredBell = null;
  jumpQueued = false;
  keys.clear();
  gameScreen.hidden = true;
  menuScreen.hidden = false;
  window.scrollTo(0, 0);
  document.getElementById("play-button").focus({ preventScroll: true });
});

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.panel === "achievements-panel") refreshProgressUI();
    showPanel(button.dataset.panel, button);
  });
});

document.querySelectorAll(".panel-backdrop").forEach((panel) => {
  panel.addEventListener("click", (event) => {
    if (panel === completionScreen) return;
    if (panel === pauseScreen) {
      if (event.target === panel) resumeGame();
      return;
    }
    if (event.target === panel || event.target.closest(".dialog-close")) {
      closePanel(panel);
    }
  });
});

document.querySelectorAll(".level-card").forEach((button) => {
  button.addEventListener("click", () => {
    if (!isLevelUnlocked(button.dataset.level)) return;
    selectedLevel = button.dataset.level;
    document.getElementById("menu-scene-title").textContent =
      `${button.querySelector(".level-card__number").textContent} — ${selectedLevel}`;
    document.querySelectorAll(".level-card").forEach((card) => {
      card.classList.toggle("is-selected", card === button);
    });
    refreshAmbientGains();
    closePanel(document.getElementById("levels-panel"));
  });
});

motionSwitch.addEventListener("click", () => {
  const reduceMotion = motionSwitch.getAttribute("aria-checked") !== "true";
  reduceMotionEnabled = reduceMotion;
  motionSwitch.setAttribute("aria-checked", String(reduceMotion));
  document.documentElement.classList.toggle("reduce-motion", reduceMotion);
  saveSettings();
});

motionSwitch.setAttribute("aria-checked", String(reduceMotionEnabled));
document.documentElement.classList.toggle("reduce-motion", reduceMotionEnabled);
updateSoundControls();
if (claimEligibleAchievements().length > 0) saveProgress();
refreshProgressUI();

window.addEventListener("keydown", (event) => {
  if (event.code === "Escape") {
    if (isPlaying) {
      pauseGame();
      return;
    }
    if (isPaused) {
      resumeGame();
      return;
    }
    const openPanel = document.querySelector(".panel-backdrop:not([hidden])");
    if (openPanel && openPanel !== completionScreen) closePanel(openPanel);
  }
  if (event.code === "KeyP" && (isPlaying || isPaused)) {
    event.preventDefault();
    if (isPlaying) pauseGame();
    else resumeGame();
    return;
  }
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", "KeyE"].includes(event.code) &&
    isPlaying
  ) {
    event.preventDefault();
  }
  if (isPlaying) {
    if (event.code === "KeyE" && !event.repeat) {
      const bell = getNearbyBell();
      if (bell) {
        strikeBell(bell);
      } else {
        bellFeedback = "MOVE CLOSER TO THE CARILLON";
        bellFeedbackTime = 1.2;
      }
    }
    if (!event.repeat && ["ArrowUp", "Space"].includes(event.code)) {
      jumpQueued = true;
    }
    if (event.code === "ArrowDown" && player.groundedOn) {
      player.y += 3;
      player.velocityY = 80;
      player.grounded = false;
      player.groundedOn = null;
    }
    keys.add(event.code);
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

window.addEventListener("blur", () => {
  keys.clear();
  jumpQueued = false;
  if (isPlaying) pauseGame();
});

function activatePointer(event) {
  const position = pointerPosition(event);
  pointer.x = position.x;
  pointer.y = position.y;
  pointer.active = true;
}

canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  const position = pointerPosition(event);
  const bell = getBellAtPoint(position);
  if (bell) {
    pointer.active = false;
    hoveredBell = bell;
    strikeBell(bell);
  } else {
    activatePointer(event);
  }
});

canvas.addEventListener("pointermove", (event) => {
  hoveredBell = getBellAtPoint(pointerPosition(event));
  canvas.style.cursor = hoveredBell ? "pointer" : "crosshair";
  if (pointer.active) activatePointer(event);
});

canvas.addEventListener("pointerleave", () => {
  if (!pointer.active) hoveredBell = null;
});

canvas.addEventListener("pointerup", (event) => {
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
});

canvas.addEventListener("pointercancel", () => {
  pointer.active = false;
});

let previousTime = 0;

function gameLoop(currentTime) {
  const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.1);
  previousTime = currentTime;
  if (isPlaying || victoryAnimation) sceneTime += deltaTime;

  if (isPlaying) {
    const previousPuzzleStatusTime = puzzleStatusTime;
    updatePlayer(deltaTime);
    if (previousPuzzleStatusTime > 0 && puzzleStatusTime === 0) {
      updatePuzzleStatus();
    }
    updateFloodwater(deltaTime);
    updateWaterStatus();
    updateAcousticMechanisms(deltaTime);
    if (
      isPlaying &&
      activePuzzleIndex >= getLevelPuzzles().length &&
      getLevelGates().every((gate) => gate.openProgress >= 0.985) &&
      (!isWaterChallengeLevel() ||
        (floodState.stabilized &&
          floodState.waterLevel >= FLOOD_START_LEVEL - 0.1))
    ) {
      finishLevel();
    }
  }
  if (isPlaying || victoryAnimation) updateSceneParticles(deltaTime);
  updateGrandVictory(deltaTime);
  if (isPlaying || victoryAnimation) {
    render();
  }
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
