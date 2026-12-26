export class MechanismLane {
  constructor(index, x, y, redlineRpm) {
    this.index = index;
    this.x = x;
    this.y = y;
    this.redlineRpm = redlineRpm;
    this.rpm = 32;
    this.targetRpm = 32;
    this.flywheelAngle = 0;
    this.gearAngle = 0;
    this.ringAngle = 0;
    this.brakeActive = false;
    this.pulseRadius = 0;
  }

  update(dt, isActive, inputState, sensitivity, gearTransferRate) {
    const accelRate = 48 * sensitivity;
    if (isActive) {
      if (inputState.right) this.targetRpm += accelRate * dt;
      if (inputState.left) this.targetRpm -= accelRate * dt;
    }

    // Natural mechanical drift upward under load
    this.targetRpm += (isActive ? 5.5 : 8.5) * dt;

    if (this.brakeActive) {
      this.targetRpm -= 85 * dt;
    }

    this.targetRpm = Math.max(10, Math.min(100, this.targetRpm));
    this.rpm += (this.targetRpm - this.rpm) * Math.min(1, dt * 7);

    const omega = (this.rpm / 60) * Math.PI * 2;
    this.flywheelAngle += omega * dt;
    this.gearAngle -= omega * 0.75 * dt;
    this.ringAngle += omega * 0.45 * dt;

    if (this.pulseRadius > 0) {
      this.pulseRadius += 260 * dt;
      if (this.pulseRadius > 170) this.pulseRadius = 0;
    }

    // Optimal governing band transfers momentum cleanly to puzzle rings
    const inSweetSpot = this.rpm >= 40 && this.rpm <= this.redlineRpm - 4;
    const overRedline = this.rpm > this.redlineRpm;

    return {
      progressGain: inSweetSpot ? gearTransferRate * dt : this.rpm > 25 ? gearTransferRate * 0.25 * dt : 0,
      heatDelta: overRedline ? (this.rpm - this.redlineRpm) * 1.45 * dt : -14 * dt,
    };
  }
}

export class MarginaliaInk {
  constructor(x, y, targetX, targetY, speed) {
    this.x = x;
    this.y = y;
    this.targetX = targetX;
    this.targetY = targetY;
    this.speed = speed;
    this.radius = 14 + Math.random() * 8;
    this.alpha = 0.85;
    this.alive = true;
  }

  update(dt) {
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.x += (dx / dist) * this.speed * dt;
    this.y += (dy / dist) * this.speed * dt;

    if (dist < 42) {
      this.alive = false;
      return true; // Reached mechanism
    }
    return false;
  }
}
