/**
 * ASCII Camera & Raycaster Engine Pure Functional Core.
 * - Wolfenstein 3D style DDA (Digital Differential Analyzer) raycaster
 * - 3D Torus (Andy Sloane donut.c z-buffer & surface normal lighting)
 * - 3D Shaded Cube & DNA Double Helix procedural rasterizers
 * - Synthetic interference plasma wave generator
 * - Luminance to monospace ASCII character quantization with midpoint contrast
 */

export const DEFAULT_ASCII_RAMP = ' .:-=+*#%@';

/**
 * Casts a full frame of DDA rays against a 2D tile map, writing [0..255] luminance into outLuma.
 */
export function castDdaRayFrame(
  mapGrid: Uint8Array,
  mapSize: number,
  posX: number,
  posY: number,
  dirX: number,
  dirY: number,
  planeX: number,
  planeY: number,
  cols: number,
  rows: number,
  outLuma: Uint8Array,
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows) || !Number.isFinite(mapSize)) return;
  const safeCols = Math.floor(cols);
  const safeRows = Math.floor(rows);
  const safeMapSize = Math.floor(mapSize);
  if (
    safeCols <= 0 ||
    safeRows <= 0 ||
    safeMapSize <= 0 ||
    outLuma.length < safeCols * safeRows ||
    mapGrid.length < safeMapSize * safeMapSize
  ) {
    return;
  }
  const safePosX = Number.isFinite(posX) ? posX : safeMapSize * 0.5;
  const safePosY = Number.isFinite(posY) ? posY : safeMapSize * 0.5;
  const safeDirX = Number.isFinite(dirX) ? dirX : 1;
  const safeDirY = Number.isFinite(dirY) ? dirY : 0;
  const safePlaneX = Number.isFinite(planeX) ? planeX : 0;
  const safePlaneY = Number.isFinite(planeY) ? planeY : 0.66;

  cols = safeCols;
  rows = safeRows;
  mapSize = safeMapSize;
  posX = safePosX;
  posY = safePosY;
  dirX = safeDirX;
  dirY = safeDirY;
  planeX = safePlaneX;
  planeY = safePlaneY;

  for (let x = 0; x < cols; x++) {
    // Camera plane ray parameter [-1..1]
    const cameraX = (2 * x) / cols - 1;
    const rayDirX = dirX + planeX * cameraX;
    const rayDirY = dirY + planeY * cameraX;

    let mapX = Math.floor(posX);
    let mapY = Math.floor(posY);

    const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
    const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

    let stepX = 0;
    let stepY = 0;
    let sideDistX = 0;
    let sideDistY = 0;

    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = (posX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - posX) * deltaDistX;
    }

    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = (posY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - posY) * deltaDistY;
    }

    // DDA Stepping
    let hit = 0;
    let side = 0; // 0: X-wall (N/S), 1: Y-wall (E/W)
    const maxSteps = 48;

    for (let s = 0; s < maxSteps; s++) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      if (mapX >= 0 && mapX < mapSize && mapY >= 0 && mapY < mapSize) {
        if (mapGrid[mapY * mapSize + mapX] > 0) {
          hit = 1;
          break;
        }
      } else {
        break;
      }
    }

    let perpWallDist = 1.0;
    if (hit) {
      perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
    } else {
      perpWallDist = 16.0;
    }
    perpWallDist = Math.max(0.1, perpWallDist);

    // Height of wall strip
    const lineHeight = Math.floor(rows / perpWallDist);
    const drawStart = Math.max(0, Math.floor(-lineHeight / 2 + rows / 2));
    const drawEnd = Math.min(rows - 1, Math.floor(lineHeight / 2 + rows / 2));

    // Directional shading + distance fog attenuation
    const baseLuma = side === 0 ? 255 : 180;
    const fogFactor = Math.max(0.08, 1.0 - perpWallDist / (mapSize * 0.8));
    const wallLuma = Math.min(255, Math.floor(baseLuma * fogFactor));

    for (let y = 0; y < rows; y++) {
      const idx = y * cols + x;
      if (y < drawStart) {
        // Ceiling
        outLuma[idx] = Math.floor(((rows / 2 - y) / (rows / 2)) * 25);
      } else if (y <= drawEnd) {
        // Wall
        outLuma[idx] = wallLuma;
      } else {
        // Floor
        outLuma[idx] = Math.floor(((y - rows / 2) / (rows / 2)) * 60);
      }
    }
  }
}

/**
 * Renders a 3D spinning torus (donut.c surface normal & z-buffer projection) into outLuma [0..255].
 */
export function renderSpinningTorusFrame(
  cols: number,
  rows: number,
  rotA: number,
  rotB: number,
  outLuma: Uint8Array,
  zBuffer?: Float32Array,
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  if (cols <= 0 || rows <= 0 || outLuma.length < cols * rows) return;
  rotA = Number.isFinite(rotA) ? rotA % (Math.PI * 2) : 0;
  rotB = Number.isFinite(rotB) ? rotB % (Math.PI * 2) : 0;
  outLuma.fill(0);
  const zBuf = zBuffer && zBuffer.length >= cols * rows ? zBuffer : new Float32Array(cols * rows);
  zBuf.fill(0);

  const cosA = Math.cos(rotA);
  const sinA = Math.sin(rotA);
  const cosB = Math.cos(rotB);
  const sinB = Math.sin(rotB);

  const R1 = 1.0;
  const R2 = 2.0;
  const K2 = 5.0;
  const K1 = (cols * K2 * 3) / (8 * (R1 + R2));

  for (let theta = 0; theta < 6.28318; theta += 0.07) {
    const costheta = Math.cos(theta);
    const sintheta = Math.sin(theta);

    for (let phi = 0; phi < 6.28318; phi += 0.025) {
      const cosphi = Math.cos(phi);
      const sinphi = Math.sin(phi);

      const circlex = R2 + R1 * costheta;
      const circley = R1 * sintheta;

      const x = circlex * (cosB * cosphi + sinA * sinB * sinphi) - circley * cosA * sinB;
      const y = circlex * (sinB * cosphi - sinA * cosB * sinphi) + circley * cosA * cosB;
      const z = K2 + cosA * circlex * sinphi + circley * sinA;
      const ooz = 1 / z;

      const xp = Math.floor(cols / 2 + K1 * ooz * x);
      const yp = Math.floor(rows / 2 - K1 * ooz * y * 0.5);

      if (xp >= 0 && xp < cols && yp >= 0 && yp < rows) {
        const L =
          cosphi * costheta * sinB -
          cosA * costheta * sinphi -
          sinA * sintheta +
          cosB * (cosA * sintheta - costheta * sinA * sinphi);

        const idx = yp * cols + xp;
        if (ooz > zBuf[idx]) {
          zBuf[idx] = ooz;
          const luma = Math.max(20, Math.min(255, Math.floor(((L + 1.414) / 2.828) * 255)));
          outLuma[idx] = luma;
        }
      }
    }
  }
}

/**
 * Renders a 3D rotating shaded cube into outLuma [0..255].
 */
export function renderRotatingCubeFrame(
  cols: number,
  rows: number,
  rotA: number,
  rotB: number,
  outLuma: Uint8Array,
  zBuffer?: Float32Array,
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  if (cols <= 0 || rows <= 0 || outLuma.length < cols * rows) return;
  rotA = Number.isFinite(rotA) ? rotA % (Math.PI * 2) : 0;
  rotB = Number.isFinite(rotB) ? rotB % (Math.PI * 2) : 0;
  outLuma.fill(0);
  const zBuf = zBuffer && zBuffer.length >= cols * rows ? zBuffer : new Float32Array(cols * rows);
  zBuf.fill(0);

  const cosA = Math.cos(rotA);
  const sinA = Math.sin(rotA);
  const cosB = Math.cos(rotB);
  const sinB = Math.sin(rotB);

  const cubeHalf = 1.35;
  const step = 0.08;
  const K2 = 4.5;
  const scale = Math.min(cols * 0.45, rows * 0.95) * 1.4;

  // 6 faces with distinct base luminance
  const faces: Array<[number, number, number, number]> = [
    [0, 0, 1, 250],
    [0, 0, -1, 190],
    [0, 1, 0, 220],
    [0, -1, 0, 150],
    [1, 0, 0, 205],
    [-1, 0, 0, 130],
  ];

  for (let f = 0; f < faces.length; f++) {
    const [nx, ny, nz, baseLuma] = faces[f];
    for (let u = -cubeHalf; u <= cubeHalf; u += step) {
      for (let v = -cubeHalf; v <= cubeHalf; v += step) {
        let px = nx !== 0 ? nx * cubeHalf : u;
        let py = ny !== 0 ? ny * cubeHalf : nx !== 0 ? u : v;
        let pz = nz !== 0 ? nz * cubeHalf : v;

        // Rotate X (rotA) then Y (rotB)
        const y1 = py * cosA - pz * sinA;
        const z1 = py * sinA + pz * cosA;
        const x2 = px * cosB + z1 * sinB;
        const z2 = -px * sinB + z1 * cosB;

        const ooz = 1 / (K2 + z2);
        const xp = Math.floor(cols / 2 + scale * ooz * x2);
        const yp = Math.floor(rows / 2 - scale * ooz * y1 * 0.5);

        if (xp >= 0 && xp < cols && yp >= 0 && yp < rows) {
          const idx = yp * cols + xp;
          if (ooz > zBuf[idx]) {
            zBuf[idx] = ooz;
            const edgeDist = Math.max(Math.abs(u), Math.abs(v));
            const isBorder = edgeDist > cubeHalf - step * 1.2;
            outLuma[idx] = isBorder ? 255 : baseLuma;
          }
        }
      }
    }
  }
}

/**
 * Renders a 3D rotating DNA double-helix with base-pair rungs into outLuma [0..255].
 */
export function renderDnaHelixFrame(
  cols: number,
  rows: number,
  tick: number,
  rotA: number,
  outLuma: Uint8Array,
): void {
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) return;
  cols = Math.floor(cols);
  rows = Math.floor(rows);
  if (cols <= 0 || rows <= 0 || outLuma.length < cols * rows) return;
  tick = Number.isFinite(tick) ? tick % (Math.PI * 2000) : 0;
  rotA = Number.isFinite(rotA) ? rotA % (Math.PI * 2) : 0;
  outLuma.fill(0);
  const centerX = cols / 2;
  const amplitude = cols * 0.26;

  for (let y = 0; y < rows; y++) {
    const normY = (y / rows) * Math.PI * 3.0;
    const phase = normY + tick * 1.2 + rotA;

    const x1 = Math.floor(centerX + Math.sin(phase) * amplitude);
    const z1 = Math.cos(phase); // [-1..1]
    const x2 = Math.floor(centerX + Math.sin(phase + Math.PI) * amplitude);
    const z2 = Math.cos(phase + Math.PI);

    // Base pair rung every 3 rows
    if (y % 3 === 0) {
      const minX = Math.max(0, Math.min(x1, x2));
      const maxX = Math.min(cols - 1, Math.max(x1, x2));
      for (let rx = minX; rx <= maxX; rx++) {
        const t = maxX === minX ? 0.5 : (rx - minX) / (maxX - minX);
        const rungLuma = Math.floor(95 + Math.sin(t * Math.PI) * 85);
        outLuma[y * cols + rx] = Math.max(outLuma[y * cols + rx], rungLuma);
      }
    }

    // Backbone strand balls (3 chars wide)
    const luma1 = Math.floor(140 + (z1 + 1) * 57);
    const luma2 = Math.floor(140 + (z2 + 1) * 57);
    for (let dx = -1; dx <= 1; dx++) {
      if (x1 + dx >= 0 && x1 + dx < cols) {
        outLuma[y * cols + x1 + dx] = Math.max(outLuma[y * cols + x1 + dx], luma1);
      }
      if (x2 + dx >= 0 && x2 + dx < cols) {
        outLuma[y * cols + x2 + dx] = Math.max(outLuma[y * cols + x2 + dx], luma2);
      }
    }
  }
}

/**
 * Quantizes a luminance buffer into a newline-delimited ASCII text frame.
 */
export function mapLuminanceToAscii(
  lumaBuffer: Uint8Array,
  cols: number,
  rows: number,
  ramp = DEFAULT_ASCII_RAMP,
  invert = false,
  contrast = 1.0,
): string {
  const rampLen = ramp.length;
  if (rampLen === 0 || !Number.isFinite(cols) || !Number.isFinite(rows)) return '';
  const safeCols = Math.floor(cols);
  const safeRows = Math.floor(rows);
  if (safeCols <= 0 || safeRows <= 0) return '';
  cols = safeCols;
  rows = safeRows;
  const safeContrast = Number.isFinite(contrast) ? Math.max(0, contrast) : 1.0;

  const lines: string[] = [];

  for (let y = 0; y < rows; y++) {
    let line = '';
    const rowOffset = y * cols;
    for (let x = 0; x < cols; x++) {
      const idx = rowOffset + x;
      const luma = idx < lumaBuffer.length ? lumaBuffer[idx] : 0;
      let lum = luma / 255;
      if (safeContrast !== 1.0) {
        lum = Math.min(1.0, Math.max(0.0, (lum - 0.5) * safeContrast + 0.5));
      }
      if (invert) lum = 1.0 - lum;
      const charIdx = Math.min(rampLen - 1, Math.max(0, Math.floor(lum * rampLen)));
      line += ramp[charIdx];
    }
    lines.push(line);
  }

  return lines.join('\n');
}
