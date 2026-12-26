import { CANVAS_HEIGHT, CANVAS_WIDTH, LEVELS } from "./config.js";
import { soundEngine } from "./audio.js";
import { MarginaliaInk, MechanismLane } from "./entities.js";

export class ChronicleGame {
  constructor(canvas, getSettings, onLevelEnd) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.getSettings = getSettings;
    this.onLevelEnd = onLevelEnd;

    this.running = false;
    this.paused = false;
    this.level = LEVELS[0];
    this.lanes = [];
    this.activeLaneIndex = 0;
    this.inkBlobs = [];
    this.progress = 0;
    this.heat = 0;
    this.inkCorruption = 0;
    this.inkTimer = 0;
    this.redlineTickTimer = 0;
    this.elapsed = 0;
    this.lastTime = 0;
    this.rafId = null;

    this.input = { left: false, right: false };
    this._bindInput();
  }

  _bindInput() {
    window.addEventListener("keydown", (e) => {
      if (!this.running) return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.input.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") this.input.right = true;
      if (e.code === "Space") {
        e.preventDefault();
        this.triggerBrake(true);
      }
      if (e.code === "Digit1") this.setActiveLane(0);
      if (e.code === "Digit2" && this.lanes.length > 1) this.setActiveLane(1);
      if (e.code === "Tab" && this.lanes.length > 1) {
        e.preventDefault();
        this.setActiveLane((this.activeLaneIndex + 1) % this.lanes.length);
      }
      if (e.code === "KeyR") {
        this.startLevel(this.level.id);
      }
      if (e.code === "Escape") {
        this.paused = !this.paused;
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.input.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") this.input.right = false;
      if (e.code === "Space") this.triggerBrake(false);
    });

    this.canvas.addEventListener("mousedown", (e) => {
      if (!this.running || this.paused) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
      const my = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;

      // Click ink blobs directly to blot them
      let blotted = false;
      for (const blob of this.inkBlobs) {
        if (Math.hypot(mx - blob.x, my - blob.y) <= blob.radius + 12) {
          blob.alive = false;
          blotted = true;
          soundEngine.playGearClick();
        }
      }
      if (blotted) return;

      // Click a lane to select it and pulse brake
      if (this.lanes.length > 1) {
        this.activeLaneIndex = mx < CANVAS_WIDTH / 2 ? 0 : 1;
      }
      this.triggerBrake(true);
    });

    window.addEventListener("mouseup", () => {
      if (this.running) this.triggerBrake(false);
    });
  }

  setActiveLane(index) {
    if (index >= 0 && index < this.lanes.length) {
      this.activeLaneIndex = index;
      soundEngine.playGearClick();
    }
  }

  triggerBrake(active) {
    const lane = this.lanes[this.activeLaneIndex];
    if (!lane) return;
    if (active && !lane.brakeActive) {
      lane.pulseRadius = 30;
      soundEngine.playBrake();
      // Shockwave clears nearby ink
      for (const blob of this.inkBlobs) {
        if (Math.hypot(blob.x - lane.x, blob.y - lane.y) < 165) {
          blob.alive = false;
        }
      }
    }
    lane.brakeActive = active;
  }

  startLevel(levelId) {
    this.level = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.running = true;
    this.paused = false;
    this.progress = 0;
    this.heat = 0;
    this.inkCorruption = 0;
    this.inkBlobs = [];
    this.inkTimer = 0;
    this.elapsed = 0;
    this.activeLaneIndex = 0;

    if (this.level.lanes === 1) {
      this.lanes = [new MechanismLane(0, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20, this.level.redlineRpm)];
    } else {
      this.lanes = [
        new MechanismLane(0, CANVAS_WIDTH * 0.3, CANVAS_HEIGHT / 2 + 25, this.level.redlineRpm),
        new MechanismLane(1, CANVAS_WIDTH * 0.7, CANVAS_HEIGHT / 2 + 25, this.level.redlineRpm),
      ];
    }

    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _loop(timestamp) {
    if (!this.running) return;
    const dt = Math.min(0.05, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    if (!this.paused) {
      this._update(dt);
    }
    this._render();

    if (this.running) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  _update(dt) {
    this.elapsed += dt;
    const settings = this.getSettings();
    let totalProgress = 0;
    let totalHeatDelta = 0;

    this.lanes.forEach((lane, idx) => {
      const res = lane.update(
        dt,
        idx === this.activeLaneIndex,
        this.input,
        settings.keySensitivity,
        this.level.gearTransferRate / this.lanes.length
      );
      totalProgress += res.progressGain;
      totalHeatDelta += res.heatDelta;
    });

    this.progress = Math.min(this.level.targetProgress, this.progress + totalProgress);
    this.heat = Math.max(0, Math.min(100, this.heat + totalHeatDelta));

    if (totalHeatDelta > 0) {
      this.redlineTickTimer += dt;
      if (this.redlineTickTimer >= 0.35) {
        this.redlineTickTimer = 0;
        soundEngine.playRedlineTick();
      }
    }

    // Spawn fading marginalia ink from manuscript borders
    this.inkTimer += dt;
    if (this.inkTimer >= this.level.inkSpawnRate) {
      this.inkTimer = 0;
      const targetLane = this.lanes[Math.floor(Math.random() * this.lanes.length)];
      const edge = Math.floor(Math.random() * 4);
      let sx = 0;
      let sy = 0;
      if (edge === 0) {
        sx = Math.random() * CANVAS_WIDTH;
        sy = 40;
      } else if (edge === 1) {
        sx = CANVAS_WIDTH - 40;
        sy = Math.random() * CANVAS_HEIGHT;
      } else if (edge === 2) {
        sx = Math.random() * CANVAS_WIDTH;
        sy = CANVAS_HEIGHT - 40;
      } else {
        sx = 40;
        sy = Math.random() * CANVAS_HEIGHT;
      }
      this.inkBlobs.push(new MarginaliaInk(sx, sy, targetLane.x, targetLane.y, this.level.inkSpeed));
    }

    for (const blob of this.inkBlobs) {
      const hitMechanism = blob.update(dt);
      if (hitMechanism) {
        this.inkCorruption = Math.min(100, this.inkCorruption + 22);
      }
    }
    this.inkBlobs = this.inkBlobs.filter((b) => b.alive);

    // Win / Lose checks
    if (this.progress >= this.level.targetProgress) {
      this.running = false;
      soundEngine.playWin();
      this.onLevelEnd({
        won: true,
        levelId: this.level.id,
        elapsed: this.elapsed,
        reason: "All puzzle rings aligned and the parchment seal is complete.",
      });
    } else if (this.heat >= 100) {
      this.running = false;
      soundEngine.playLose();
      this.onLevelEnd({
        won: false,
        levelId: this.level.id,
        elapsed: this.elapsed,
        reason: "Coupled flywheels exceeded redline limits and seized.",
      });
    } else if (this.inkCorruption >= 100) {
      this.running = false;
      soundEngine.playLose();
      this.onLevelEnd({
        won: false,
        levelId: this.level.id,
        elapsed: this.elapsed,
        reason: "Fading marginalia ink overwhelmed the manuscript stage.",
      });
    }
  }

  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Illuminated manuscript background
    ctx.fillStyle = "#f4e7c8";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Ruled margin lines
    ctx.strokeStyle = "rgba(158, 42, 43, 0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, CANVAS_WIDTH - 56, CANVAS_HEIGHT - 56);

    ctx.strokeStyle = "rgba(197, 150, 56, 0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, CANVAS_WIDTH - 72, CANVAS_HEIGHT - 72);

    // Draw each tachometer lane
    this.lanes.forEach((lane, idx) => {
      const isActive = idx === this.activeLaneIndex;
      this._drawLane(ctx, lane, isActive);
    });

    // Draw marginalia ink blobs
    for (const blob of this.inkBlobs) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(blob.x, blob.y, blob.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(38, 26, 20, 0.85)";
      ctx.fill();
      ctx.strokeStyle = "#9e2a2b";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    this._drawHUD(ctx);

    if (this.paused) {
      ctx.fillStyle = "rgba(26, 20, 16, 0.55)";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = "#f7ecd2";
      ctx.font = "bold 38px Georgia";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED (Press Esc to Resume)", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    }
  }

  _drawLane(ctx, lane, isActive) {
    ctx.save();
    ctx.translate(lane.x, lane.y);

    if (isActive) {
      ctx.beginPath();
      ctx.arc(0, 0, 155, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(197, 150, 56, 0.65)";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (lane.pulseRadius > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, lane.pulseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(197, 150, 56, 0.55)";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Neighboring puzzle ring
    ctx.save();
    ctx.rotate(lane.ringAngle);
    ctx.beginPath();
    ctx.arc(0, 0, 126, 0, Math.PI * 2);
    ctx.strokeStyle = "#5c4430";
    ctx.lineWidth = 10;
    ctx.setLineDash([22, 12]);
    ctx.stroke();
    ctx.restore();

    // Coupled flywheel
    ctx.save();
    ctx.rotate(lane.flywheelAngle);
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.fillStyle = lane.rpm > lane.redlineRpm ? "#b53435" : "#d9b468";
    ctx.fill();
    ctx.strokeStyle = "#2b1d12";
    ctx.lineWidth = 4;
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(82, 0);
      ctx.stroke();
    }
    ctx.restore();

    // Parchment-seal center & tachometer needle
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fillStyle = lane.brakeActive ? "#9e2a2b" : "#f7ecd2";
    ctx.fill();
    ctx.strokeStyle = "#2b1d12";
    ctx.lineWidth = 3;
    ctx.stroke();

    const needleAngle = -Math.PI * 0.75 + (lane.rpm / 100) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleAngle) * 68, Math.sin(needleAngle) * 68);
    ctx.strokeStyle = lane.rpm > lane.redlineRpm ? "#9e2a2b" : "#2b1d12";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#2b1d12";
    ctx.font = "bold 16px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(`${Math.round(lane.rpm)} RPM`, 0, 175);
    ctx.font = "13px Georgia";
    ctx.fillText(`Redline: ${lane.redlineRpm} RPM`, 0, 196);

    ctx.restore();
  }

  _drawHUD(ctx) {
    ctx.fillStyle = "#2b1d12";
    ctx.font = "bold 20px Georgia";
    ctx.textAlign = "left";
    ctx.fillText(this.level.title, 54, 70);

    // Bars: Seal Progress, Flywheel Heat, Marginalia Ink
    this._drawBar(ctx, 54, 88, 250, 16, this.progress / 100, "#2d6a4f", `Seal Progress: ${Math.round(this.progress)}%`);
    this._drawBar(ctx, 340, 88, 250, 16, this.heat / 100, "#9e2a2b", `Flywheel Heat: ${Math.round(this.heat)}%`);
    this._drawBar(ctx, 626, 88, 250, 16, this.inkCorruption / 100, "#2b1d12", `Ink Corruption: ${Math.round(this.inkCorruption)}%`);

    if (this.getSettings().showHints) {
      ctx.font = "14px Georgia";
      ctx.fillStyle = "#5c4430";
      ctx.textAlign = "center";
      ctx.fillText(
        "A/D or Arrows: Govern RPM  |  Space/Click: Parchment-Seal Brake (Clears Ink)  |  1/2 or Tab: Switch Lane  |  R: Restart",
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT - 48
      );
    }
  }

  _drawBar(ctx, x, y, w, h, ratio, color, label) {
    ctx.fillStyle = "#dfd0aa";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
    ctx.strokeStyle = "#2b1d12";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = "#2b1d12";
    ctx.font = "bold 12px Georgia";
    ctx.textAlign = "left";
    ctx.fillText(label, x, y + h + 15);
  }
}
