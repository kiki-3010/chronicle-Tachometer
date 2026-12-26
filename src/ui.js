import { LEVELS } from "./config.js";
import { soundEngine } from "./audio.js";

export class UIManager {
  constructor(saveData, handlers) {
    this.saveData = saveData;
    this.handlers = handlers;

    this.screens = {
      menu: document.getElementById("menu-screen"),
      level: document.getElementById("level-screen"),
      settings: document.getElementById("settings-screen"),
      howto: document.getElementById("howto-screen"),
      result: document.getElementById("result-screen"),
      exit: document.getElementById("exit-screen"),
    };

    this.levelGrid = document.getElementById("level-grid");
    this.brightnessInput = document.getElementById("setting-brightness");
    this.sensitivityInput = document.getElementById("setting-sensitivity");
    this.soundInput = document.getElementById("setting-sound");
    this.hintsInput = document.getElementById("setting-hints");
    this.valBrightness = document.getElementById("val-brightness");
    this.valSensitivity = document.getElementById("val-sensitivity");

    this.resultTitle = document.getElementById("result-title");
    this.resultMessage = document.getElementById("result-message");
    this.btnResultNext = document.getElementById("btn-result-next");

    this._bindEvents();
    this.applySettings();
  }

  _bindEvents() {
    document.getElementById("btn-play").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.renderLevelSelect();
      this.showScreen("level");
    });

    document.getElementById("btn-how-to-play").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.showScreen("howto");
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.syncSettingsInputs();
      this.showScreen("settings");
    });

    document.getElementById("btn-exit").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.showScreen("exit");
    });

    document.getElementById("btn-level-back").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.showScreen("menu");
    });

    document.getElementById("btn-howto-back").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.showScreen("menu");
    });

    document.getElementById("btn-exit-return").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.showScreen("menu");
    });

    this.brightnessInput.addEventListener("input", () => {
      this.saveData.settings.brightness = Number(this.brightnessInput.value);
      this.applySettings();
    });

    this.sensitivityInput.addEventListener("input", () => {
      this.saveData.settings.keySensitivity = Number(this.sensitivityInput.value);
      this.applySettings();
    });

    this.soundInput.addEventListener("change", () => {
      this.saveData.settings.soundEnabled = this.soundInput.checked;
      this.applySettings();
    });

    this.hintsInput.addEventListener("change", () => {
      this.saveData.settings.showHints = this.hintsInput.checked;
      this.applySettings();
    });

    document.getElementById("btn-settings-back").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.handlers.onSaveSettings(this.saveData);
      this.showScreen("menu");
    });

    document.getElementById("btn-reset-progress").addEventListener("click", () => {
      this.saveData = this.handlers.onResetProgress();
      this.syncSettingsInputs();
      this.applySettings();
      this.renderLevelSelect();
    });

    document.getElementById("btn-result-retry").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.hideAllScreens();
      this.handlers.onRestartLevel();
    });

    document.getElementById("btn-result-next").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.hideAllScreens();
      this.handlers.onNextLevel();
    });

    document.getElementById("btn-result-menu").addEventListener("click", () => {
      soundEngine.playGearClick();
      this.handlers.onStopGame();
      this.showScreen("menu");
    });
  }

  syncSettingsInputs() {
    const { brightness, keySensitivity, soundEnabled, showHints } = this.saveData.settings;
    this.brightnessInput.value = String(brightness);
    this.sensitivityInput.value = String(keySensitivity);
    this.soundInput.checked = Boolean(soundEnabled);
    this.hintsInput.checked = Boolean(showHints);
  }

  applySettings() {
    const { brightness, keySensitivity, soundEnabled } = this.saveData.settings;
    document.documentElement.style.setProperty("--brightness", `${brightness}%`);
    this.valBrightness.textContent = `${brightness}%`;
    this.valSensitivity.textContent = `${Number(keySensitivity).toFixed(1)}x`;
    soundEngine.setEnabled(soundEnabled);
  }

  renderLevelSelect() {
    this.levelGrid.innerHTML = "";
    LEVELS.forEach((lvl) => {
      const unlocked = lvl.id <= this.saveData.unlockedLevel;
      const completed = this.saveData.completedLevels.includes(lvl.id);

      const card = document.createElement("div");
      card.className = `level-card${unlocked ? "" : " locked"}`;

      const statusText = completed ? "Sealed (Completed)" : unlocked ? "Unlocked" : "Locked";
      card.innerHTML = `
        <h3>${lvl.title}</h3>
        <p>${lvl.description}</p>
        <p><strong>Status:</strong> ${statusText}</p>
      `;

      const btn = document.createElement("button");
      btn.className = `btn ${unlocked ? "primary" : ""}`;
      btn.disabled = !unlocked;
      btn.textContent = unlocked ? "Enter Folio" : "Locked";
      btn.addEventListener("click", () => {
        soundEngine.playGearClick();
        this.hideAllScreens();
        this.handlers.onStartLevel(lvl.id);
      });

      card.appendChild(btn);
      this.levelGrid.appendChild(card);
    });
  }

  showScreen(name) {
    this.hideAllScreens();
    if (this.screens[name]) {
      this.screens[name].classList.add("active");
    }
  }

  hideAllScreens() {
    Object.values(this.screens).forEach((el) => el.classList.remove("active"));
  }

  showResult({ won, title, message, hasNextLevel }) {
    this.resultTitle.textContent = title;
    this.resultMessage.textContent = message;
    this.btnResultNext.style.display = won && hasNextLevel ? "inline-block" : "none";
    this.showScreen("result");
  }
}
