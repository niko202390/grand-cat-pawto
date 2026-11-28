import * as THREE from 'three';

// Procedural stylized hieroglyphic & Ancient Egyptian textures rendered on 2D canvases.
// Gives every temple wall, sandstone road, obelisk, and awning crisp painted relief art
// that complements flat-shaded low-poly Blender-style geometry.

function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function drawGlyph(ctx, type, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (type) {
    case 0: // Ankh
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.24, size * 0.2, size * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, 0.04 * size);
      ctx.lineTo(size * 0.3, 0.04 * size);
      ctx.moveTo(0, 0.02 * size);
      ctx.lineTo(0, size * 0.45);
      ctx.stroke();
      break;
    case 1: // Eye of Horus (stylized)
      ctx.beginPath();
      ctx.moveTo(-size * 0.38, -size * 0.06);
      ctx.quadraticCurveTo(0, -size * 0.34, size * 0.38, -size * 0.04);
      ctx.quadraticCurveTo(0, size * 0.18, -size * 0.38, -size * 0.06);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -size * 0.05, size * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, size * 0.08);
      ctx.lineTo(-size * 0.12, size * 0.38);
      ctx.moveTo(size * 0.12, size * 0.08);
      ctx.quadraticCurveTo(size * 0.28, size * 0.3, size * 0.08, size * 0.38);
      ctx.stroke();
      break;
    case 2: // Seated Bastet Cat silhouette
      ctx.beginPath();
      ctx.moveTo(-size * 0.22, size * 0.4);
      ctx.lineTo(-size * 0.15, -size * 0.05);
      ctx.lineTo(-size * 0.22, -size * 0.35); // ear 1
      ctx.lineTo(-size * 0.05, -size * 0.22);
      ctx.lineTo(size * 0.12, -size * 0.36); // ear 2
      ctx.lineTo(size * 0.14, -size * 0.08);
      ctx.quadraticCurveTo(size * 0.3, size * 0.12, size * 0.22, size * 0.4);
      ctx.closePath();
      ctx.fill();
      break;
    case 3: // Sun-disc & Scarab wings
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-size * 0.42, size * 0.14);
      ctx.lineTo(size * 0.42, size * 0.14);
      ctx.moveTo(-size * 0.32, size * 0.28);
      ctx.lineTo(size * 0.32, size * 0.28);
      ctx.stroke();
      break;
    case 4: // Papyrus Reed / Lotus
      ctx.beginPath();
      ctx.moveTo(0, size * 0.42);
      ctx.lineTo(0, -size * 0.1);
      ctx.moveTo(0, -size * 0.08);
      ctx.lineTo(-size * 0.28, -size * 0.34);
      ctx.lineTo(0, -size * 0.22);
      ctx.lineTo(size * 0.28, -size * 0.34);
      ctx.lineTo(0, -size * 0.08);
      ctx.stroke();
      break;
    default: // Water wave zig-zag (Nile glyph)
      ctx.beginPath();
      for (let i = -3; i <= 3; i++) {
        const x = i * (size * 0.13);
        const y = i % 2 === 0 ? -size * 0.1 : size * 0.1;
        if (i === -3) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
  }
  ctx.restore();
}

export function createTextures() {
  // 1. Temple Sandstone Wall with Painted Hieroglyphic Frieze
  const templeWall = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#dec089';
    ctx.fillRect(0, 0, w, h);

    // Masonry block seams
    ctx.strokeStyle = 'rgba(138, 96, 48, 0.42)';
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const offset = (y / 64) % 2 === 0 ? 0 : 64;
      for (let x = offset; x < w; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 64);
        ctx.stroke();
      }
    }

    // Top colorful Kheker / Lapis-Turquoise-Gold frieze band
    ctx.fillStyle = '#193c73';
    ctx.fillRect(0, 20, w, 22);
    ctx.fillStyle = '#24b2aa';
    ctx.fillRect(0, 42, w, 12);
    ctx.fillStyle = '#e5b23a';
    ctx.fillRect(0, 54, w, 10);

    // Middle cartouche hieroglyphic band
    ctx.fillStyle = 'rgba(246, 231, 193, 0.55)';
    ctx.fillRect(0, 148, w, 132);
    ctx.strokeStyle = '#9e5d21';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 148, w, 132);

    const palette = ['#173d78', '#b83728', '#1f8a84', '#6b4218'];
    for (let col = 0; col < 6; col++) {
      const cx = 44 + col * 84;
      drawGlyph(ctx, col % 6, cx, 188, 34, palette[col % palette.length]);
      drawGlyph(ctx, (col + 2) % 6, cx, 246, 30, palette[(col + 1) % palette.length]);
    }

    // Lower geometric dado border
    ctx.fillStyle = '#b93c2b';
    ctx.fillRect(0, 396, w, 14);
    ctx.fillStyle = '#173d78';
    ctx.fillRect(0, 410, w, 18);
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? '#f0be49' : '#24b2aa';
      ctx.fillRect(x, 428, 32, 16);
    }
  });

  // 2. Mudbrick House Wall (painted plaster + terracotta trim)
  const mudbrick = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e2be84';
    ctx.fillRect(0, 0, w, h);
    // Warm subtle speckles
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(176,123,60,0.16)' : 'rgba(255,244,214,0.16)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 6, 4);
    }
    // Painted turquoise & red roof trim
    ctx.fillStyle = '#24a59d';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#c4452e';
    ctx.fillRect(0, 24, w, 10);
    // Small decorative glyphs
    drawGlyph(ctx, 0, 64, 132, 26, '#8f5924');
    drawGlyph(ctx, 2, 192, 132, 26, '#1a4278');
  });

  // 3. Desert Sand Ground
  const desertSand = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e3be76';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(196, 148, 72, 0.35)';
    ctx.lineWidth = 6;
    for (let y = 16; y < h; y += 36) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 32) {
        const wy = y + Math.sin((x / w) * Math.PI * 4) * 6;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 550; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,205,0.22)' : 'rgba(155,105,40,0.16)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
    }
  }, 24, 24);

  // 4. Sandstone Avenue Road with Golden Border
  const roadTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c9a66b';
    ctx.fillRect(0, 0, w, h);
    // Paving slabs
    ctx.strokeStyle = 'rgba(110, 76, 36, 0.38)';
    ctx.lineWidth = 3;
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      for (let x = ((y / 32) % 2) * 32; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
    // Turquoise & gold curbstones on left/right
    ctx.fillStyle = '#209c96';
    ctx.fillRect(0, 0, 14, h);
    ctx.fillRect(w - 14, 0, 14, h);
    ctx.fillStyle = '#f0be49';
    ctx.fillRect(14, 0, 6, h);
    ctx.fillRect(w - 20, 0, 6, h);
  }, 1, 14);

  // 5. Obelisk Carved Hieroglyphic Column
  const obeliskTex = makeCanvasTexture(128, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d9ae77';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7e4d1e';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 16, w - 28, h - 32);
    for (let i = 0; i < 8; i++) {
      drawGlyph(ctx, i % 6, w / 2, 54 + i * 56, 32, i % 2 === 0 ? '#183d78' : '#7a3514');
    }
  });

  // 6. Awning Stripes
  const awningRed = makeCanvasTexture(128, 128, (ctx, w, h) => {
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? '#c93c2b' : '#f7e6bd';
      ctx.fillRect(x, 0, 32, h);
    }
  });

  const awningBlue = makeCanvasTexture(128, 128, (ctx, w, h) => {
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? '#1c5399' : '#f5d276';
      ctx.fillRect(x, 0, 32, h);
    }
  });

  // 7. Nile River Shimmer
  const nileWater = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1a8d96';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(130, 245, 240, 0.35)';
    ctx.lineWidth = 4;
    for (let y = 12; y < h; y += 28) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const wy = y + Math.sin((x / w) * Math.PI * 4 + y) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  }, 4, 24);

  return {
    templeWall,
    mudbrick,
    desertSand,
    roadTex,
    obeliskTex,
    awningRed,
    awningBlue,
    nileWater,
  };
}
