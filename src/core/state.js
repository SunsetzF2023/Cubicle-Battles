// Pure ES6 Run State & localStorage persistence
import { ITEMS } from "../data/items.js";
import { EVENTS } from "../data/enemies.js";
import { STORY_EVENTS, pickStoryEvent } from "../data/events.js";
import { getHeroById } from "../data/heroes.js";
import { ROUTE_NODES, rollRouteChoices } from "../data/nodes.js";
import { canPlace, createInitialUnlocked, findPendingFusions, isAdjacentToUnlocked } from "./grid.js";
import { refreshShopOffers, rollShopOffers } from "./shop.js";

const SAVE_KEY = "cubicle_battles_save_v6";
const CAREER_KEY = "cubicle_battles_career_v1";

export function loadCareerStats() {
  try {
    if (typeof localStorage === "undefined") return { totalWins: 0, clears: 0, bestWins: 0 };
    const raw = localStorage.getItem(CAREER_KEY);
    if (!raw) return { totalWins: 0, clears: 0, bestWins: 0 };
    return JSON.parse(raw);
  } catch {
    return { totalWins: 0, clears: 0, bestWins: 0 };
  }
}

export function recordCareerResult(wins, cleared) {
  const cur = loadCareerStats();
  cur.totalWins += wins;
  if (cleared) cur.clears += 1;
  if (wins > cur.bestWins) cur.bestWins = wins;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(CAREER_KEY, JSON.stringify(cur));
    }
  } catch {
    // ignore
  }
  return cur;
}

let uidCounter = 1;
export function nextUid(prefix = "u") {
  return `${prefix}_${Date.now()}_${uidCounter++}`;
}

export function createNewRun(rng = Math.random, heroId = "teg") {
  const unlocked = createInitialUnlocked();
  const hero = getHeroById(heroId);
  const state = {
    heroId: hero.id,
    needsHeroPick: heroId === null,
    round: 1,
    maxRounds: 8,
    budget: hero.budget,
    hp: hero.hp,
    lives: hero.lives,
    wins: 0,
    unlockedCells: Array.from(unlocked),
    placed: [
      { uid: nextUid("init"), itemId: hero.startUnit, x: 1, y: 1, rot: 0, tier: 1, sockets: [] },
    ],
    bench: [], // { uid, itemId, sockets }
    shop: rollShopOffers(1, 3, rng, hero.id),
    expandCost: 2,
    pendingEvent: null,
    activeStoryEventId: null,
    seenEvents: [],
    policies: [],
    traits: { reputation: 0, scheming: 0, compliance: 0, slacking: 0 },
    flags: {},
    routeChoices: rollRouteChoices(rng),
    lastResult: null,
    gameOver: false,
  };
  return state;
}

export function resolveStoryChoice(state, choiceIdx, rng = Math.random) {
  const ev = STORY_EVENTS.find((e) => e.id === state.activeStoryEventId);
  if (!ev) return { ok: false, reason: "无进行中的大事件" };
  const choice = ev.choices[choiceIdx];
  if (!choice) return { ok: false, reason: "无效选项" };
  const msg = choice.apply(state, rng, nextUid);
  if (!state.seenEvents.includes(ev.id)) state.seenEvents.push(ev.id);
  state.activeStoryEventId = null;
  return { ok: true, msg };
}

export function selectHero(state, heroId, rng = Math.random) {
  const fresh = createNewRun(rng, heroId);
  fresh.needsHeroPick = false;
  Object.assign(state, fresh);
  return state;
}

export function chooseRouteNode(state, nodeId, rng = Math.random) {
  if (!state.routeChoices || !state.routeChoices.includes(nodeId)) {
    return { ok: false, reason: "无效的路线节点" };
  }
  const node = ROUTE_NODES.find((n) => n.id === nodeId);
  if (!node) return { ok: false, reason: "未找到节点" };
  const unlocked = getUnlockedSet(state);
  const msg = node.apply(state, rng, nextUid, unlocked);
  state.routeChoices = null;
  return { ok: true, msg };
}

export function getUnlockedSet(state) {
  return new Set(state.unlockedCells);
}

export function saveRun(state) {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

export function loadRun() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearRun() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(SAVE_KEY);
    }
  } catch {
    // ignore
  }
}

export function buyOffer(state, offerId) {
  const off = state.shop.find((o) => o.offerId === offerId);
  if (!off || off.sold) return { ok: false, reason: "商品已售出" };
  const item = ITEMS[off.itemId];
  if (!item) return { ok: false, reason: "未知物品" };
  if (state.budget < item.cost) return { ok: false, reason: "部门预算不足！" };

  state.budget -= item.cost;
  off.sold = true;
  off.locked = false;

  // Same-name automatic merge upgrade (Lv.1 -> Lv.5 MAX!) for colleagues
  if (item.kind === "colleague") {
    const existingPlaced = state.placed.find((u) => u.itemId === item.id && (u.tier || 1) < 5);
    if (existingPlaced) {
      existingPlaced.tier = Math.min(5, (existingPlaced.tier || 1) + 1);
      return { ok: true, upgraded: true, unit: existingPlaced, tier: existingPlaced.tier };
    }
    const existingBench = state.bench.find((b) => b.itemId === item.id && (b.tier || 1) < 5);
    if (existingBench) {
      existingBench.tier = Math.min(5, (existingBench.tier || 1) + 1);
      return { ok: true, upgraded: true, unit: existingBench, tier: existingBench.tier };
    }
  }

  const newUnit = { uid: nextUid("item"), itemId: item.id, tier: 1, sockets: [] };
  state.bench.push(newUnit);
  return { ok: true, upgraded: false, unit: newUnit, tier: 1 };
}

export function toggleLockOffer(state, offerId) {
  const off = state.shop.find((o) => o.offerId === offerId);
  if (!off || off.sold) return false;
  off.locked = !off.locked;
  return true;
}

export function rerollShop(state, rng = Math.random) {
  if (state.budget < 1) return { ok: false, reason: "预算不足（刷新需要 1 预算）" };
  state.budget -= 1;
  state.shop = refreshShopOffers(state.shop, state.round, rng, state.heroId);
  return { ok: true };
}

export function expandCell(state, x, y) {
  const unlocked = getUnlockedSet(state);
  if (!isAdjacentToUnlocked(unlocked, x, y)) {
    return { ok: false, reason: "只能扩建与已解锁工位相邻的格子！" };
  }
  if (state.budget < state.expandCost) {
    return { ok: false, reason: `扩建需要 ${state.expandCost} 预算！` };
  }
  state.budget -= state.expandCost;
  state.unlockedCells.push(`${x},${y}`);
  return { ok: true };
}

export function placeFromBench(state, uid, x, y, rot = 0) {
  const idx = state.bench.findIndex((b) => b.uid === uid);
  if (idx === -1) return { ok: false, reason: "未在备选区找到" };
  const b = state.bench[idx];
  const item = ITEMS[b.itemId];
  if (item.kind !== "colleague") {
    return { ok: false, reason: "外设需要直接拖放到已上阵的同事身上镶嵌！" };
  }
  const unlocked = getUnlockedSet(state);
  if (!canPlace(state.placed, unlocked, b.itemId, x, y, rot)) {
    return { ok: false, reason: "工位空间不足或未解锁！" };
  }
  state.bench.splice(idx, 1);
  state.placed.push({ uid: b.uid, itemId: b.itemId, x, y, rot, tier: b.tier || 1, sockets: b.sockets || [] });
  return { ok: true };
}

export function movePlaced(state, uid, x, y, rot = 0) {
  const u = state.placed.find((p) => p.uid === uid);
  if (!u) return { ok: false, reason: "未找到同事" };
  const unlocked = getUnlockedSet(state);
  if (!canPlace(state.placed, unlocked, u.itemId, x, y, rot, uid)) {
    return { ok: false, reason: "目标工位不可放置！" };
  }
  u.x = x;
  u.y = y;
  u.rot = rot;
  return { ok: true };
}

export function returnToBench(state, uid) {
  const idx = state.placed.findIndex((p) => p.uid === uid);
  if (idx === -1) return { ok: false, reason: "未找到该同事" };
  const [u] = state.placed.splice(idx, 1);
  state.bench.push({ uid: u.uid, itemId: u.itemId, tier: u.tier || 1, sockets: u.sockets || [] });
  return { ok: true };
}

export function socketPeripheral(state, benchUid, targetUid) {
  const idx = state.bench.findIndex((b) => b.uid === benchUid);
  if (idx === -1) return { ok: false, reason: "外设不在备选区" };
  const periph = state.bench[idx];
  if (ITEMS[periph.itemId]?.kind !== "peripheral") return { ok: false, reason: "不是工位外设" };

  const target = state.placed.find((p) => p.uid === targetUid);
  if (!target) return { ok: false, reason: "未找到目标同事" };
  const maxSlots = ITEMS[target.itemId]?.slots || 0;
  if ((target.sockets?.length || 0) >= maxSlots) {
    return { ok: false, reason: `${ITEMS[target.itemId].name} 的外设插槽已满！` };
  }
  target.sockets = [...(target.sockets || []), periph.itemId];
  state.bench.splice(idx, 1);
  return { ok: true };
}

export function sellUnit(state, uid) {
  const pIdx = state.placed.findIndex((p) => p.uid === uid);
  if (pIdx !== -1) {
    const u = state.placed[pIdx];
    const refund = Math.max(1, Math.floor((ITEMS[u.itemId]?.cost || 2) * 0.7));
    state.placed.splice(pIdx, 1);
    state.budget += refund;
    return { ok: true, refund };
  }
  const bIdx = state.bench.findIndex((b) => b.uid === uid);
  if (bIdx !== -1) {
    const u = state.bench[bIdx];
    const refund = Math.max(1, Math.floor((ITEMS[u.itemId]?.cost || 2) * 0.7));
    state.bench.splice(bIdx, 1);
    state.budget += refund;
    return { ok: true, refund };
  }
  return { ok: false };
}

export function resolveFusionsAfterRound(state) {
  const fusions = findPendingFusions(state.placed);
  const fusedNames = [];
  for (const { a, b, recipe } of fusions) {
    const outItem = ITEMS[recipe.output];
    const sockets = [...(a.sockets || []), ...(b.sockets || [])].slice(0, outItem.slots || 2);
    state.placed = state.placed.filter((u) => u.uid !== a.uid && u.uid !== b.uid);
    const unlocked = getUnlockedSet(state);
    if (canPlace(state.placed, unlocked, outItem.id, a.x, a.y, 0)) {
      state.placed.push({ uid: nextUid("fuse"), itemId: outItem.id, x: a.x, y: a.y, rot: 0, sockets });
    } else if (canPlace(state.placed, unlocked, outItem.id, b.x, b.y, 0)) {
      state.placed.push({ uid: nextUid("fuse"), itemId: outItem.id, x: b.x, y: b.y, rot: 0, sockets });
    } else {
      state.bench.push({ uid: nextUid("fuse"), itemId: outItem.id, sockets });
    }
    fusedNames.push(recipe.label);
  }
  return fusedNames;
}

export function advanceAfterBattle(state, win, rng = Math.random) {
  if (win) {
    state.wins += 1;
  } else {
    state.lives -= 1;
  }

  if (state.lives <= 0 || state.round >= state.maxRounds) {
    state.gameOver = true;
    recordCareerResult(state.wins, state.lives > 0);
    return { fused: [] };
  }

  state.round += 1;
  state.hp = Math.min(150, state.hp + 10);
  const postGold = state.placed.reduce((sum, u) => sum + (ITEMS[u.itemId]?.effect?.postBattleGold || 0), 0);
  state.budget += 6 + Math.min(4, state.round) + postGold;
  const fused = resolveFusionsAfterRound(state);
  state.shop = refreshShopOffers(state.shop, state.round, rng, state.heroId);

  // Trigger a major branching corporate story event on rounds 2, 4, 6 (or chained backlash!)
  if (state.round % 2 === 0) {
    const ev = pickStoryEvent(state, rng);
    if (ev) {
      state.activeStoryEventId = ev.id;
      state.routeChoices = null;
    } else {
      state.routeChoices = rollRouteChoices(rng);
    }
  } else {
    state.routeChoices = rollRouteChoices(rng);
  }

  // Every 3rd round triggers a random workplace event
  if (state.round % 3 === 0) {
    state.pendingEvent = EVENTS[Math.floor(rng() * EVENTS.length)];
  } else {
    state.pendingEvent = null;
  }

  return { fused };
}
