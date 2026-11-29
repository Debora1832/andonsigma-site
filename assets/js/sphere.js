/**
 * Interactive 3D Particle Sphere Simulation (IA Core)
 * Procedural point cloud with real-time text particle rasterization.
 * 100% code-driven without any external image assets.
 */
(function() {
  'use strict';

  // Constants & Math Helpers
  const TAU = Math.PI * 2;
  const SPRITE_SIZE = 64;

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function easeOutCubic(t) {
    const inv = 1 - t;
    return 1 - inv * inv * inv;
  }

  // Seeded PRNG (Mulberry32)
  function mulberry32(seed) {
    let t = (Math.floor(seed) || 1) >>> 0;
    return function() {
      t = (t + 1831565813) >>> 0;
      let e = t;
      e = Math.imul(e ^ (e >>> 15), e | 1);
      e ^= e + Math.imul(e ^ (e >>> 7), e | 61);
      return ((e ^ (e >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rgbaStr(rgb, alpha) {
    return `rgba(${rgb.r},${rgb.g},${rgb.b},${clamp(alpha, 0, 1)})`;
  }

  // Create radial gradient dot sprite
  function createSprite(rgb, softness) {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const half = SPRITE_SIZE / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    const stop1 = 0.05 + softness * 0.25;
    const stop2 = 0.35 + softness * 0.3;

    grad.addColorStop(0, rgbaStr(rgb, 1));
    grad.addColorStop(stop1, rgbaStr(rgb, 0.5));
    grad.addColorStop(stop2, rgbaStr(rgb, 0.12));
    grad.addColorStop(1, rgbaStr(rgb, 0));

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return canvas;
  }

  // Generate Fibonacci Sphere point cloud
  function createSphereParticles(count, shellNoise, turbulence, driftX, driftY, coreMix, sizeVariance, seed) {
    const rand = mulberry32(seed);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const nx = new Float32Array(count);
    const ny = new Float32Array(count);
    const nz = new Float32Array(count);
    const sx = new Float32Array(count);
    const sy = new Float32Array(count);
    const sz = new Float32Array(count);
    const pSeed = new Float32Array(count);
    const alpha = new Float32Array(count);
    const size = new Float32Array(count);
    const sprite = new Uint8Array(count);

    const noiseFactor = 0.012 + shellNoise * 0.5;
    const denom = count > 1 ? count - 1 : 1;

    for (let i = 0; i < count; i++) {
      const yNorm = 1 - (i / denom) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = goldenAngle * i;
      const noise = 1 + (rand() - 0.5) * 2 * shellNoise;

      const px = Math.cos(theta) * radiusAtY * noise + (rand() - 0.5) * noiseFactor;
      const py = yNorm * noise + (rand() - 0.5) * noiseFactor;
      const pz = Math.sin(theta) * radiusAtY * noise + (rand() - 0.5) * noiseFactor;

      nx[i] = px;
      ny[i] = py;
      nz[i] = pz;

      const ox = px + (rand() - 0.5) * 2 * turbulence;
      const oy = py + (rand() - 0.5) * 2 * turbulence;
      const oz = pz + (rand() - 0.5) * 2 * turbulence;
      const len = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
      const mag = 0.35 + Math.pow(rand(), 1.5) * 0.65;

      sx[i] = (ox / len) * mag + driftX;
      sy[i] = (oy / len) * mag - driftY;
      sz[i] = (oz / len) * mag;
      pSeed[i] = rand();
      alpha[i] = 0.35 + rand() * 0.65;
      size[i] = 1 - sizeVariance * 0.5 + rand() * sizeVariance;
      sprite[i] = rand() < coreMix ? 0 : rand() < 0.62 ? 1 : 2;
    }

    return { count, nx, ny, nz, sx, sy, sz, seed: pSeed, alpha, size, sprite };
  }

  // Pure Procedural Text Rasterizer for Core Particles (No Image Needed!)
  function createTextMask(text = 'IA') {
    const size = 260;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 170px "Inter", -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(text, size / 2, size / 2);

    let imgData;
    try {
      imgData = ctx.getImageData(0, 0, size, size).data;
    } catch (e) {
      return null;
    }

    const xs = [];
    const ys = [];
    let minX = size, maxX = -1, minY = size, maxY = -1;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (imgData[(y * size + x) * 4 + 3] >= 128) {
          xs.push(x);
          ys.push(y);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (xs.length === 0 || maxX < minX) return null;

    const span = Math.max(maxX - minX + 1, maxY - minY + 1) / 2;
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const normX = new Float32Array(xs.length);
    const normY = new Float32Array(ys.length);

    for (let i = 0; i < xs.length; i++) {
      normX[i] = (xs[i] - centerX) / span;
      normY[i] = (ys[i] - centerY) / span;
    }

    return { xs: normX, ys: normY, count: xs.length };
  }

  // Sample Logo / Text Core Points
  function createLogoParticles(mask, count, jitter, depth, turbulence, driftX, driftY, sizeVariance, seed) {
    const rand = mulberry32(seed + 991);
    const n = Math.max(60, Math.round(count));

    const hx = new Float32Array(n);
    const hy = new Float32Array(n);
    const hz = new Float32Array(n);
    const tx = new Float32Array(n);
    const ty = new Float32Array(n);
    const tz = new Float32Array(n);
    const sx = new Float32Array(n);
    const sy = new Float32Array(n);
    const sz = new Float32Array(n);
    const pSeed = new Float32Array(n);
    const alpha = new Float32Array(n);
    const size = new Float32Array(n);
    const sprite = new Uint8Array(n);

    for (let i = 0; i < n; i++) {
      const idx = Math.min(mask.count - 1, Math.floor(rand() * mask.count));
      tx[i] = mask.xs[idx] + (rand() - 0.5) * 2 * jitter;
      ty[i] = mask.ys[idx] + (rand() - 0.5) * 2 * jitter;
      tz[i] = (rand() - 0.5) * 2 * depth;

      const u = rand() * 2 - 1;
      const w = rand() * TAU;
      const r = Math.sqrt(Math.max(0, 1 - u * u));
      hx[i] = Math.cos(w) * r;
      hy[i] = u;
      hz[i] = Math.sin(w) * r;

      const ox = hx[i] + (rand() - 0.5) * 2 * turbulence;
      const oy = hy[i] + (rand() - 0.5) * 2 * turbulence;
      const oz = hz[i] + (rand() - 0.5) * 2 * turbulence;
      const len = Math.sqrt(ox * ox + oy * oy + oz * oz) || 1;
      const mag = 0.35 + Math.pow(rand(), 1.5) * 0.65;

      sx[i] = (ox / len) * mag + driftX;
      sy[i] = (oy / len) * mag - driftY;
      sz[i] = (oz / len) * mag;
      pSeed[i] = rand();
      alpha[i] = 0.55 + rand() * 0.45;
      size[i] = 1 - sizeVariance * 0.5 + rand() * sizeVariance;
      sprite[i] = rand() < 0.35 ? 0 : 1;
    }

    return { count: n, hx, hy, hz, tx, ty, tz, sx, sy, sz, seed: pSeed, alpha, size, sprite };
  }

  // Sphere Class
  class ParticleSphere {
    constructor(canvas, stage) {
      this.canvas = canvas;
      this.stage = stage || canvas.parentElement;
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) return;

      this.config = {
        particleCount: 5200,
        radiusScale: 0.9,
        dotSize: 6,
        sizeVariance: 0.55,
        perspective: 2.6,
        shellNoise: 0.05,
        overscan: 0.5,
        referenceSize: 640,
        seed: 7,
        appearance: {
          coreColor: { r: 244, g: 238, b: 220 },   /* Creme */
          midColor: { r: 243, g: 217, b: 143 },    /* Dourado Luz */
          deepColor: { r: 212, g: 174, b: 82 },    /* Dourado Sigma */
          coreMix: 0.16,
          softness: 0.55,
          brightness: 1.0,
          twinkleAmount: 0.18,
          twinkleSpeed: 0.6
        },
        glow: {
          show: true,
          color: { r: 212, g: 174, b: 82 },
          size: 1.5,
          intensity: 0.5
        },
        logo: {
          show: true,
          text: 'σ',
          size: 0.46,
          count: 1300,
          dotScale: 1.15,
          brightness: 1.4,
          jitter: 0.012,
          depth: 0.06,
          glow: 0.4,
          glowColor: { r: 243, g: 217, b: 143 },
          formDelay: 0.2,
          formDuration: 1.5,
          breathe: 0.03
        },
        rotation: {
          speed: 6,
          direction: -1, // leftward
          tilt: -8,
          wobbleAmount: 2,
          wobbleSpeed: 0.15
        },
        lighting: {
          intensity: 0.55,
          directionX: 0.15,
          directionY: 0.7,
          rim: 0.9,
          depthFade: 0.55
        },
        interaction: {
          parallax: true,
          smoothing: 0.08,
          strength: 6
        },
        ripple: {
          enabled: true,
          force: 0.6,
          reach: 0.4,
          recover: 0.3,
          swirl: 0.2,
          drift: 0.25,
          strength: 0.22,
          spread: 0.3,
          width: 0.45,
          speed: 2.2,
          decay: 1.1,
          maxConcurrent: 3,
          spinKick: 0.8,
          markFlash: 0.4
        }
      };

      this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      this.currentAngle = 0;
      this.time = 0;
      this.lastTime = performance.now();
      this.ripples = [];
      this.spinKick = 0;
      this.markFlash = 0;
      this.isRunning = false;

      this.sprites = [
        createSprite(this.config.appearance.coreColor, this.config.appearance.softness),
        createSprite(this.config.appearance.midColor, this.config.appearance.softness),
        createSprite(this.config.appearance.deepColor, this.config.appearance.softness)
      ];

      this.sphereParticles = null;
      this.logoParticles = null;

      this.initParticles();
      this.bindEvents();
      this.start();
    }

    initParticles() {
      const c = this.config;
      this.sphereParticles = createSphereParticles(
        c.particleCount,
        c.shellNoise,
        0.55,
        0,
        0.15,
        c.appearance.coreMix,
        c.sizeVariance,
        c.seed
      );

      // Instantaneous procedural text rasterization ("IA")
      const mask = createTextMask(c.logo.text);
      if (mask) {
        this.logoParticles = createLogoParticles(
          mask,
          c.logo.count,
          c.logo.jitter,
          c.logo.depth,
          0.55,
          0,
          0.15,
          c.sizeVariance,
          c.seed
        );
      }
    }

    bindEvents() {
      window.addEventListener('pointermove', (e) => {
        if (!this.stage) return;
        const rect = this.stage.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        this.mouse.tx = clamp((e.clientX - cx) / (window.innerWidth / 2), -1, 1);
        this.mouse.ty = clamp((e.clientY - cy) / (window.innerHeight / 2), -1, 1);
      }, { passive: true });

      this.stage.addEventListener('pointerdown', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return;

        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const clickX = (e.clientX - rect.left) * scaleX;
        const clickY = (e.clientY - rect.top) * scaleY;

        const sphereRad = (Math.min(this.canvas.width, this.canvas.height) / (1 + 2 * this.config.overscan) / 2) * this.config.radiusScale;
        const cx = this.canvas.width / 2;
        const cy = this.canvas.height / 2;

        const dx = (clickX - cx) / sphereRad;
        const dy = (clickY - cy) / sphereRad;
        const distSq = dx * dx + dy * dy;
        if (distSq > 1) return;

        const dz = Math.sqrt(Math.max(0, 1 - distSq));
        this.ripples.push({
          ix: dx,
          iy: dy,
          iz: dz,
          age: 0
        });

        if (this.ripples.length > this.config.ripple.maxConcurrent) {
          this.ripples.shift();
        }

        this.spinKick += this.config.ripple.spinKick;
        this.markFlash = this.config.ripple.markFlash;
      }, { passive: true });
    }

    start() {
      this.isRunning = true;
      const loop = (now) => {
        if (!this.isRunning) return;
        requestAnimationFrame(loop);

        const delta = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.time += delta;

        this.update(delta);
        this.render();
      };
      requestAnimationFrame(loop);
    }

    update(dt) {
      const c = this.config;

      const smoothFactor = 1 - Math.exp(-(1 / c.interaction.smoothing) * dt);
      this.mouse.x += (this.mouse.tx - this.mouse.x) * smoothFactor;
      this.mouse.y += (this.mouse.ty - this.mouse.y) * smoothFactor;

      const maxAge = c.ripple.recover * 8;
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        this.ripples[i].age += dt;
        if (this.ripples[i].age > maxAge) {
          this.ripples.splice(i, 1);
        }
      }

      this.spinKick *= Math.exp(-dt / 0.45);
      this.markFlash *= Math.exp(-dt / 0.35);

      const speedRad = (c.rotation.speed * Math.PI) / 180;
      this.currentAngle += c.rotation.direction * (speedRad + this.spinKick) * dt;
    }

    render() {
      const { canvas, ctx, config: c } = this;
      const clientW = canvas.clientWidth || (this.stage?.clientWidth || 700);
      const clientH = canvas.clientHeight || (this.stage?.clientHeight || 700);
      if (clientW < 2 || clientH < 2) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(clientW * dpr);
      const targetH = Math.round(clientH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const overscanFactor = 1 + 2 * c.overscan;
      const radius = (Math.min(w, h) / overscanFactor / 2) * c.radiusScale;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);

      // Ambient radial glow behind the sphere
      if (c.glow.show && c.glow.intensity > 0) {
        const glowRad = radius * c.glow.size;
        const glowGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowRad);
        const glowAlpha = 0.5 * c.glow.intensity;
        glowGrad.addColorStop(0, rgbaStr(c.glow.color, glowAlpha));
        glowGrad.addColorStop(0.4, rgbaStr(c.glow.color, glowAlpha * 0.32));
        glowGrad.addColorStop(0.72, rgbaStr(c.glow.color, glowAlpha * 0.08));
        glowGrad.addColorStop(1, rgbaStr(c.glow.color, 0));

        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = glowGrad;
        ctx.fillRect(cx - glowRad, cy - glowRad, glowRad * 2, glowRad * 2);
      }

      // 3D Rotation Angles
      const wobble = Math.sin(this.time * c.rotation.wobbleSpeed * TAU) * ((c.rotation.wobbleAmount * Math.PI) / 180);
      const tiltAngle = (c.rotation.tilt * Math.PI) / 180 + wobble + this.mouse.y * ((c.interaction.strength * Math.PI) / 180);
      const yawAngle = this.currentAngle + this.mouse.x * ((c.interaction.strength * Math.PI) / 180);

      const cosYaw = Math.cos(yawAngle);
      const sinYaw = Math.sin(yawAngle);
      const cosTilt = Math.cos(tiltAngle);
      const sinTilt = Math.sin(tiltAngle);

      // Lighting vector
      let lx = c.lighting.directionX;
      let ly = -c.lighting.directionY;
      let lz = 0.65;
      const lLen = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
      lx /= lLen;
      ly /= lLen;
      lz /= lLen;

      const focalDist = radius * c.perspective;
      const dotScale = Math.max(0.35, c.dotSize * (w / clientW));
      const activeRipples = this.ripples;

      // 1. Render Outer Sphere Particles
      const sp = this.sphereParticles;
      if (sp) {
        ctx.globalCompositeOperation = 'lighter';
        const { count, nx, ny, nz, sx, sy, sz, seed, alpha, size, sprite } = sp;

        for (let i = 0; i < count; i++) {
          const px = nx[i];
          const py = ny[i];
          const pz = nz[i];

          let rx = 0, ry = 0, rz = 0;
          for (let r = 0; r < activeRipples.length; r++) {
            const rip = activeRipples[r];
            const dist = px * rip.ix + py * rip.iy + pz * rip.iz;
            const ripProg = rip.age * c.ripple.speed;
            const waveDist = Math.acos(clamp(dist, -1, 1)) - ripProg;
            const wave = Math.exp(-0.5 * (waveDist / c.ripple.width) ** 2);
            const force = c.ripple.strength * wave * Math.exp(-rip.age / c.ripple.decay);
            rx += px * force;
            ry += py * force;
            rz += pz * force;
          }

          const wx = px + rx;
          const wy = py + ry;
          const wz = pz + rz;

          const rx1 = wx * cosYaw + wz * sinYaw;
          const rz1 = wz * cosYaw - wx * sinYaw;
          const ry2 = wy * cosTilt - rz1 * sinTilt;
          const rz2 = wy * sinTilt + rz1 * cosTilt;

          const nx1 = nx[i] * cosYaw + nz[i] * sinYaw;
          const nz1 = nz[i] * cosYaw - nx[i] * sinYaw;
          const ny2 = ny[i] * cosTilt - nz1 * sinTilt;
          const nz2 = ny[i] * sinTilt + nz1 * cosTilt;

          const proj = focalDist / (focalDist - rz2 * radius);
          if (proj <= 0) continue;

          const screenX = cx + rx1 * radius * proj;
          const screenY = cy + ry2 * radius * proj;
          const pSize = dotScale * size[i] * proj;

          if (pSize < 0.35 || screenX < -pSize || screenX > w + pSize || screenY < -pSize || screenY > h + pSize) continue;

          const depthFade = 1 - c.lighting.depthFade * (0.5 - nz2 * 0.5);
          const rim = 1 + c.lighting.rim * (1 - Math.abs(nz2));
          const diffuse = 1 - c.lighting.intensity + c.lighting.intensity * Math.max(0, nx1 * lx + ny2 * ly + nz2 * lz);
          const twinkle = c.appearance.twinkleAmount > 0 
            ? 1 - c.appearance.twinkleAmount + c.appearance.twinkleAmount * (0.5 + 0.5 * Math.sin(this.time * c.appearance.twinkleSpeed * TAU + seed[i] * TAU))
            : 1;

          let particleAlpha = alpha[i] * c.appearance.brightness * depthFade * rim * diffuse * twinkle;
          if (particleAlpha < 0.005) continue;

          const spr = this.sprites[sprite[i]] || this.sprites[1];
          if (spr) {
            ctx.globalAlpha = particleAlpha > 1 ? 1 : particleAlpha;
            ctx.drawImage(spr, screenX - pSize / 2, screenY - pSize / 2, pSize, pSize);
          }
        }
      }

      // 2. Render Inner "IA" Core Particles (Pure Procedural Text)
      const lp = this.logoParticles;
      const formProgress = clamp((this.time - c.logo.formDelay) / c.logo.formDuration, 0, 1);
      const formEase = easeOutCubic(formProgress);

      if (lp && formEase > 0.01) {
        ctx.globalCompositeOperation = 'lighter';
        const breathe = 1 + c.logo.breathe * Math.sin(this.time * 0.35 * TAU);
        const logoRad = radius * c.logo.size * breathe;

        if (c.logo.glow > 0) {
          const lgRad = logoRad * 2.2;
          const lgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, lgRad);
          const lgAlpha = 0.5 * c.logo.glow * formEase * (1 + this.markFlash);
          lgGrad.addColorStop(0, rgbaStr(c.logo.glowColor, lgAlpha));
          lgGrad.addColorStop(0.45, rgbaStr(c.logo.glowColor, lgAlpha * 0.28));
          lgGrad.addColorStop(1, rgbaStr(c.logo.glowColor, 0));

          ctx.globalAlpha = 1;
          ctx.fillStyle = lgGrad;
          ctx.fillRect(cx - lgRad, cy - lgRad, lgRad * 2, lgRad * 2);
        }

        const { count, tx, ty, tz, seed, alpha, size, sprite } = lp;

        for (let i = 0; i < count; i++) {
          const ltx = tx[i] * logoRad;
          const lty = ty[i] * logoRad;
          const ltz = tz[i] * logoRad;

          const offX = this.mouse.x * radius * 0.03 * formEase;
          const offY = this.mouse.y * radius * 0.03 * formEase;

          const proj = focalDist / (focalDist - ltz);
          if (proj <= 0) continue;

          const screenX = cx + ltx * proj + offX;
          const screenY = cy + lty * proj + offY;
          const pSize = dotScale * size[i] * proj * (1 + (c.logo.dotScale - 1) * formEase);

          if (pSize < 0.35 || screenX < -pSize || screenX > w + pSize || screenY < -pSize || screenY > h + pSize) continue;

          const twinkle = c.appearance.twinkleAmount > 0
            ? 1 - c.appearance.twinkleAmount + c.appearance.twinkleAmount * (0.5 + 0.5 * Math.sin(this.time * c.appearance.twinkleSpeed * TAU + seed[i] * TAU))
            : 1;

          let particleAlpha = alpha[i] * c.appearance.brightness * c.logo.brightness * formEase * twinkle * (1 + this.markFlash * 0.8);
          if (particleAlpha < 0.005) continue;

          const spr = this.sprites[sprite[i]] || this.sprites[0];
          if (spr) {
            ctx.globalAlpha = particleAlpha > 1 ? 1 : particleAlpha;
            ctx.drawImage(spr, screenX - pSize / 2, screenY - pSize / 2, pSize, pSize);
          }
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // Initialize on DOM Ready
  function init() {
    const canvas = document.getElementById('heroSphereCanvas');
    const stage = document.getElementById('heroSphereStage');
    if (!canvas || !stage) return;
    // Só começa quando a esfera aparece na tela, para o σ se formar na frente da pessoa
    if (!('IntersectionObserver' in window)) { new ParticleSphere(canvas, stage); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        new ParticleSphere(canvas, stage);
      }
    }, { threshold: 0.25 });
    io.observe(stage);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
