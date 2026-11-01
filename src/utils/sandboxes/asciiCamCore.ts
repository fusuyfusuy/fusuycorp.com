/**
 * ASCII Camera & Raycaster Engine Pure Functional Core.
 * - Wolfenstein 3D style DDA (Digital Differential Analyzer) raycaster
 * - Luminance buffer generation with distance fog and directional face shading
 * - Luminance to monospace ASCII character quantization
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
 * Quantizes a luminance buffer into a newline-delimited ASCII text frame.
 */
export function mapLuminanceToAscii(
  lumaBuffer: Uint8Array,
  cols: number,
  rows: number,
  ramp = DEFAULT_ASCII_RAMP,
  invert = false,
): string {
  const rampLen = ramp.length;
  if (rampLen === 0) return '';

  const lines: string[] = [];

  for (let y = 0; y < rows; y++) {
    let line = '';
    const rowOffset = y * cols;
    for (let x = 0; x < cols; x++) {
      const luma = lumaBuffer[rowOffset + x];
      const normalized = invert ? (255 - luma) / 255 : luma / 255;
      const charIdx = Math.min(rampLen - 1, Math.max(0, Math.floor(normalized * rampLen)));
      line += ramp[charIdx];
    }
    lines.push(line);
  }

  return lines.join('\n');
}
