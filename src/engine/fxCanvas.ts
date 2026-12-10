import { FACTIONS } from '../data/factions';
import type { FactionId } from '../data/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'spark' | 'ring' | 'shard' | 'leaf' | 'dust' | 'star' | 'pillar';
  rotation: number;
  vRot: number;
}

interface Projectile {
  sx: number;
  sy: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  arcHeight: number;
  progress: number;
  speed: number;
  delay: number;
  color: string;
  secondary: string;
  faction: FactionId;
  isSuper: boolean;
  kind: 'fireball' | 'icelance' | 'leafblade';
}

interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  secondary: string;
  life: number;
  maxLife: number;
  width: number;
  kind: 'lightning' | 'laser' | 'skybolt';
  segments?: Array<{ x: number; y: number }>;
  branches?: Array<Array<{ x: number; y: number }>>;
}

interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  secondary: string;
  life: number;
  maxLife: number;
}

export class FxCanvasController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private beams: BeamEffect[] = [];
  private slashes: SlashEffect[] = [];
  private screenFlash = { alpha: 0, color: '#ffffff' };
  private speedlineAlpha = 0;
  private speedlineColor = '#ffd23f';
  private rafId: number | null = null;
  private lastTime = 0;

  private readonly p1Anchor = { x: 470, y: 390 };
  private readonly p2Anchor = { x: 1450, y: 390 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    this.seedAmbient();
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private seedAmbient(): void {
    for (let i = 0; i < 32; i++) {
      this.particles.push({
        x: Math.random() * 1920,
        y: Math.random() * 640,
        vx: (Math.random() - 0.5) * 18,
        vy: -14 - Math.random() * 24,
        gravity: 0,
        size: 2 + Math.random() * 2.8,
        life: Math.random() * 3,
        maxLife: 3.2 + Math.random() * 2.5,
        color: Math.random() < 0.5 ? '#ff9f43' : '#7dd3fc',
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private buildLightningPath(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    jitter = 52,
    steps = 11,
  ): Array<{ x: number; y: number }> {
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const bx = x1 + (x2 - x1) * t;
      const by = y1 + (y2 - y1) * t;
      const spread = Math.sin(t * Math.PI) * jitter;
      pts.push({
        x: bx + (Math.random() - 0.5) * spread * 0.7,
        y: by + (Math.random() - 0.5) * spread * 1.5,
      });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  /** Ground dust puff when a fighter lunges forward */
  private spawnGroundDust(actor: 0 | 1): void {
    const origin = actor === 0 ? this.p1Anchor : this.p2Anchor;
    const dir = actor === 0 ? -1 : 1;
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: origin.x + (Math.random() - 0.5) * 80,
        y: origin.y + 165,
        vx: dir * (70 + Math.random() * 180),
        vy: -25 - Math.random() * 70,
        gravity: 80,
        size: 16 + Math.random() * 20,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.2,
        color: 'rgba(200, 218, 255, 0.55)',
        shape: 'dust',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  /** Trigger distinct 5-faction signature attack VFX */
  public spawnAttack(
    actor: 0 | 1,
    faction: FactionId,
    isSuper = false,
    combo = 1,
  ): void {
    const f = FACTIONS[faction];
    const from = actor === 0 ? this.p1Anchor : this.p2Anchor;
    const to = actor === 0 ? this.p2Anchor : this.p1Anchor;
    const targetSide: 0 | 1 = actor === 0 ? 1 : 0;

    this.spawnGroundDust(actor);

    if (isSuper || combo >= 3) {
      this.speedlineAlpha = isSuper ? 0.85 : 0.45;
      this.speedlineColor = f.secondaryColor;
    }

    if (faction === 'volt') {
      // Instant fractal lightning chain from attacker to target!
      const mainSeg = this.buildLightningPath(
        from.x,
        from.y - 25,
        to.x,
        to.y - 20,
        isSuper ? 95 : 58,
        13,
      );
      const branches = [1, 2].map(() => {
        const mid = mainSeg[3 + Math.floor(Math.random() * 5)];
        return this.buildLightningPath(
          mid.x,
          mid.y,
          mid.x + (Math.random() - 0.5) * 260,
          mid.y + (Math.random() - 0.5) * 220,
          35,
          5,
        );
      });
      this.beams.push({
        x1: from.x,
        y1: from.y - 25,
        x2: to.x,
        y2: to.y - 20,
        color: f.primaryColor,
        secondary: '#ffffff',
        life: 0,
        maxLife: isSuper ? 0.52 : 0.3,
        width: isSuper ? 14 : 7,
        kind: 'lightning',
        segments: mainSeg,
        branches,
      });

      if (isSuper) {
        // 3 sky-to-ground thunderbolts smashing down on target
        [-110, 0, 110].forEach((ox) => {
          this.beams.push({
            x1: to.x + ox,
            y1: 0,
            x2: to.x + ox,
            y2: to.y + 150,
            color: '#ffd23f',
            secondary: '#ffffff',
            life: 0,
            maxLife: 0.58,
            width: 16,
            kind: 'skybolt',
            segments: this.buildLightningPath(to.x + ox, 0, to.x + ox, to.y + 150, 70, 10),
          });
        });
        this.screenFlash = { alpha: 0.45, color: '#fff4a8' };
      }
      this.triggerImpact(targetSide, faction, isSuper);
      return;
    }

    if (faction === 'mecha') {
      // High-energy instant plasma laser beam across the arena!
      this.beams.push({
        x1: from.x + (actor === 0 ? 70 : -70),
        y1: from.y - 30,
        x2: to.x,
        y2: to.y - 25,
        color: f.primaryColor,
        secondary: '#ffffff',
        life: 0,
        maxLife: isSuper ? 0.58 : 0.32,
        width: isSuper ? 56 : 24,
        kind: 'laser',
      });
      // Charging shockwave ring at muzzle
      this.particles.push({
        x: from.x + (actor === 0 ? 70 : -70),
        y: from.y - 30,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: isSuper ? 55 : 28,
        life: 0,
        maxLife: 0.32,
        color: f.secondaryColor,
        shape: 'ring',
        rotation: 0,
        vRot: 0,
      });
      if (isSuper) {
        this.screenFlash = { alpha: 0.38, color: '#e2d8ff' };
      }
      this.triggerImpact(targetSide, faction, isSuper);
      return;
    }

    if (faction === 'frost') {
      // Triple staggered ice lances (5 on Super!)
      const count = isSuper ? 5 : 3;
      for (let i = 0; i < count; i++) {
        this.projectiles.push({
          sx: from.x,
          sy: from.y - 70 + i * 32,
          x: from.x,
          y: from.y - 70 + i * 32,
          tx: to.x + (Math.random() - 0.5) * 60,
          ty: to.y - 50 + (i % 3) * 35,
          arcHeight: (i - 1) * 28,
          progress: 0,
          speed: isSuper ? 4.4 : 5.2,
          delay: i * 0.045,
          color: f.primaryColor,
          secondary: f.secondaryColor,
          faction,
          isSuper,
          kind: 'icelance',
        });
      }
      if (isSuper) this.screenFlash = { alpha: 0.35, color: '#b8f1ff' };
      return;
    }

    if (faction === 'verdant') {
      // Dual curved emerald energy blades sweeping high & low
      const arcs = isSuper ? [-165, -75, 75, 165] : [-115, 115];
      arcs.forEach((arc, i) => {
        this.projectiles.push({
          sx: from.x,
          sy: from.y - 25,
          x: from.x,
          y: from.y - 25,
          tx: to.x,
          ty: to.y - 20,
          arcHeight: arc,
          progress: 0,
          speed: isSuper ? 3.5 : 4.2,
          delay: i * 0.04,
          color: f.primaryColor,
          secondary: f.secondaryColor,
          faction,
          isSuper,
          kind: 'leafblade',
        });
      });
      if (isSuper) this.screenFlash = { alpha: 0.32, color: '#c9ffb8' };
      return;
    }

    // Default / Solar: Blazing fireballs + fire pillar explosion
    const count = isSuper ? 3 : 1;
    for (let i = 0; i < count; i++) {
      this.projectiles.push({
        sx: from.x,
        sy: from.y - 30 - i * 24,
        x: from.x,
        y: from.y - 30 - i * 24,
        tx: to.x,
        ty: to.y - 20,
        arcHeight: isSuper ? -140 - i * 50 : -75,
        progress: 0,
        speed: isSuper ? 3.4 : 4.6,
        delay: i * 0.07,
        color: f.primaryColor,
        secondary: f.secondaryColor,
        faction,
        isSuper,
        kind: 'fireball',
      });
    }
    if (isSuper) this.screenFlash = { alpha: 0.42, color: '#ffb03a' };
  }

  /** Dramatic anime impact burst: star flash + diagonal slash + double rings + faction debris */
  private triggerImpact(side: 0 | 1, faction: FactionId, isSuper: boolean): void {
    const f = FACTIONS[faction];
    const origin = side === 0 ? this.p1Anchor : this.p2Anchor;

    // 1. Crisp white 4-point anime hit-flash star
    this.particles.push({
      x: origin.x,
      y: origin.y - 25,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: isSuper ? 185 : 105,
      life: 0,
      maxLife: isSuper ? 0.28 : 0.18,
      color: '#ffffff',
      shape: 'star',
      rotation: (Math.random() - 0.5) * 0.4,
      vRot: 0,
    });

    // 2. Diagonal crescent slash arc(s)
    const slashCount = isSuper ? 3 : 1;
    for (let s = 0; s < slashCount; s++) {
      this.slashes.push({
        x: origin.x + (Math.random() - 0.5) * 50,
        y: origin.y - 30 + (Math.random() - 0.5) * 50,
        angle: -0.7 + s * 1.1 + (Math.random() - 0.5) * 0.4,
        radius: isSuper ? 210 : 135,
        color: f.primaryColor,
        secondary: '#ffffff',
        life: 0,
        maxLife: isSuper ? 0.34 : 0.22,
      });
    }

    // 3. Erupting energy pillar on Solar / Super hits
    if (isSuper || faction === 'solar') {
      this.particles.push({
        x: origin.x,
        y: origin.y + 150,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: isSuper ? 190 : 95,
        life: 0,
        maxLife: isSuper ? 0.48 : 0.3,
        color: f.primaryColor,
        shape: 'pillar',
        rotation: 0,
        vRot: 0,
      });
    }

    // 4. Double concentric shockwave rings
    [0, 1].forEach((ringIdx) => {
      this.particles.push({
        x: origin.x,
        y: origin.y - 20,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: ringIdx === 0 ? 30 : 12,
        life: 0,
        maxLife: isSuper ? 0.46 - ringIdx * 0.08 : 0.34 - ringIdx * 0.06,
        color: ringIdx === 0 ? '#ffffff' : f.primaryColor,
        shape: 'ring',
        rotation: 0,
        vRot: 0,
      });
    });

    // 5. High-velocity faction sparks/shards/leaves
    const shape: Particle['shape'] =
      faction === 'frost'
        ? 'shard'
        : faction === 'verdant'
          ? 'leaf'
          : 'spark';
    const count = isSuper ? 56 : 28;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = (isSuper ? 280 : 190) + Math.random() * (isSuper ? 680 : 450);
      this.particles.push({
        x: origin.x,
        y: origin.y - 20,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 90,
        gravity: faction === 'verdant' ? 140 : 480,
        size: (isSuper ? 10 : 7) + Math.random() * 11,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.36,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? f.primaryColor : f.secondaryColor,
        shape,
        rotation: angle,
        vRot: (Math.random() - 0.5) * 12,
      });
    }
  }

  public spawnHeal(side: 0 | 1): void {
    const origin = side === 0 ? this.p1Anchor : this.p2Anchor;
    this.particles.push({
      x: origin.x,
      y: origin.y + 150,
      vx: 0,
      vy: 0,
      gravity: 0,
      size: 130,
      life: 0,
      maxLife: 0.52,
      color: '#4cd964',
      shape: 'pillar',
      rotation: 0,
      vRot: 0,
    });
    for (let i = 0; i < 24; i++) {
      this.particles.push({
        x: origin.x + (Math.random() - 0.5) * 200,
        y: origin.y + 120 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 35,
        vy: -160 - Math.random() * 180,
        gravity: -40,
        size: 6 + Math.random() * 8,
        life: 0,
        maxLife: 0.72 + Math.random() * 0.32,
        color: i % 2 === 0 ? '#4cd964' : '#d9ffe0',
        shape: 'star',
        rotation: 0,
        vRot: 4,
      });
    }
  }

  public spawnFreeze(side: 0 | 1): void {
    this.triggerImpact(side, 'frost', true);
  }

  private update(dt: number): void {
    if (this.screenFlash.alpha > 0) {
      this.screenFlash.alpha = Math.max(0, this.screenFlash.alpha - dt * 2.2);
    }
    if (this.speedlineAlpha > 0) {
      this.speedlineAlpha = Math.max(0, this.speedlineAlpha - dt * 1.4);
    }

    // Update beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.beams.splice(i, 1);
      } else if (b.kind === 'lightning' && Math.random() < 0.45) {
        // Re-jitter lightning each frame for crackling live electricity!
        b.segments = this.buildLightningPath(b.x1, b.y1, b.x2, b.y2, 55, 11);
      }
    }

    // Update slashes
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life += dt;
      if (s.life >= s.maxLife) this.slashes.splice(i, 1);
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (pr.delay > 0) {
        pr.delay -= dt;
        continue;
      }
      pr.progress += dt * pr.speed;
      const t = Math.min(1, pr.progress);
      pr.x = pr.sx + (pr.tx - pr.sx) * t;
      pr.y = pr.sy + (pr.ty - pr.sy) * t + Math.sin(t * Math.PI) * pr.arcHeight;

      // Dense rich trail particles
      const trailCount = pr.isSuper ? 4 : 2;
      for (let k = 0; k < trailCount; k++) {
        this.particles.push({
          x: pr.x + (Math.random() - 0.5) * 28,
          y: pr.y + (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 90,
          vy: (Math.random() - 0.5) * 90,
          gravity: 0,
          size: pr.isSuper ? 12 : 7,
          life: 0,
          maxLife: 0.24,
          color: k === 0 ? '#ffffff' : k === 1 ? pr.secondary : pr.color,
          shape:
            pr.kind === 'icelance'
              ? 'shard'
              : pr.kind === 'leafblade'
                ? 'leaf'
                : 'spark',
          rotation: Math.random() * Math.PI * 2,
          vRot: 8,
        });
      }

      if (pr.progress >= 1) {
        const targetSide: 0 | 1 = pr.tx > 960 ? 1 : 0;
        this.triggerImpact(targetSide, pr.faction, pr.isSuper);
        this.projectiles.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.shape === 'ring') {
        p.size += dt * 620;
      } else if (p.shape === 'pillar' || p.shape === 'star') {
        // stationary animated shapes
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        if (p.shape === 'dust') p.size += dt * 28;
      }
    }

    // Subtle floating arena embers
    if (this.particles.length < 24) {
      this.particles.push({
        x: Math.random() * 1920,
        y: 620,
        vx: (Math.random() - 0.5) * 18,
        vy: -16 - Math.random() * 24,
        gravity: 0,
        size: 2 + Math.random() * 2.5,
        life: 0,
        maxLife: 4,
        color: Math.random() < 0.5 ? '#ff9f43' : '#38bdf8',
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1920, 1080);

    // 1. Anime edge speedlines on high combos & Ultimates
    if (this.speedlineAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.speedlineAlpha * 0.45;
      ctx.strokeStyle = this.speedlineColor;
      ctx.lineWidth = 3;
      const cx = 960;
      const cy = 420;
      for (let i = 0; i < 42; i++) {
        const a = (Math.PI * 2 * i) / 42 + performance.now() * 0.0005;
        const r1 = 560 + (i % 3) * 80;
        const r2 = 1220;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Additive glowing particles & pillars
    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - progress);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.shape === 'pillar') {
        const w = p.size * (1 - progress * 0.45);
        const grad = ctx.createLinearGradient(p.x - w, 0, p.x + w, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.28, p.color);
        grad.addColorStop(0.5, '#ffffff');
        grad.addColorStop(0.72, p.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = grad;
        ctx.fillRect(p.x - w, 0, w * 2, p.y);
      } else if (p.shape === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, 10 * alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const s = p.size * (1 + progress * 0.4);
        const t = s * 0.16;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(t, -t);
        ctx.lineTo(s, 0);
        ctx.lineTo(t, t);
        ctx.lineTo(0, s);
        ctx.lineTo(-t, t);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-t, -t);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'dust') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 1.4, -p.size * 0.26, p.size * 2.8, p.size * 0.52);
      } else if (p.shape === 'shard') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.4);
        ctx.lineTo(p.size * 0.45, 0);
        ctx.lineTo(0, p.size * 1.4);
        ctx.lineTo(-p.size * 0.45, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'leaf') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.2, p.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Crescent diagonal slashes
    for (const s of this.slashes) {
      const p = s.life / s.maxLife;
      const alpha = Math.max(0, 1 - p);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = (1 - p) * 26;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.7 + p * 0.45), -0.9, 0.9);
      ctx.stroke();

      ctx.strokeStyle = s.secondary;
      ctx.lineWidth = (1 - p) * 10;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.7 + p * 0.45), -0.75, 0.75);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Lightning & Plasma Laser Beams
    for (const b of this.beams) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (b.kind === 'laser') {
        // Outer glow
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * (1.25 - (b.life / b.maxLife) * 0.6);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        // Hot white core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = b.width * 0.42 * alpha;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      } else if (b.segments) {
        const drawChain = (pts: Array<{ x: number; y: number }>, w: number) => {
          ctx.beginPath();
          pts.forEach((pt, idx) =>
            idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y),
          );
          ctx.strokeStyle = b.color;
          ctx.lineWidth = w * 2.5;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = w;
          ctx.stroke();
        };
        drawChain(b.segments, b.width);
        b.branches?.forEach((br) => drawChain(br, b.width * 0.45));
      }
      ctx.restore();
    }

    // 5. Weapon-Shaped Projectiles (Ice Lances, Fireballs, Spinning Blades)
    for (const pr of this.projectiles) {
      if (pr.delay > 0) continue;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const angle = Math.atan2(pr.ty - pr.sy, pr.tx - pr.sx);

      if (pr.kind === 'icelance') {
        ctx.translate(pr.x, pr.y);
        ctx.rotate(angle);
        const len = pr.isSuper ? 120 : 78;
        const wid = pr.isSuper ? 22 : 14;
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.lineTo(0, -wid);
        ctx.lineTo(-len * 0.65, 0);
        ctx.lineTo(0, wid);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(len * 0.85, 0);
        ctx.lineTo(0, -wid * 0.45);
        ctx.lineTo(-len * 0.4, 0);
        ctx.lineTo(0, wid * 0.45);
        ctx.closePath();
        ctx.fill();
      } else if (pr.kind === 'leafblade') {
        ctx.translate(pr.x, pr.y);
        ctx.rotate(performance.now() * 0.028);
        const r = pr.isSuper ? 56 : 34;
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = pr.isSuper ? 14 : 9;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.85, 0.2, Math.PI * 1.25);
        ctx.stroke();
      } else {
        const radius = pr.isSuper ? 46 : 26;
        const grad = ctx.createRadialGradient(pr.x, pr.y, 4, pr.x, pr.y, radius * 2.3);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.32, pr.secondary);
        grad.addColorStop(0.68, pr.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, radius * 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Full-screen impact flash tint on Ultimates
    if (this.screenFlash.alpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.screenFlash.alpha;
      ctx.fillStyle = this.screenFlash.color;
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.restore();
    }
  }
}
