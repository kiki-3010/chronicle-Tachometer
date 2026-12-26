export const CANVAS_WIDTH = 1100;
export const CANVAS_HEIGHT = 680;

export const DEFAULT_SETTINGS = {
  brightness: 100,
  keySensitivity: 1.0,
  soundEnabled: true,
  showHints: true,
};

export const LEVELS = [
  {
    id: 1,
    title: "Folio I: Controlled Tutorial Room",
    description:
      "Master basic parchment-seal tachometer alignment to keep coupled flywheels below redline limits before fading marginalia ink begins cycling.",
    lanes: 1,
    redlineRpm: 78,
    targetProgress: 100,
    inkSpawnRate: 4.5,
    inkSpeed: 28,
    gearTransferRate: 14,
    heatDecay: 16,
  },
  {
    id: 2,
    title: "Folio II: Split-Lane Dual-Target",
    description:
      "Keep coupled flywheels below redline limits across split lanes as coupled gears transfer momentum to neighboring puzzle rings under tighter timing.",
    lanes: 2,
    redlineRpm: 72,
    targetProgress: 100,
    inkSpawnRate: 2.8,
    inkSpeed: 40,
    gearTransferRate: 11,
    heatDecay: 12,
  },
];
