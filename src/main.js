import { LEVELS } from "./config.js";
import { ChronicleGame } from "./game.js";
import { loadSaveData, resetSaveData, saveGameData } from "./storage.js";
import { UIManager } from "./ui.js";

let saveData = loadSaveData();
let currentLevelId = 1;

const canvas = document.getElementById("game-canvas");

const game = new ChronicleGame(
  canvas,
  () => saveData.settings,
  ({ won, levelId, elapsed, reason }) => {
    if (won) {
      if (!saveData.completedLevels.includes(levelId)) {
        saveData.completedLevels.push(levelId);
      }
      if (levelId >= saveData.unlockedLevel && levelId < LEVELS.length) {
        saveData.unlockedLevel = levelId + 1;
      }
      saveGameData(saveData);
    }

    ui.showResult({
      won,
      title: won ? "Folio Sealed!" : "Mechanism Failed",
      message: `${reason} (Time: ${elapsed.toFixed(1)}s)`,
      hasNextLevel: levelId < LEVELS.length,
    });
  }
);

const ui = new UIManager(saveData, {
  onStartLevel: (levelId) => {
    currentLevelId = levelId;
    game.startLevel(levelId);
  },
  onRestartLevel: () => {
    game.startLevel(currentLevelId);
  },
  onNextLevel: () => {
    const nextId = Math.min(LEVELS.length, currentLevelId + 1);
    currentLevelId = nextId;
    game.startLevel(nextId);
  },
  onStopGame: () => {
    game.stop();
  },
  onSaveSettings: (updated) => {
    saveData = updated;
    saveGameData(saveData);
  },
  onResetProgress: () => {
    saveData = resetSaveData();
    return saveData;
  },
});

ui.showScreen("menu");
