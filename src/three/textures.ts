import * as THREE from 'three';
import { ScaleUnit, formatScaleValue } from '../data/labCatalog';

function configureColorTexture(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

// Seeded pseudo-random for deterministic rich textures
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DynamicLCD {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  update: (valueG: number, unit: ScaleUnit, isTared: boolean, stable: boolean, poweredOn: boolean) => void;
}

export function createScaleDisplayTexture(anisotropy: number): DynamicLCD {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const texture = configureColorTexture(canvas, anisotropy);

  const update = (valueG: number, unit: ScaleUnit, isTared: boolean, stable: boolean, poweredOn: boolean) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Recessed bezel dark frame
    ctx.fillStyle = poweredOn ? '#061a20' : '#182026';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle backlight gradient
    if (poweredOn) {
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#0b2d36');
      grad.addColorStop(0.5, '#072229');
      grad.addColorStop(1, '#05181e');
      ctx.fillStyle = grad;
      ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);

      // Subtle inner cyan border for sharp readability
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

      // Top metadata row
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillStyle = isTared ? '#38bdf8' : 'rgba(148, 224, 240, 0.35)';
      ctx.textAlign = 'left';
      ctx.fillText(isTared ? 'TARE ON' : 'NET', 22, 38);

      ctx.fillStyle = stable ? '#4ade80' : '#facc15';
      ctx.textAlign = 'center';
      ctx.fillText(stable ? 'STABLE' : 'UNSTABLE', 256, 38);

      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.textAlign = 'right';
      ctx.fillText('d=0.1g', 488, 38);

      // Main readout — huge bright digits readable from overview!
      const txt = formatScaleValue(valueG, unit);
      ctx.font = '700 108px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e0faff';
      ctx.shadowColor = 'rgba(34, 211, 238, 0.85)';
      ctx.shadowBlur = 12;
      ctx.fillText(txt, 412, 138);
      ctx.shadowBlur = 0;

      // Unit
      ctx.font = '700 42px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(unit, 422, 136);

      // Capacity bar at bottom
      const pct = Math.min(1, Math.max(0, Math.abs(valueG) / 300));
      ctx.fillStyle = 'rgba(148, 224, 240, 0.16)';
      ctx.fillRect(22, 158, 468, 12);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(22, 158, Math.max(6, 468 * pct), 12);
    } else {
      const offGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      offGrad.addColorStop(0, '#13191f');
      offGrad.addColorStop(1, '#0b1015');
      ctx.fillStyle = offGrad;
      ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.textAlign = 'center';
      ctx.fillText('OFF', 256, 104);
    }

    texture.needsUpdate = true;
  };

  update(0, 'g', false, true, false);
  return { canvas, ctx, texture, update };
}

export function createGraduatedCylinderTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Align markings around the front arc (center u = 0.5)
  const centerX = 512;
  const topY = 92;
  const botY = 955; // maps from 0 mL to 250 mL
  const spanY = botY - topY;

  // Vertical backbone
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX - 18, topY - 10);
  ctx.lineTo(centerX - 18, botY);
  ctx.stroke();

  // Header info
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('250 mL', centerX + 58, 44);
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('±1.0 mL · 20°C', centerX + 58, 66);
  ctx.fillText('BORO 3.3', centerX - 120, 62);

  // Graduation marks (0 to 250, tick every 5 mL, medium every 10, major every 50)
  for (let ml = 10; ml <= 250; ml += 5) {
    const t = ml / 250;
    const y = botY - t * spanY;
    const isMajor = ml % 50 === 0;
    const isMid = ml % 10 === 0;

    ctx.strokeStyle = isMajor ? 'rgba(12, 74, 110, 0.96)' : 'rgba(15, 23, 42, 0.82)';
    ctx.lineWidth = isMajor ? 4.5 : isMid ? 2.6 : 1.5;
    const len = isMajor ? 92 : isMid ? 56 : 30;

    ctx.beginPath();
    ctx.moveTo(centerX - 18, y);
    ctx.lineTo(centerX - 18 + len, y);
    ctx.stroke();

    if (isMajor) {
      ctx.fillStyle = 'rgba(12, 74, 110, 0.98)';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(ml), centerX + 86, y + 10);
    } else if (ml % 25 === 0) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(ml), centerX + 46, y + 6);
    }
  }

  return configureColorTexture(canvas, anisotropy);
}

export function createBeakerTexture(label: string, maxMl: number, anisotropy: number, accent = '#0369a1'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const cx = 512;
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(label, cx - 108, 175);
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`${maxMl} mL`, cx - 108, 206);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('APPROX.', cx + 92, 115);

  const steps = maxMl === 100 ? 4 : 5;
  for (let i = 1; i <= steps; i++) {
    const ml = Math.round((maxMl / steps) * i);
    const y = 438 - (i / steps) * 295;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + 22, y);
    ctx.lineTo(cx + 102, y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 22, y + 1);
    ctx.lineTo(cx + 102, y + 1);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(String(ml), cx + 112, y + 8);
  }

  return configureColorTexture(canvas, anisotropy);
}

export function createFlaskTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Frosted white marking patch
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 3;
  ctx.fillRect(362, 230, 128, 126);
  ctx.strokeRect(362, 230, 128, 126);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CuSO₄', 426, 286);
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText('0.2 M', 426, 314);
  ctx.fillText('250 mL', 426, 340);

  // Scale lines
  const vals = [50, 100, 150, 200, 250];
  vals.forEach((v, i) => {
    const y = 415 - i * 54;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(540, y);
    ctx.lineTo(605, y);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${v}`, 615, y + 7);
  });

  return configureColorTexture(canvas, anisotropy);
}

export function createDynamometerScaleTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 1024);

  // Subtle metallic bevel sides
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 18, 1024);
  ctx.fillRect(238, 0, 18, 1024);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 72, 66);
  ctx.fillStyle = '#0284c7';
  ctx.fillText('g', 184, 66);

  const topY = 120;
  const botY = 920;
  const span = botY - topY;

  for (let i = 0; i <= 50; i++) {
    const n = i / 10; // 0 to 5.0 N
    const y = topY + (n / 5.0) * span;
    const isInt = i % 10 === 0;
    const isHalf = i % 5 === 0;

    ctx.strokeStyle = isInt ? '#dc2626' : '#334155';
    ctx.lineWidth = isInt ? 4.5 : isHalf ? 3 : 1.5;
    const leftLen = isInt ? 44 : isHalf ? 32 : 18;
    ctx.beginPath();
    ctx.moveTo(128 - leftLen, y);
    ctx.lineTo(128, y);
    ctx.stroke();

    ctx.strokeStyle = isInt ? '#0369a1' : '#64748b';
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(128 + leftLen * 0.85, y);
    ctx.stroke();

    if (isInt) {
      ctx.fillStyle = '#991b1b';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(Math.round(n)), 76, y + 9);

      ctx.fillStyle = '#0369a1';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(Math.round(n * 100)), 176, y + 8);
    }
  }

  return configureColorTexture(canvas, anisotropy);
}

export function createRulerTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Brushed stainless base
  const grad = ctx.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#d8dee6');
  grad.addColorStop(0.5, '#edf1f5');
  grad.addColorStop(1, '#c7d0db');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 192);

  // Subtle brushed lines
  const rng = mulberry32(42);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const y = rng() * 192;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Metric markings 0 - 20 cm
  const padX = 48;
  const usable = 1024 - padX * 2;
  for (let mm = 0; mm <= 200; mm++) {
    const x = padX + (mm / 200) * usable;
    const isCm = mm % 10 === 0;
    const isHalf = mm % 5 === 0;
    const len = isCm ? 54 : isHalf ? 36 : 22;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = isCm ? 2.8 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, len);
    ctx.stroke();

    if (isCm) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(mm / 10), x, 84);
    }
  }

  ctx.fillStyle = '#334155';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THƯỚC THÉP KỸ THUẬT · 200 mm · ĐCNN 1 mm', padX, 152);
  ctx.textAlign = 'right';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('INOX 304', 1024 - padX, 152);

  return configureColorTexture(canvas, anisotropy);
}

export function createCaliperScaleTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#cfd6df');
  grad.addColorStop(0.5, '#f1f5f9');
  grad.addColorStop(1, '#bcc5d1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  const padX = 56;
  const usable = 1024 - padX * 2;
  for (let mm = 0; mm <= 100; mm++) {
    const x = padX + (mm / 100) * usable;
    const isCm = mm % 10 === 0;
    const isHalf = mm % 5 === 0;
    const len = isCm ? 42 : isHalf ? 28 : 18;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = isCm ? 2.5 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x, 128 - len);
    ctx.stroke();

    if (isCm) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(mm), x, 72);
    }
  }
  ctx.fillStyle = '#475569';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('VERNIER 0.05 mm', 1024 - padX, 34);

  return configureColorTexture(canvas, anisotropy);
}

export function createThermometerScaleTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 1024);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 1016);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('°C', 128, 72);

  // Range: -10 to 110 C
  const topY = 128;
  const botY = 924;
  const span = botY - topY;
  for (let t = -10; t <= 110; t += 2) {
    const frac = (t - (-10)) / 120;
    const y = botY - frac * span;
    const isMaj = t % 20 === 0;
    const isMid = t % 10 === 0;
    const len = isMaj ? 42 : isMid ? 30 : 16;

    ctx.strokeStyle = t >= 60 ? '#dc2626' : t <= 0 ? '#0284c7' : '#0f172a';
    ctx.lineWidth = isMaj ? 4 : isMid ? 2.5 : 1.5;

    ctx.beginPath();
    ctx.moveTo(106 - len, y);
    ctx.lineTo(106, y);
    ctx.moveTo(150, y);
    ctx.lineTo(150 + len * 0.7, y);
    ctx.stroke();

    if (isMaj) {
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = t >= 60 ? '#b91c1c' : t <= 0 ? '#0369a1' : '#0f172a';
      ctx.fillText(String(t), 182, y + 9);
    }
  }

  return configureColorTexture(canvas, anisotropy);
}

export function createWoodTexturePair(
  baseHex: string,
  grainHex: string,
  anisotropy: number,
  seed = 101
): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 512;
  const cColor = document.createElement('canvas');
  cColor.width = size;
  cColor.height = size;
  const ctxC = cColor.getContext('2d')!;

  const cRough = document.createElement('canvas');
  cRough.width = size;
  cRough.height = size;
  const ctxR = cRough.getContext('2d')!;

  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#a8a8a8';
  ctxR.fillRect(0, 0, size, size);

  const rng = mulberry32(seed);
  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * size;
    const amp = 4 + rng() * 10;
    const freq = 0.008 + rng() * 0.015;
    const phase = rng() * Math.PI * 2;
    ctxC.strokeStyle = grainHex;
    ctxC.globalAlpha = 0.14 + rng() * 0.24;
    ctxC.lineWidth = 1.2 + rng() * 3.5;

    ctxR.strokeStyle = rng() > 0.5 ? '#c8c8c8' : '#7a7a7a';
    ctxR.globalAlpha = 0.35;
    ctxR.lineWidth = ctxC.lineWidth;

    ctxC.beginPath();
    ctxR.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const yy = y + Math.sin(x * freq + phase) * amp;
      if (x === 0) {
        ctxC.moveTo(x, yy);
        ctxR.moveTo(x, yy);
      } else {
        ctxC.lineTo(x, yy);
        ctxR.lineTo(x, yy);
      }
    }
    ctxC.stroke();
    ctxR.stroke();
  }
  ctxC.globalAlpha = 1;
  ctxR.globalAlpha = 1;

  const map = configureColorTexture(cColor, anisotropy);
  const roughnessMap = configureDataTexture(cRough, anisotropy);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  return { map, roughnessMap };
}

export function createCorkTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c49664';
  ctx.fillRect(0, 0, size, size);

  const rng = mulberry32(77);
  for (let i = 0; i < 650; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.2 + rng() * 4.2;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(110, 72, 38, 0.48)' : 'rgba(222, 184, 135, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r * 0.75, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureColorTexture(canvas, anisotropy);
}

export function createStoneTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7e8388';
  ctx.fillRect(0, 0, size, size);

  const rng = mulberry32(99);
  for (let i = 0; i < 1200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.8 + rng() * 3.8;
    const pick = rng();
    ctx.fillStyle =
      pick < 0.35
        ? 'rgba(55, 62, 68, 0.5)'
        : pick < 0.75
        ? 'rgba(160, 166, 170, 0.42)'
        : 'rgba(225, 226, 222, 0.4)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return configureColorTexture(canvas, anisotropy);
}

export function createBrushedMetalTexture(baseHex: string, anisotropy: number, seed = 13): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rng = mulberry32(seed);
  for (let i = 0; i < 320; i++) {
    const y = rng() * size;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 0.6 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  const tex = configureColorTexture(canvas, anisotropy);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSpecimenStampTexture(
  baseHex: string,
  symbol: string,
  subLabel: string,
  textColor: string,
  anisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  const rng = mulberry32(symbol.charCodeAt(0) * 19);
  for (let i = 0; i < 200; i++) {
    const y = rng() * size;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  ctx.strokeStyle = textColor;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, size - 40, size - 40);

  ctx.globalAlpha = 0.72;
  ctx.fillStyle = textColor;
  ctx.font = '700 84px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(symbol, size / 2, 146);

  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.fillText(subLabel, size / 2, 198);
  ctx.globalAlpha = 1;

  return configureColorTexture(canvas, anisotropy);
}

export function createLabBenchTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#242c36';
  ctx.fillRect(0, 0, size, size);

  const rng = mulberry32(2026);
  for (let i = 0; i < 3500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.5 + rng() * 1.4;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, r, r);
  }
  const tex = configureColorTexture(canvas, anisotropy);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

export function createLabMatTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Matte cool slate rubber mat
  ctx.fillStyle = '#2d3a49';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle precision grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 32; x < 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, 488);
    ctx.stroke();
  }
  for (let y = 32; y < 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(996, y);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, 20, 984, 472);

  // Subtle zone labels
  ctx.fillStyle = 'rgba(186, 230, 253, 0.48)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VÙNG ĐO KHỐI LƯỢNG', 180, 466);
  ctx.fillText('VÙNG ĐO THỂ TÍCH', 485, 466);
  ctx.fillText('VÙNG ĐO LỰC', 825, 466);

  return configureColorTexture(canvas, anisotropy);
}

export function createWallTileTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dde5ee';
  ctx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const cw = size / cols;
  const ch = size / rows;
  const rng = mulberry32(303);

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const shade = 232 + Math.floor((rng() - 0.5) * 10);
      ctx.fillStyle = `rgb(${shade - 4}, ${shade}, ${shade + 5})`;
      ctx.fillRect(c * cw + offset + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }

  const tex = configureColorTexture(canvas, anisotropy);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.24)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createBookCoverTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 768;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich deep navy-teal academic cloth gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#0f2c44');
  grad.addColorStop(0.55, '#133a57');
  grad.addColorStop(1, '#0a2236');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle woven linen grain
  const rng = mulberry32(512);
  for (let i = 0; i < 4200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Spine crease accent on left edge
  const creaseGrad = ctx.createLinearGradient(0, 0, 56, 0);
  creaseGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
  creaseGrad.addColorStop(0.65, 'rgba(255,255,255,0.06)');
  creaseGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = creaseGrad;
  ctx.fillRect(0, 0, 56, h);

  // Double gold foil border frame
  ctx.strokeStyle = '#e5bd67';
  ctx.lineWidth = 6;
  ctx.strokeRect(52, 46, w - 98, h - 92);
  ctx.strokeStyle = 'rgba(229, 189, 103, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 60, w - 126, h - 120);

  // Top academic header
  ctx.fillStyle = '#f1d38d';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GIÁO TRÌNH THỰC HÀNH THCS', w / 2 + 12, 134);

  // Decorative divider
  ctx.strokeStyle = '#e5bd67';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 110, 160);
  ctx.lineTo(w / 2 + 134, 160);
  ctx.stroke();

  // Main embossed title: "KHOA HỌC TỰ NHIÊN NÂNG CAO"
  ctx.fillStyle = '#fff9eb';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
  ctx.shadowBlur = 8;
  ctx.font = '700 66px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KHOA HỌC', w / 2 + 12, 268);
  ctx.fillText('TỰ NHIÊN', w / 2 + 12, 346);

  ctx.fillStyle = '#f5cb6e';
  ctx.font = '700 58px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('NÂNG CAO', w / 2 + 12, 434);
  ctx.shadowBlur = 0;

  // Centerpiece golden science emblem (3 atomic orbits + nucleus)
  const cx = w / 2 + 12;
  const cy = 626;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#e5bd67';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.ellipse(0, 0, 132, 48, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Electron dot
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.arc(132, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#f5cb6e';
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle gold bottom band
  ctx.fillStyle = 'rgba(229, 189, 103, 0.14)';
  ctx.fillRect(68, 822, w - 130, 88);
  ctx.fillStyle = '#e2eef8';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Khối lượng · Thể tích · Lực · Khối lượng riêng', cx, 875);

  ctx.fillStyle = '#e5bd67';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('OPENLAB 3D EDITION', cx, 944);

  return configureColorTexture(canvas, anisotropy);
}

export function createBookSpineTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#092033');
  grad.addColorStop(0.5, '#153e5c');
  grad.addColorStop(1, '#092033');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Gold foil spine bands
  ctx.fillStyle = '#e5bd67';
  ctx.fillRect(72, 0, 14, h);
  ctx.fillRect(w - 86, 0, 14, h);
  ctx.fillRect(102, 0, 4, h);
  ctx.fillRect(w - 106, 0, 4, h);

  ctx.fillStyle = '#fff8e7';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KHOA HỌC TỰ NHIÊN NÂNG CAO', w / 2, h / 2);

  return configureColorTexture(canvas, anisotropy);
}

export function createBookPagesTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f5eedb';
  ctx.fillRect(0, 0, w, h);

  const rng = mulberry32(808);
  for (let y = 2; y < h; y += 3) {
    const shade = 212 + Math.floor((rng() - 0.5) * 28);
    ctx.strokeStyle = `rgb(${shade}, ${shade - 8}, ${shade - 24})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  return configureColorTexture(canvas, anisotropy);
}

