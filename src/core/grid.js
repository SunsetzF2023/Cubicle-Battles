// Pure ES6 grid math: rotation, placement, star-adjacency, and fusion detection
import { ITEMS, RECIPES } from "../data/items.js";

export const GRID_COLS = 5;
export const GRID_ROWS = 4;

export function createInitialUnlocked() {
  const unlocked = new Set();
  for (let y = 0; y <= 2; y++) {
    for (let x = 1; x <= 3; x++) {
      unlocked.add(`${x},${y}`);
    }
  }
  return unlocked;
}

export function getRotatedDims(item, rot = 0) {
  const r = ((rot % 4) + 4) % 4;
  return r % 2 === 1 ? { w: item.h, h: item.w } : { w: item.w, h: item.h };
}

export function getOccupiedCells(itemId, x, y, rot = 0) {
  const item = ITEMS[itemId];
  if (!item) return [];
  const { w, h } = getRotatedDims(item, rot);
  const cells = [];
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      cells.push({ x: x + dx, y: y + dy });
    }
  }
  return cells;
}

/**
 * Rotate relative star offsets clockwise around the item's top-left bounding box.
 */
export function rotateOffset(dx, dy, origW, origH, rot = 0) {
  const r = ((rot % 4) + 4) % 4;
  if (r === 0) return [dx, dy];
  if (r === 1) return [origH - 1 - dy, dx];
  if (r === 2) return [origW - 1 - dx, origH - 1 - dy];
  return [dy, origW - 1 - dx];
}

export function getStarCells(itemId, x, y, rot = 0) {
  const item = ITEMS[itemId];
  if (!item || !item.stars) return [];
  const seen = new Set();
  const res = [];
  for (const [dx, dy] of item.stars) {
    const [rx, ry] = rotateOffset(dx, dy, item.w, item.h, rot);
    const sx = x + rx;
    const sy = y + ry;
    if (sx >= 0 && sx < GRID_COLS && sy >= 0 && sy < GRID_ROWS) {
      const key = `${sx},${sy}`;
      if (!seen.has(key)) {
        seen.add(key);
        res.push({ x: sx, y: sy });
      }
    }
  }
  return res;
}

export function canPlace(placed, unlocked, itemId, x, y, rot = 0, ignoreUid = null) {
  const cells = getOccupiedCells(itemId, x, y, rot);
  if (!cells.length) return false;
  for (const c of cells) {
    if (c.x < 0 || c.x >= GRID_COLS || c.y < 0 || c.y >= GRID_ROWS) return false;
    if (!unlocked.has(`${c.x},${c.y}`)) return false;
  }
  const cellSet = new Set(cells.map((c) => `${c.x},${c.y}`));
  for (const u of placed) {
    if (u.uid === ignoreUid) continue;
    for (const oc of getOccupiedCells(u.itemId, u.x, u.y, u.rot)) {
      if (cellSet.has(`${oc.x},${oc.y}`)) return false;
    }
  }
  return true;
}

export function isAdjacentToUnlocked(unlocked, x, y) {
  if (unlocked.has(`${x},${y}`)) return false;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  return dirs.some(([dx, dy]) => unlocked.has(`${x + dx},${y + dy}`));
}

export function getStarNeighbors(placed, unit) {
  const starSet = new Set(getStarCells(unit.itemId, unit.x, unit.y, unit.rot).map((c) => `${c.x},${c.y}`));
  const neighbors = [];
  for (const other of placed) {
    if (other.uid === unit.uid) continue;
    const occ = getOccupiedCells(other.itemId, other.x, other.y, other.rot);
    if (occ.some((c) => starSet.has(`${c.x},${c.y}`))) {
      neighbors.push(other);
    }
  }
  return neighbors;
}

export function areUnitsAdjacent(u1, u2) {
  const cells1 = getOccupiedCells(u1.itemId, u1.x, u1.y, u1.rot);
  const cells2 = getOccupiedCells(u2.itemId, u2.x, u2.y, u2.rot);
  for (const a of cells1) {
    for (const b of cells2) {
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) return true;
    }
  }
  return false;
}

/**
 * Find any pair of placed colleagues that match a promotion recipe and are adjacent.
 */
export function findPendingFusions(placed) {
  const matches = [];
  const used = new Set();
  for (const recipe of RECIPES) {
    const [idA, idB] = recipe.inputs;
    for (const uA of placed) {
      if (used.has(uA.uid) || uA.itemId !== idA) continue;
      for (const uB of placed) {
        if (used.has(uB.uid) || uB.uid === uA.uid || uB.itemId !== idB) continue;
        if (areUnitsAdjacent(uA, uB)) {
          used.add(uA.uid);
          used.add(uB.uid);
          matches.push({ a: uA, b: uB, recipe });
          break;
        }
      }
    }
  }
  return matches;
}
