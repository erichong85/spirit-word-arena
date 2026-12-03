import { FACTIONS } from '../data/factions';
import type { FactionId } from '../data/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'spark' | 'ring' | 'shard' | 'leaf';
  rotation: number;
  vRot: number;
}

interface Projectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  speed: number;
  color: string;
  secondary: string;
  faction: FactionId;
  isSuper: boolean;
}

export class FxCanvasController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private rafId: number | null = null;
  private lastTime = 0;

  // Stage coordinates for P1 & P2 fighters inside 1920x1080
  private readonly p1Anchor = { x: 470, y: 400 };
  private readonly p2Anchor = { x: 1450, y: 400 };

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
    for (let i = 0; i < 28; i++) {
      this.particles.push({
        x: Math.random() * 1920,
        y: Math.random() * 680,
        vx: (Math.random() - 0.5) * 18,
        vy: -12 - Math.random() * 24,
        size: 2 + Math.random() * 3,
        life: Math.random() * 3,
        maxLife: 3 + Math.random() * 3,
        color: Math.random() < 0.5 ? '#ffd23f' : '#7dd3fc',
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public spawnAttack(
    actor: 0 | 1,
    faction: FactionId,
    isSuper = false,
  ): void {
    const f = FACTIONS[faction];
    const from = actor === 0 ? this.p1Anchor : this.p2Anchor;
    const to = actor === 0 ? this.p2Anchor : this.p1Anchor;
    this.projectiles.push({
      x: from.x,
      y: from.y - 30,
      tx: to.x,
      ty: to.y - 20,
      progress: 0,
      speed: isSuper ? 2.6 : 3.8,
      color: f.primaryColor,
      secondary: f.secondaryColor,
      faction,
      isSuper,
    });
  }

  public spawnBurst(
    side: 0 | 1,
    color: string,
    secondary: string,
    count = 26,
    shape: Particle['shape'] = 'spark',
  ): void {
    const origin = side === 0 ? this.p1Anchor : this.p2Anchor;
    // Shockwave ring
    this.particles.push({
      x: origin.x,
      y: origin.y - 20,
      vx: 0,
      vy: 0,
      size: 28,
      life: 0,
      maxLife: 0.38,
      color: secondary,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 160 + Math.random() * 440;
      this.particles.push({
        x: origin.x,
        y: origin.y - 20,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 6 + Math.random() * 10,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color: i % 2 === 0 ? color : secondary,
        shape,
        rotation: angle,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  public spawnHeal(side: 0 | 1): void {
    const origin = side === 0 ? this.p1Anchor : this.p2Anchor;
    for (let i = 0; i < 20; i++) {
      this.particles.push({
        x: origin.x + (Math.random() - 0.5) * 180,
        y: origin.y + 80 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 30,
        vy: -120 - Math.random() * 140,
        size: 6 + Math.random() * 8,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        color: i % 2 === 0 ? '#4cd964' : '#c9ffb8',
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public spawnFreeze(side: 0 | 1): void {
    this.spawnBurst(side, '#2fc8ff', '#e0f7ff', 32, 'shard');
  }

  private update(dt: number): void {
    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.progress += dt * pr.speed;
      const t = Math.min(1, pr.progress);
      pr.x = pr.x + (pr.tx - pr.x) * Math.min(1, dt * pr.speed * 4);
      const curX =
        (pr.tx > pr.x ? this.p1Anchor.x : this.p2Anchor.x) * (1 - t) +
        pr.tx * t;
      const arcY = Math.sin(t * Math.PI) * (pr.isSuper ? -110 : -55);
      pr.x = curX;
      pr.y = pr.ty + arcY;

      // Trail particles
      for (let k = 0; k < (pr.isSuper ? 3 : 1); k++) {
        this.particles.push({
          x: pr.x + (Math.random() - 0.5) * 24,
          y: pr.y + (Math.random() - 0.5) * 24,
          vx: (Math.random() - 0.5) * 70,
          vy: (Math.random() - 0.5) * 70,
          size: pr.isSuper ? 10 : 6,
          life: 0,
          maxLife: 0.28,
          color: k === 0 ? pr.color : pr.secondary,
          shape: pr.faction === 'verdant' ? 'leaf' : 'spark',
          rotation: Math.random() * Math.PI * 2,
          vRot: 6,
        });
      }

      if (pr.progress >= 1) {
        const targetSide: 0 | 1 = pr.tx > 960 ? 1 : 0;
        const burstShape: Particle['shape'] =
          pr.faction === 'frost'
            ? 'shard'
            : pr.faction === 'verdant'
              ? 'leaf'
              : 'spark';
        this.spawnBurst(
          targetSide,
          pr.color,
          pr.secondary,
          pr.isSuper ? 44 : 22,
          burstShape,
        );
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
        p.size += dt * 480;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
      }
    }

    // Keep subtle ambient sparks alive
    if (this.particles.length < 22) {
      this.particles.push({
        x: Math.random() * 1920,
        y: 650,
        vx: (Math.random() - 0.5) * 16,
        vy: -16 - Math.random() * 20,
        size: 2 + Math.random() * 2.5,
        life: 0,
        maxLife: 4,
        color: Math.random() < 0.5 ? '#ffb03a' : '#2fc8ff',
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1920, 1080);

    // Draw particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6 * alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'spark') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.3, p.size * 2, p.size * 0.6);
      } else if (p.shape === 'shard') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.5, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.5, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'leaf') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw glowing projectiles
    for (const pr of this.projectiles) {
      ctx.save();
      const radius = pr.isSuper ? 36 : 20;
      const grad = ctx.createRadialGradient(
        pr.x,
        pr.y,
        4,
        pr.x,
        pr.y,
        radius * 2.1,
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, pr.secondary);
      grad.addColorStop(0.7, pr.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, radius * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
