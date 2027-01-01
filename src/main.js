import "../assets/css/main.css";
import { ITEMS, RARITY_META, RECIPES, TIER_LABELS, getScaledDesc } from "./data/items.js";
import { getEnemyForRound } from "./data/enemies.js";
import { POLICIES, STORY_EVENTS, resolveEnding } from "./data/events.js";
import { HEROES, getHeroById } from "./data/heroes.js";
import { ROUTE_NODES } from "./data/nodes.js";
import {
  GRID_COLS,
  GRID_ROWS,
  canPlace,
  findPendingFusions,
  getOccupiedCells,
  getRotatedDims,
  getStarCells,
  getStarNeighbors,
  isAdjacentToUnlocked,
} from "./core/grid.js";
import { computeActiveSynergies, simulateBattle } from "./core/battle.js";
import {
  advanceAfterBattle,
  buyOffer,
  chooseRouteNode,
  clearRun,
  createNewRun,
  expandCell,
  getUnlockedSet,
  loadCareerStats,
  loadRun,
  movePlaced,
  placeFromBench,
  rerollShop,
  resolveStoryChoice,
  returnToBench,
  saveRun,
  selectHero,
  sellUnit,
  socketPeripheral,
  toggleLockOffer,
} from "./core/state.js";
import { SFX } from "./core/audio.js";
import { getItemArtHtml, getProjectileSvg } from "./ui/art.js";
import { ico } from "./ui/icons.js";

let state = loadRun() || createNewRun(Math.random, null);
let selected = null; // { source: 'bench' | 'placed', uid, rot }
let expandMode = false;
let showCodex = false;
let zoomItemId = null;
let zoomTier = 1;
let zoomSockets = [];
let battleSpeed = 1.6;
let phase = "prep"; // 'prep' | 'battle'
let battlePlayback = null;

const app = document.getElementById("app");

function ensureFxLayer() {
  let layer = document.getElementById("fx-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "fx-layer";
    layer.className = "fx-layer";
    document.body.appendChild(layer);
  }
  return layer;
}

function showToast(msg) {
  const old = document.querySelector(".toast");
  if (old) old.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function highlightDesc(text) {
  return text
    .replace(/(\d+\s*点?(?:内耗|精神内耗|震撼内耗)伤害?|内耗)/g, '<span class="kw-dmg">$1</span>')
    .replace(/(\d+\s*点?(?:业绩|虚空)?护盾|护盾)/g, '<span class="kw-shield">$1</span>')
    .replace(/(「?黑锅」?|\d+\s*层「?黑锅」?)/g, '<span class="kw-poison">$1</span>')
    .replace(/(「?画饼」?)/g, '<span class="kw-pie">$1</span>')
    .replace(/(「?摸鱼」?)/g, '<span class="kw-slack">$1</span>')
    .replace(/(「?PUA」?)/g, '<span class="kw-pua">$1</span>')
    .replace(/(「?吸血」?|「?再生」?|回复\s*\d+\s*点心态值)/g, '<span class="kw-heal">$1</span>');
}

function triggerClass(el, cls, ms = 270) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

function spawnProjectileAndFloat(log, enemyUnits, playerUnits) {
  const layer = ensureFxLayer();
  const actorEl = document.querySelector(`[data-battle-uid="${log.actorUid}"]`);
  const isPlayer = log.side === "player";
  const targetUnits = isPlayer ? enemyUnits : playerUnits;
  const targetHpEl = document.getElementById(isPlayer ? "enemy-hp-bar" : "player-hp-bar");
  if (!actorEl || !targetHpEl) return;

  const isSupportOnly =
    (log.text.includes("护盾+") || log.text.includes("回血+") || log.text.includes("再生+")) &&
    !log.text.includes("内耗-") &&
    !log.text.includes("黑锅+");
  const aRect = actorEl.getBoundingClientRect();
  const tRect = isSupportOnly ? aRect : targetHpEl.getBoundingClientRect();

  const allUnits = isPlayer ? playerUnits : enemyUnits;
  const actorUnit = allUnits.find((u) => u.uid === log.actorUid);

  // Card lunge animation
  triggerClass(actorEl.querySelector(".unit-card"), isPlayer ? "lunge-up" : "lunge-down", 260);
  if (isSupportOnly) {
    SFX.shield();
  } else {
    SFX.fire();
  }

  const cleanText = log.text.replace(/^.*?：/, "").trim();

  if (isSupportOnly) {
    const num = document.createElement("div");
    const isHeal = log.text.includes("回血+") || log.text.includes("再生+");
    num.className = `float-num ${isHeal ? "heal" : "shield"}`;
    num.textContent = cleanText;
    num.style.left = `${aRect.left + aRect.width / 2}px`;
    num.style.top = `${aRect.top}px`;
    layer.appendChild(num);
    setTimeout(() => num.remove(), 680);
    return;
  }

  const proj = document.createElement("div");
  proj.className = "proj-fly";
  proj.innerHTML = getProjectileSvg(actorUnit?.itemId);
  proj.style.left = `${aRect.left + aRect.width / 2}px`;
  proj.style.top = `${aRect.top + aRect.height / 2}px`;
  layer.appendChild(proj);

  const destX = tRect.left + tRect.width / 2 + (Math.random() * 50 - 25);
  const destY = tRect.top + tRect.height / 2;

  requestAnimationFrame(() => {
    proj.style.left = `${destX}px`;
    proj.style.top = `${destY}px`;
    proj.style.transform = `translate(-50%, -50%) scale(1.2) rotate(${isPlayer ? 220 : -220}deg)`;
  });

  setTimeout(() => {
    proj.remove();
    SFX.hit();

    // Impact ring + hit flash on a target card
    const ring = document.createElement("div");
    ring.className = "impact-ring";
    ring.style.left = `${destX}px`;
    ring.style.top = `${destY}px`;
    layer.appendChild(ring);
    setTimeout(() => ring.remove(), 330);

    if (targetUnits.length > 0) {
      const victim = targetUnits[Math.floor(Math.random() * targetUnits.length)];
      const vEl = document.querySelector(`[data-battle-uid="${victim.uid}"] .unit-card`);
      triggerClass(vEl, "hit-flash", 240);
    }

    // Subtle screen shake on big hits (>= 10 dmg)
    const dmgMatch = cleanText.match(/内耗-(\d+)/);
    if (dmgMatch && Number(dmgMatch[1]) >= 10) {
      triggerClass(app, "stage-shake", 220);
    }

    const num = document.createElement("div");
    num.className = "float-num";
    num.textContent = cleanText;
    num.style.left = `${destX}px`;
    num.style.top = `${tRect.top}px`;
    layer.appendChild(num);
    setTimeout(() => num.remove(), 680);
  }, 230);
}

function getSelectedItemInfo() {
  if (!selected) return null;
  if (selected.source === "bench") {
    const b = state.bench.find((x) => x.uid === selected.uid);
    return b ? { ...b, item: ITEMS[b.itemId] } : null;
  }
  const p = state.placed.find((x) => x.uid === selected.uid);
  return p ? { ...p, item: ITEMS[p.itemId] } : null;
}

function rotateSelection() {
  if (!selected) return;
  const info = getSelectedItemInfo();
  if (!info || info.item.kind !== "colleague") return;
  const nextRot = ((selected.rot || 0) + 1) % 4;
  if (selected.source === "placed") {
    const res = movePlaced(state, info.uid, info.x, info.y, nextRot);
    if (!res.ok) {
      showToast("旋转后工位空间不足，请先移到空位！");
      return;
    }
    selected.rot = nextRot;
    SFX.snap();
    saveRun(state);
  } else {
    selected.rot = nextRot;
    SFX.tap();
  }
  render();
}

function startBattle() {
  if (state.placed.length === 0) {
    showToast("请至少安排 1 位同事上阵再开战！");
    return;
  }
  SFX.tap();
  const hero = getHeroById(state.heroId);
  const enemy = getEnemyForRound(state.round);
  const result = simulateBattle(
    { name: "我方部门", hp: state.hp, units: state.placed, passive: hero.passive, policies: state.policies || [] },
    { name: enemy.name, hp: enemy.hp, units: enemy.units },
    state.pendingEvent
  );

  phase = "battle";
  selected = null;
  expandMode = false;
  battlePlayback = {
    result,
    enemy,
    playerUnitsSnapshot: state.placed.map((u) => ({ ...u })),
    simElapsed: 0,
    lastTickNow: performance.now(),
    lastLogIdx: 0,
    done: false,
    fused: [],
    rafId: null,
  };

  renderBattleShell();
  battlePlayback.rafId = requestAnimationFrame(stepBattle60fps);
}

function buildStatusPillsHtml(side) {
  return `
    ${side.shield > 0 ? `<span class="st-tag">${ico("shield")} 护盾 ${side.shield}</span>` : ""}
    ${side.regen > 0 ? `<span class="st-tag" style="color:#4ade80;">${ico("heart")} 再生 ${side.regen}</span>` : ""}
    ${side.poison > 0 ? `<span class="st-tag" style="color:#f87171;">${ico("pan")} 黑锅 ${side.poison}</span>` : ""}
    ${side.pie > 0 ? `<span class="st-tag" style="color:#fde047;">${ico("pie")} 画饼 ${side.pie}</span>` : ""}
    ${side.slack > 0 ? `<span class="st-tag" style="color:#5eead4;">${ico("fish")} 摸鱼 ${side.slack}</span>` : ""}
    ${side.pua > 0 ? `<span class="st-tag" style="color:#c084fc;">${ico("pua")} PUA</span>` : ""}
  `;
}

function applyBattleFrameToDom(frame, simTime) {
  const clockEl = document.getElementById("battle-clock");
  if (clockEl) {
    clockEl.textContent = `交锋时间 ${simTime.toFixed(1)}s ${simTime >= 24 ? "【996 死线时刻】" : ""}`;
  }

  const updateSide = (prefix, side) => {
    const hpFill = document.getElementById(`${prefix}-hp-fill`);
    const hpText = document.getElementById(`${prefix}-hp-text`);
    const enFill = document.getElementById(`${prefix}-en-fill`);
    const stEl = document.getElementById(`${prefix}-status`);
    if (hpFill) hpFill.style.width = `${Math.max(0, (side.hp / side.maxHp) * 100)}%`;
    if (hpText) {
      hpText.textContent = `心态值(HP) ${side.hp}/${side.maxHp}${side.shield > 0 ? ` (+盾${side.shield})` : ""}`;
    }
    if (enFill) enFill.style.width = `${Math.max(0, (side.energy / side.maxEnergy) * 100)}%`;
    if (stEl) stEl.innerHTML = buildStatusPillsHtml(side);

    for (const act of side.actors) {
      const scan = document.querySelector(`[data-battle-uid="${act.uid}"] .cd-scanline`);
      if (scan) scan.style.height = `${Math.min(100, act.pct * 100).toFixed(1)}%`;
    }
  };

  updateSide("enemy", frame.enemy);
  updateSide("player", frame.player);
}

function stepBattle60fps(now) {
  if (!battlePlayback || battlePlayback.done) return;
  const dtReal = Math.min(0.1, (now - battlePlayback.lastTickNow) / 1000);
  battlePlayback.lastTickNow = now;
  battlePlayback.simElapsed += dtReal * battleSpeed;
  const elapsedSec = battlePlayback.simElapsed;
  const frames = battlePlayback.result.frames;
  const rawIdx = elapsedSec * 10; // simulation dt = 0.1s
  const idx0 = Math.min(Math.floor(rawIdx), frames.length - 1);
  const idx1 = Math.min(idx0 + 1, frames.length - 1);
  const frac = Math.min(1, Math.max(0, rawIdx - idx0));

  const f0 = frames[idx0];
  const f1 = frames[idx1];

  // Smoothly interpolate actor CD progress between frames for butter-smooth 60fps scanlines
  const interpActors = (a0, a1) =>
    a0.map((a, i) => {
      const next = a1[i];
      if (!next) return a;
      const pct = next.pct < a.pct ? next.pct : a.pct + (next.pct - a.pct) * frac;
      return { uid: a.uid, pct };
    });

  const smoothFrame = {
    player: { ...f0.player, actors: interpActors(f0.player.actors, f1.player.actors) },
    enemy: { ...f0.enemy, actors: interpActors(f0.enemy.actors, f1.enemy.actors) },
  };

  applyBattleFrameToDom(smoothFrame, Math.min(battlePlayback.result.duration, elapsedSec));

  // Trigger logs & projectile FX as simulation time passes them
  const logs = battlePlayback.result.logs;
  while (battlePlayback.lastLogIdx < logs.length && logs[battlePlayback.lastLogIdx].t <= elapsedSec) {
    const log = logs[battlePlayback.lastLogIdx++];
    const ticker = document.getElementById("battle-ticker");
    if (ticker) ticker.textContent = log.text;
    if (log.type === "action") {
      spawnProjectileAndFloat(log, battlePlayback.enemy.units, battlePlayback.playerUnitsSnapshot);
    }
  }

  if (idx0 >= frames.length - 1) {
    finishBattlePlayback();
  } else {
    battlePlayback.rafId = requestAnimationFrame(stepBattle60fps);
  }
}

function finishBattlePlayback() {
  if (!battlePlayback || battlePlayback.done) return;
  if (battlePlayback.rafId) cancelAnimationFrame(battlePlayback.rafId);
  battlePlayback.done = true;

  const lastFrame = battlePlayback.result.frames[battlePlayback.result.frames.length - 1];
  applyBattleFrameToDom(lastFrame, battlePlayback.result.duration);

  const { fused } = advanceAfterBattle(state, battlePlayback.result.win);
  battlePlayback.fused = fused;
  saveRun(state);

  if (fused.length > 0) SFX.fuse();
  else if (battlePlayback.result.win) SFX.win();
  else SFX.lose();

  const skipBtn = document.getElementById("btn-skip");
  if (skipBtn) skipBtn.remove();
  const spdBtn = document.getElementById("btn-speed");
  if (spdBtn) spdBtn.remove();

  const mvpTop = (battlePlayback.result.mvpStats || []).slice(0, 3);
  const mvpHtml = mvpTop.length
    ? `<div class="mvp-box">
        <div style="font-weight:900;color:#fde047;margin-bottom:3px;">${ico("trophy")} 本场部门绩效 MVP：</div>
        ${mvpTop
          .map(
            (m, i) => `<div class="mvp-row">
              <span>${i === 0 ? "★ " : ""}${m.name}</span>
              <span>内耗 <strong style="color:#f87171">${m.dmgDealt}</strong> · 护盾 <strong style="color:#38bdf8">${m.shieldGiven}</strong></span>
            </div>`
          )
          .join("")}
      </div>`
    : "";

  const slot = document.getElementById("stamp-slot");
  if (slot) {
    slot.innerHTML = `
      <div class="stamp-overlay">
        <div class="stamp ${battlePlayback.result.win ? "win" : "lose"}">${
          battlePlayback.result.win ? "KPI 达标 · 晋升！" : "心态崩溃 · 优化！"
        }</div>
        ${mvpHtml}
        ${
          fused.length
            ? `<div style="color:#4ade80;font-size:12px;font-weight:800;margin-bottom:6px;">职场晋升融合：${fused.join("、")}</div>`
            : ""
        }
        ${
          state.gameOver
            ? (() => {
                const ending = resolveEnding(state);
                return `<div style="color:#fde047;font-size:14px;font-weight:900;margin-top:4px;">结局：${ending.title}</div>
                  <div style="color:#cbd5e1;font-size:11.5px;margin:4px 0 8px;line-height:1.4;">${ending.desc}</div>
                  <button class="btn btn-gold" id="btn-restart-end" style="width:100%;padding:8px;font-size:14px;">${ico("refresh")} 再开一局</button>`;
              })()
            : `<button class="btn btn-green" id="btn-next-round" style="width:100%;padding:8px;font-size:14px;margin-top:4px;">${ico("next")} 进入第 ${state.round} 季（领预算招人）</button>`
        }
      </div>
    `;
    bindBattleEndButtons();
  }
}

function renderHudTop() {
  return `
    <header class="hud-top">
      <div class="hud-group">
        <div class="coin-badge">${ico("coin")} ${state.budget}</div>
        <div class="round-badge">第 ${state.round}/${state.maxRounds} 季 · ${ico("trophy")} ${state.wins}胜</div>
      </div>
      <div class="hud-group">
        <button class="btn" id="btn-mute" title="开关音效">${SFX.muted ? ico("soundOff") : ico("soundOn")}</button>
        <button class="btn" id="btn-codex">${ico("book")} 图鉴</button>
        <button class="btn" id="btn-reset">${ico("refresh")} 重开</button>
      </div>
    </header>
  `;
}

function renderBoardCells(unlocked, starKeys = new Set(), isExpand = false, rows = GRID_ROWS) {
  let html = "";
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const key = `${x},${y}`;
      const isUnl = unlocked.has(key);
      const canExp = isExpand && isAdjacentToUnlocked(unlocked, x, y);
      const isStar = starKeys.has(key);
      const cls = [
        "grid-cell",
        isUnl ? "unlocked" : "locked",
        canExp ? "expandable" : "",
        isStar ? "star-hl" : "",
      ]
        .filter(Boolean)
        .join(" ");
      html += `<div class="${cls}" data-x="${x}" data-y="${y}"></div>`;
    }
  }
  return html;
}

function renderPlacedCards(units, options = {}) {
  const { isBattle = false, selInfo = null, isSocketing = false } = options;
  const gap = isBattle ? 3 : 4;
  const pad = isBattle ? 3 : 5;
  return units
    .map((u) => {
      const item = ITEMS[u.itemId];
      const { w, h } = getRotatedDims(item, u.rot);
      const isSel = !isBattle && selInfo && selected?.source === "placed" && selected.uid === u.uid;
      const canSock = !isBattle && isSocketing && (u.sockets?.length || 0) < (item.slots || 0);

      const slotsDots = Array.from({ length: item.slots || 0 }, (_, idx) => {
        const sid = u.sockets?.[idx];
        return `<span class="socket-dot ${sid ? "filled" : ""}" title="${sid ? ITEMS[sid].name : "空外设槽"}"></span>`;
      }).join("");

      const hasStars = (item.stars?.length || 0) > 0;
      const litCount = hasStars ? getStarNeighbors(units, u).length : 0;
      const tier = Math.max(1, Math.min(5, u.tier || 1));

      return `
        <div class="placed-unit"
          ${isBattle ? `data-battle-uid="${u.uid}"` : `data-placed-uid="${u.uid}"`}
          style="left:calc(${u.x} * (var(--cell-size) + ${gap}px) + ${pad}px); top:calc(${u.y} * (var(--cell-size) + ${gap}px) + ${pad}px); width:calc(${w} * var(--cell-size) + ${(w - 1) * gap}px); height:calc(${h} * var(--cell-size) + ${(h - 1) * gap}px);">
          <div class="unit-card tier-${tier} ${isSel ? "selected" : ""} ${canSock ? "socket-target" : ""}">
            ${getItemArtHtml(item.id)}
            ${tier >= 2 ? `<div class="holo-sheen"></div>` : ""}
            ${tier >= 2 ? `<div class="unit-lv-badge lv-${tier}">${tier === 5 ? "MAX" : `Lv.${tier}`}</div>` : ""}
            <div class="unit-cd-gem">${item.cd}s</div>
            <div class="unit-sockets">${slotsDots}</div>
            ${
              hasStars
                ? `<div class="unit-star-badge ${litCount > 0 ? "lit" : ""}" title="已激活 ${litCount} 个相邻星标">${litCount > 0 ? "★" : "☆"}${litCount}</div>`
                : ""
            }
            ${isBattle ? `<div class="cd-scanline"></div>` : ""}
          </div>
        </div>
      `;
    })
    .join("");
}

function renderPrep() {
  const unlocked = getUnlockedSet(state);
  const selInfo = getSelectedItemInfo();
  const isSocketing = selInfo && selInfo.item.kind === "peripheral";
  const pendingFusions = findPendingFusions(state.placed);

  const starKeys = new Set();
  if (selInfo && selected?.source === "placed") {
    for (const sc of getStarCells(selInfo.itemId, selInfo.x, selInfo.y, selInfo.rot)) {
      starKeys.add(`${sc.x},${sc.y}`);
    }
  }

  const shopHtml = state.shop
    .map((off) => {
      const item = ITEMS[off.itemId];
      const meta = RARITY_META[item.rarity];
      const canMerge =
        item.kind === "colleague" &&
        (state.placed.some((u) => u.itemId === item.id && (u.tier || 1) < 5) ||
          state.bench.some((b) => b.itemId === item.id && (b.tier || 1) < 5));
      return `
        <div class="recruit-card ${off.sold ? "sold" : ""}">
          <div class="rc-title" style="background:${meta.color}">${item.name}</div>
          <div class="rc-art-box">
            ${getItemArtHtml(item.id)}
            ${canMerge && !off.sold ? `<div class="rc-merge-tag">▲ 升阶</div>` : ""}
            <button class="rc-zoom-btn" data-zoom-id="${item.id}" title="放大查看">${ico("zoom")}</button>
          </div>
          <div class="rc-size-tag">${item.dept || "通用"} · ${item.sizeLabel}</div>
          <div class="rc-body">
            <div class="rc-cd-col">${item.cd ? `${item.cd}<small>秒</small>` : "外设"}</div>
            <div class="rc-desc">${highlightDesc(item.desc)}</div>
          </div>
          <div class="rc-actions">
            <button class="btn" data-lock-id="${off.offerId}" ${off.sold ? "disabled" : ""}>${off.locked ? ico("lock") : ico("unlock")}</button>
            <button class="btn btn-gold" data-buy-id="${off.offerId}" ${off.sold ? "disabled" : ""}>${off.sold ? "已招" : `${ico("coin")}${item.cost}`}</button>
          </div>
        </div>
      `;
    })
    .join("");

  const benchHtml =
    state.bench.length === 0
      ? `<span style="color:#94a3b8;font-size:11px;margin:auto 6px;">候补席 — 录用后可直接拖拽进工位，工位同事也可拖回这里</span>`
      : state.bench
          .map((b) => {
            const item = ITEMS[b.itemId];
            const isSel = selected?.source === "bench" && selected.uid === b.uid;
            return `
              <div class="bench-chip ${isSel ? "selected" : ""}" data-bench-uid="${b.uid}">
                <span style="width:24px;height:24px;display:inline-flex;border-radius:4px;overflow:hidden;">${getItemArtHtml(item.id)}</span>
                <span>${item.name}</span>
              </div>
            `;
          })
          .join("");

  const activeStory = state.activeStoryEventId
    ? STORY_EVENTS.find((e) => e.id === state.activeStoryEventId)
    : null;

  const storyEventHtml = activeStory
    ? `
      <div class="scene-banner">
        <span>第 ${state.round} 季 · 集团重大危机事件</span>
        <span style="color:#fbbf24;">${activeStory.tag}</span>
      </div>
      <div class="story-card">
        <div class="story-head">
          <div class="story-thumb">${getItemArtHtml(activeStory.art)}</div>
          <div>
            <div style="font-weight:900;font-size:13.5px;color:#fde68a;">${activeStory.title}</div>
            <div style="font-size:11px;line-height:1.4;color:#cbd5e1;margin-top:2px;">${activeStory.story}</div>
          </div>
        </div>
        ${activeStory.choices
          .map(
            (c, idx) => `
          <button class="story-choice" data-story-choice="${idx}">
            <div style="font-weight:800;font-size:12px;color:#f8fafc;">${idx + 1}. ${c.label}</div>
            <div style="font-size:10.5px;color:#7dd3fc;margin-top:2px;">${c.hint}</div>
          </button>
        `
          )
          .join("")}
      </div>
    `
    : null;

  const routeChoicesHtml =
    !storyEventHtml && state.routeChoices && state.routeChoices.length > 0
      ? `
        <div class="scene-banner">
          <span>第 ${state.round} 季 · 职场奇遇二选一</span>
          <span style="color:#fde047;">选择后进入人才市场</span>
        </div>
        <div class="route-row">
          ${state.routeChoices
            .map((nid) => {
              const node = ROUTE_NODES.find((n) => n.id === nid);
              if (!node) return "";
              return `
                <div class="route-card" data-route-id="${node.id}">
                  <div class="route-title">${node.title}</div>
                  <div class="route-art">
                    ${getItemArtHtml(node.art)}
                    <div class="route-badge">${node.badge}</div>
                  </div>
                  <div class="route-desc">${node.desc}</div>
                  <button class="btn btn-gold" style="width:100%;margin-top:auto;">选择此路线</button>
                </div>
              `;
            })
            .join("")}
        </div>
      `
      : null;

  return `
    ${renderHudTop()}
    <section class="upper-stage">
      ${
        storyEventHtml
          ? storyEventHtml
          : routeChoicesHtml
          ? routeChoicesHtml
          : `
      <div class="scene-banner">
        <span>${getHeroById(state.heroId).shortName} · 简历墙</span>
        <span style="color:#fde047;">仅刷新本事业群+通用卡</span>
      </div>
      ${
        state.pendingEvent
          ? `<div class="event-strip">突发事件【${state.pendingEvent.name}】：${state.pendingEvent.desc}</div>`
          : ""
      }
      ${
        pendingFusions.length > 0
          ? `<div class="event-strip" style="background:#dcfce7;color:#14532d;">晋升就绪：${pendingFusions.map((f) => f.recipe.label).join("、")}（战后融合）</div>`
          : ""
      }
      <div class="shop-cards-row">${shopHtml}</div>
      <div class="shop-controls">
        <button class="btn" id="btn-reroll">${ico("refresh")} 刷新 (${ico("coin")}1)</button>
        <button class="btn btn-red" id="btn-fight" style="font-size:13.5px;padding:6px 16px;">${ico("sword")} 开始部门交锋</button>
      </div>
      `
      }
    </section>

    <section class="lower-stage">
      <div class="board-toolbar">
        <button class="btn ${expandMode ? "btn-gold" : ""}" id="btn-expand">${ico("expand")} 扩建 (${ico("coin")}${state.expandCost})</button>
        <div style="display:flex;gap:6px;">
          ${
            selInfo && selInfo.item.kind === "colleague"
              ? `<button class="btn" id="btn-rotate">${ico("rotate")} 旋转 (R)</button>`
              : ""
          }
          ${
            selInfo
              ? `<button class="btn btn-red" id="btn-sell">${ico("sell")} 跳槽 (+${ico("coin")}${Math.max(1, Math.floor(selInfo.item.cost * 0.7))})</button>`
              : ""
          }
        </div>
      </div>
      ${(() => {
        const syns = computeActiveSynergies(state.placed);
        const pols = (state.policies || []).map((id) => POLICIES[id]).filter(Boolean);
        if (!syns.length && !pols.length) return "";
        return `<div class="synergy-bar">
          ${syns.map((s) => `<span class="syn-pill" title="${s.desc}">★ ${s.label}</span>`).join("")}
          ${pols.map((p) => `<span class="pol-pill" title="${p.desc}">制度·${p.name}</span>`).join("")}
        </div>`;
      })()}

      <div class="cubicle-board" id="cubicle-grid">
        ${renderBoardCells(unlocked, starKeys, expandMode, GRID_ROWS)}
        ${renderPlacedCards(state.placed, { isBattle: false, selInfo, isSocketing })}
      </div>

      <div class="bench-bar" id="bench-bar">${benchHtml}</div>

      <div class="hp-bar-wrap">
        <div class="hp-bar" id="player-hp-bar">
          <div class="hp-fill" style="width:100%"></div>
          <div class="hp-text">${ico("heart")} 心态值 (HP) ${state.hp}</div>
        </div>
      </div>
    </section>

    <footer class="boss-dock">
      <div class="boss-portrait">${getItemArtHtml(getHeroById(state.heroId).art)}</div>
      <div style="flex:1;">
        <div style="font-weight:900;font-size:13px;color:#f8f0dc;">${getHeroById(state.heroId).name}</div>
        <div style="font-size:11px;color:#cbd5e1;display:flex;align-items:center;gap:2px;">容错：${Array.from({ length: Math.max(0, state.lives) }, () => ico("heart")).join("")}</div>
      </div>
      <div style="font-size:11px;color:#fde047;text-align:right;max-width:170px;">
        ${selInfo ? `已选：${selInfo.item.name}` : `点击卡面查看★星标 / 长按放大`}
      </div>
    </footer>
    ${renderCodexModal()}
    ${renderZoomModal()}
  `;
}

function renderHeroSelect() {
  const career = loadCareerStats();
  return `
    <header class="hud-top">
      <div class="hud-group">
        <div class="round-badge" style="color:#fde047;">工位修罗场 Cubicle Battles</div>
      </div>
      <div class="hud-group">
        <button class="btn" id="btn-mute" title="开关音效">${SFX.muted ? ico("soundOff") : ico("soundOn")}</button>
        <button class="btn" id="btn-codex">${ico("book")} 图鉴</button>
      </div>
    </header>
    <main class="hero-stage">
      <div class="scene-banner">
        <span>集团继承人之战 · 选择你的事业群 (5选1)</span>
        <span style="color:#fde047;">${ico("trophy")} 通关 ${career.clears} · 总胜 ${career.totalWins}</span>
      </div>
      ${HEROES.map(
        (h) => `
        <div class="hero-card" data-hero-id="${h.id}">
          <div class="hero-ava">${getItemArtHtml(h.art)}</div>
          <div style="flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
              <strong style="font-size:14px;">${h.name}</strong>
              <span style="background:#3b2e26;color:#fde047;border-radius:4px;padding:1px 6px;font-size:10px;font-weight:900;">${h.tag}</span>
            </div>
            <div style="font-size:11px;line-height:1.35;color:#cbd5e1;margin-bottom:4px;">${h.desc}</div>
            <div style="font-size:10.5px;font-weight:800;color:#7dd3fc;display:flex;gap:8px;">
              <span>${ico("heart")} ${h.hp}</span>
              <span>${ico("coin")} ${h.budget}</span>
              <span>容错 ${h.lives}</span>
            </div>
          </div>
        </div>
      `
      ).join("")}
    </main>
    ${renderCodexModal()}
    ${renderZoomModal()}
  `;
}

function renderCodexModal() {
  if (!showCodex) return "";
  const allItems = Object.values(ITEMS);
  return `
    <div class="zoom-backdrop" id="codex-backdrop">
      <div class="zoom-card" style="max-width:360px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-size:15px;">${ico("book")} 职场图鉴 & 晋升公式</strong>
          <button class="btn" id="btn-close-codex">关闭</button>
        </div>
        <div class="zoom-glossary" style="margin-top:0;max-height:90px;">
          <strong>晋升融合公式（相邻 1 轮自动进化）：</strong>
          ${RECIPES.map((r) => `<div>• ${r.label}</div>`).join("")}
        </div>
        <div class="codex-grid">
          ${allItems
            .map(
              (it) => `
            <div class="codex-item" data-codex-id="${it.id}">
              <div class="codex-thumb">${getItemArtHtml(it.id)}</div>
              <div style="font-size:9.5px;font-weight:900;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${it.name}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    </div>
  `;
}

const KEYWORD_GLOSSARY = [
  { match: /精力|发量/, title: "发量精力", desc: "部门共用精力，战斗中每秒自然恢复；高耗能同事触发技能需消耗精力，不足时会卡壳。" },
  { match: /护盾/, title: "业绩护盾", desc: "优先抵消敌方造成的精神内耗伤害，保护部门心态值 (HP)。" },
  { match: /内耗/, title: "精神内耗", desc: "直接伤害，先扣护盾再扣心态值 (HP)（归零即全员离职判负）。" },
  { match: /黑锅/, title: "黑锅", desc: "持续伤害状态，每层每秒扣减 1 点心态值 (HP)，可无限叠加。" },
  { match: /PUA/, title: "PUA", desc: "降速状态，使对方部门全员技能冷却（CD）恢复速度降低 25%。" },
  { match: /摸鱼/, title: "摸鱼", desc: "闪避状态，消耗 1 层即可完全躲避下一次伤害或黑锅扣血。" },
  { match: /画饼/, title: "画饼", desc: "加速状态，每层提升全员 20% 攻速；存在 PPT 护盾时效果翻倍。" },
  { match: /吸血/, title: "吸血", desc: "造成精神内耗伤害时，按比例回复我方部门心态值 (HP)。" },
  { match: /再生/, title: "再生", desc: "持续回血状态，每层每秒自动回复 1 点心态值 (HP)，专门克制黑锅。" },
  { match: /回复.*心态/, title: "直接回血", desc: "立即回复我方部门心态值 (HP)（不超过当前上限）。" },
  { match: /⭐/, title: "星标工位", desc: "代表人际/汇报辐射格，在工位上选中同事可高亮查看对应格子。" },
  { match: /镶嵌|外设/, title: "外设插槽", desc: "选中或拖放候补席外设到已上阵同事身上即可装配强化；注意：一旦镶嵌无法抠除或拆下！" },
];

function renderZoomModal() {
  if (!zoomItemId) return "";
  const item = ITEMS[zoomItemId];
  if (!item) return "";
  const meta = RARITY_META[item.rarity];
  const tier = item.kind === "colleague" ? Math.max(1, Math.min(5, zoomTier || 1)) : 1;
  const scaledDesc = getScaledDesc(item, tier);
  const textToScan = `${scaledDesc} ${item.energyCost ? "精力" : ""} ${item.stars?.length ? "⭐" : ""}`;
  const matchedTerms = KEYWORD_GLOSSARY.filter((k) => k.match.test(textToScan));
  return `
    <div class="zoom-backdrop" id="zoom-backdrop">
      <div class="zoom-card tier-${tier}" style="position:relative;overflow:hidden;">
        ${tier >= 2 ? `<div class="holo-sheen"></div>` : ""}
        <div style="display:flex;justify-content:space-between;align-items:center;position:relative;z-index:4;">
          <strong style="font-size:16px;">${item.name} ${item.kind === "colleague" ? `<small style="color:#fde047;">${TIER_LABELS[tier]}</small>` : ""}</strong>
          <span style="background:${meta.bg};color:${meta.color};border:1px solid #000;border-radius:4px;padding:1px 6px;font-size:10.5px;font-weight:900;">${item.dept} · ${item.sizeLabel}</span>
        </div>
        ${
          item.kind === "colleague"
            ? `<div class="tier-tabs" style="position:relative;z-index:4;">
                ${[1, 2, 3, 4, 5]
                  .map(
                    (lv) =>
                      `<button class="tier-tab ${lv === tier ? "active" : ""}" data-zoom-tier="${lv}">${lv === 5 ? "MAX彩" : `Lv.${lv}`}</button>`
                  )
                  .join("")}
              </div>`
            : ""
        }
        <div class="zoom-art" style="position:relative;z-index:4;">${getItemArtHtml(item.id)}</div>
        <div style="font-size:12px;font-weight:800;margin-bottom:4px;display:flex;align-items:center;gap:8px;position:relative;z-index:4;">
          <span>${ico("coin")} 预算 ${item.cost}</span>
          ${item.cd ? `<span>CD ${item.cd}秒</span>` : ""}
          ${item.energyCost ? `<span>${ico("bolt")} 耗精力 ${item.energyCost}</span>` : ""}
        </div>
        <div style="font-size:12px;line-height:1.45;position:relative;z-index:4;">${highlightDesc(scaledDesc)}</div>
        ${
          zoomSockets.length
            ? `<div style="margin-top:6px;font-size:11px;font-weight:800;color:#7dd3fc;position:relative;z-index:4;">已镶嵌外设：${zoomSockets.map((s) => ITEMS[s].name).join("、")}（不可抠除）</div>`
            : ""
        }
        ${
          matchedTerms.length
            ? `<div class="zoom-glossary" style="position:relative;z-index:4;">
                <strong style="color:#f8fafc;">词条解释：</strong>
                ${matchedTerms.map((t) => `<div><strong>${t.title}</strong>：${t.desc}</div>`).join("")}
              </div>`
            : ""
        }
        <button class="btn btn-gold" id="btn-close-zoom" style="width:100%;margin-top:10px;position:relative;z-index:4;">关闭</button>
      </div>
    </div>
  `;
}

function renderBattleShell() {
  const { enemy, playerUnitsSnapshot } = battlePlayback;
  const enemyUnlocked = new Set();
  for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) enemyUnlocked.add(`${x},${y}`);
  const playerUnlocked = getUnlockedSet(state);

  app.innerHTML = `
    ${renderHudTop()}
    <section class="upper-stage" style="background:linear-gradient(180deg,#2a1b24 0%,#1f141b 100%);">
      <div class="battle-enemy-head">
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="boss-portrait" style="width:40px;height:40px;">${getItemArtHtml("pie_director")}</div>
          <div>
            <div style="font-weight:900;font-size:13px;color:#fecaca;">${enemy.name}</div>
            <div id="battle-clock" style="font-size:11px;color:#fda4af;">交锋时间 0.0s</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-gold" id="btn-speed">${battleSpeed > 2 ? "2x 极速" : "1x 正常"}</button>
          <button class="btn" id="btn-skip">跳过</button>
        </div>
      </div>

      <div class="battle-board" style="width:fit-content;">
        ${renderBoardCells(enemyUnlocked, new Set(), false, 4)}
        ${renderPlacedCards(enemy.units, { isBattle: true })}
      </div>

      <div class="hp-bar-wrap">
        <div class="hp-bar" id="enemy-hp-bar">
          <div class="hp-fill" id="enemy-hp-fill" style="width:100%"></div>
          <div class="hp-text" id="enemy-hp-text">${enemy.hp} / ${enemy.hp}</div>
        </div>
        <div class="energy-mini"><div class="energy-fill" id="enemy-en-fill" style="width:50%"></div></div>
        <div class="status-pills" id="enemy-status"></div>
      </div>
    </section>

    <section class="lower-stage">
      <div id="stamp-slot" style="width:100%;display:flex;justify-content:center;"></div>

      <div class="battle-board" style="width:fit-content;">
        ${renderBoardCells(playerUnlocked, new Set(), false, GRID_ROWS)}
        ${renderPlacedCards(playerUnitsSnapshot, { isBattle: true })}
      </div>

      <div class="hp-bar-wrap">
        <div class="hp-bar" id="player-hp-bar">
          <div class="hp-fill" id="player-hp-fill" style="width:100%"></div>
          <div class="hp-text" id="player-hp-text">${state.hp} / ${state.hp}</div>
        </div>
        <div class="energy-mini"><div class="energy-fill" id="player-en-fill" style="width:50%"></div></div>
        <div class="status-pills" id="player-status"></div>
      </div>

      <div class="battle-ticker" id="battle-ticker">双方部门正在工位就位...</div>
    </section>
  `;

  bindHudButtons();
  document.getElementById("btn-speed")?.addEventListener("click", () => {
    SFX.tap();
    battleSpeed = battleSpeed > 2 ? 1.6 : 3.2;
    const btn = document.getElementById("btn-speed");
    if (btn) btn.textContent = battleSpeed > 2 ? "2x 极速" : "1x 正常";
  });
  document.getElementById("btn-skip")?.addEventListener("click", () => {
    SFX.tap();
    finishBattlePlayback();
  });
}

function bindBattleEndButtons() {
  document.getElementById("btn-next-round")?.addEventListener("click", () => {
    SFX.tap();
    phase = "prep";
    battlePlayback = null;
    render();
  });
  document.getElementById("btn-restart-end")?.addEventListener("click", () => {
    SFX.tap();
    clearRun();
    state = createNewRun(Math.random, null);
    phase = "prep";
    battlePlayback = null;
    render();
  });
}

function bindHudButtons() {
  document.getElementById("btn-mute")?.addEventListener("click", () => {
    SFX.toggleMute();
    const btn = document.getElementById("btn-mute");
    if (btn) btn.innerHTML = SFX.muted ? ico("soundOff") : ico("soundOn");
  });

  document.getElementById("btn-codex")?.addEventListener("click", () => {
    SFX.tap();
    showCodex = !showCodex;
    if (phase === "prep") render();
  });

  document.getElementById("btn-reset")?.addEventListener("click", () => {
    SFX.tap();
    if (battlePlayback?.rafId) cancelAnimationFrame(battlePlayback.rafId);
    clearRun();
    state = createNewRun(Math.random, null);
    phase = "prep";
    battlePlayback = null;
    selected = null;
    expandMode = false;
    showCodex = false;
    saveRun(state);
    render();
  });
}

function bindModals() {
  document.getElementById("btn-close-codex")?.addEventListener("click", () => {
    SFX.tap();
    showCodex = false;
    render();
  });
  document.getElementById("codex-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "codex-backdrop") {
      showCodex = false;
      render();
    }
  });
  document.querySelectorAll("[data-codex-id]").forEach((el) => {
    el.addEventListener("click", () => {
      SFX.tap();
      zoomItemId = el.dataset.codexId;
      zoomTier = 1;
      zoomSockets = [];
      render();
    });
  });

  document.querySelectorAll("[data-zoom-tier]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      SFX.tap();
      zoomTier = Number(btn.dataset.zoomTier);
      render();
    });
  });

  document.getElementById("btn-close-zoom")?.addEventListener("click", () => {
    SFX.tap();
    zoomItemId = null;
    zoomSockets = [];
    render();
  });
  document.getElementById("zoom-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "zoom-backdrop") {
      zoomItemId = null;
      zoomSockets = [];
      render();
    }
  });
}

function render() {
  if (phase === "battle" && battlePlayback) return;

  if (state.needsHeroPick) {
    app.innerHTML = renderHeroSelect();
    bindHudButtons();
    bindModals();
    document.querySelectorAll("[data-hero-id]").forEach((card) => {
      card.addEventListener("click", () => {
        SFX.coin();
        selectHero(state, card.dataset.heroId);
        saveRun(state);
        render();
      });
    });
    return;
  }

  app.innerHTML = renderPrep();
  bindHudButtons();
  bindModals();

  document.querySelectorAll("[data-story-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = resolveStoryChoice(state, Number(btn.dataset.storyChoice));
      if (res.ok) {
        SFX.fuse();
        showToast(res.msg);
        saveRun(state);
        render();
      }
    });
  });

  document.querySelectorAll("[data-route-id]").forEach((card) => {
    card.addEventListener("click", () => {
      const res = chooseRouteNode(state, card.dataset.routeId);
      if (res.ok) {
        SFX.coin();
        showToast(res.msg);
        saveRun(state);
        render();
      }
    });
  });

  document.getElementById("btn-fight")?.addEventListener("click", startBattle);
  document.getElementById("btn-expand")?.addEventListener("click", () => {
    SFX.tap();
    expandMode = !expandMode;
    selected = null;
    render();
  });
  document.getElementById("btn-rotate")?.addEventListener("click", rotateSelection);
  document.getElementById("btn-sell")?.addEventListener("click", () => {
    if (!selected) return;
    const res = sellUnit(state, selected.uid);
    if (res.ok) {
      SFX.coin();
      showToast(`同事跳槽成功，收回 ${res.refund} 预算！`);
      selected = null;
      saveRun(state);
      render();
    }
  });
  document.getElementById("btn-reroll")?.addEventListener("click", () => {
    const res = rerollShop(state);
    if (!res.ok) showToast(res.reason);
    else {
      SFX.refresh();
      saveRun(state);
    }
    render();
  });

  document.querySelectorAll("[data-zoom-id]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      SFX.tap();
      zoomItemId = btn.dataset.zoomId;
      zoomTier = 1;
      zoomSockets = [];
      render();
    });
  });

  document.getElementById("btn-close-zoom")?.addEventListener("click", () => {
    SFX.tap();
    zoomItemId = null;
    zoomSockets = [];
    render();
  });
  document.getElementById("zoom-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "zoom-backdrop") {
      zoomItemId = null;
      zoomSockets = [];
      render();
    }
  });

  // 长按 320ms 放大查看
  let pressTimer = null;
  const attachLongPress = (el, getTarget) => {
    el.addEventListener("pointerdown", () => {
      pressTimer = setTimeout(() => {
        const t = getTarget();
        if (t) {
          SFX.tap();
          zoomItemId = t.itemId;
          zoomTier = t.tier || 1;
          zoomSockets = t.sockets || [];
          render();
        }
      }, 320);
    });
    const cancel = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };
    el.addEventListener("pointerup", cancel);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("pointercancel", cancel);
  };

  document.querySelectorAll(".recruit-card").forEach((card, idx) => {
    const off = state.shop[idx];
    if (off) attachLongPress(card, () => ({ itemId: off.itemId, sockets: [] }));
  });
  document.querySelectorAll("[data-placed-uid]").forEach((el) => {
    const u = state.placed.find((p) => p.uid === el.dataset.placedUid);
    if (u) attachLongPress(el, () => u);
  });

  document.querySelectorAll("[data-buy-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = buyOffer(state, btn.dataset.buyId);
      if (!res.ok) {
        showToast(res.reason);
        return;
      }
      if (res.upgraded) {
        SFX.fuse();
        showToast(`同名晋升！【${ITEMS[res.unit.itemId].name}】升至 ${TIER_LABELS[res.tier]}！`);
        selected = null;
      } else {
        SFX.coin();
        selected = { source: "bench", uid: res.unit.uid, rot: 0 };
      }
      expandMode = false;
      saveRun(state);
      render();
    });
  });

  document.querySelectorAll("[data-lock-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      SFX.tap();
      toggleLockOffer(state, btn.dataset.lockId);
      saveRun(state);
      render();
    });
  });

  let suppressNextClick = false;
  let activeDrag = null;

  const clearDropPreview = () => {
    document.querySelectorAll(".grid-cell.drop-ok, .grid-cell.drop-bad, .grid-cell.star-lit").forEach((c) => {
      c.classList.remove("drop-ok", "drop-bad", "star-lit");
    });
    if (!selected || selected.source !== "placed") {
      document.querySelectorAll(".grid-cell.star-hl").forEach((c) => c.classList.remove("star-hl"));
    }
    document.querySelectorAll(".unit-card.socket-target").forEach((c) => {
      c.classList.remove("socket-target");
    });
    document.getElementById("bench-bar")?.classList.remove("drop-bench");
  };

  const isOverBench = (clientX, clientY) => {
    const benchEl = document.getElementById("bench-bar");
    if (!benchEl) return false;
    const r = benchEl.getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  };

  const getGridTargetAt = (clientX, clientY, w = 1, h = 1) => {
    const board = document.getElementById("cubicle-grid");
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const cellW = rect.width / GRID_COLS;
    const cellH = rect.height / GRID_ROWS;
    const anchorX = clientX - ((w - 1) * cellW) / 2;
    const anchorY = clientY - ((h - 1) * cellH) / 2;
    const x = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((anchorX - rect.left) / cellW)));
    const y = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((anchorY - rect.top) / cellH)));
    return { x, y };
  };

  const getPlacedTargetAt = (clientX, clientY) => {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const pu = el.closest?.("[data-placed-uid]");
      if (pu) return pu.dataset.placedUid;
    }
    return null;
  };

  const startDragListener = (el, payload) => {
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const startX = e.clientX;
      const startY = e.clientY;
      let ghost = null;
      let dragging = false;

      const onMove = (ev) => {
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
        if (!dragging && dist > 8) {
          dragging = true;
          if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
          }
          const item = ITEMS[payload.itemId];
          const boardRect = document.getElementById("cubicle-grid")?.getBoundingClientRect();
          const cellW = boardRect ? boardRect.width / GRID_COLS : 56;
          const cellH = boardRect ? boardRect.height / GRID_ROWS : 56;
          const { w, h } = item.kind === "colleague" ? getRotatedDims(item, payload.rot || 0) : { w: 1, h: 1 };
          ghost = document.createElement("div");
          ghost.className = "drag-ghost";
          if (item.kind === "colleague") {
            ghost.style.width = `${Math.round(w * cellW)}px`;
            ghost.style.height = `${Math.round(h * cellH)}px`;
            ghost.innerHTML = `<div class="unit-card rar-${item.rarity} selected" style="width:100%;height:100%;">
              ${getItemArtHtml(item.id)}
            </div>`;
          } else {
            ghost.innerHTML = `<div class="bench-chip selected" style="padding:5px 8px;">
              <span style="width:26px;height:26px;display:inline-flex;">${getItemArtHtml(item.id)}</span>
              <span>${item.name}</span>
            </div>`;
          }
          document.body.appendChild(ghost);
          activeDrag = payload;
        }
        if (!dragging || !ghost) return;

        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;
        clearDropPreview();

        const item = ITEMS[payload.itemId];
        if (item.kind === "peripheral") {
          const targetUid = getPlacedTargetAt(ev.clientX, ev.clientY);
          if (targetUid) {
            const targetEl = document.querySelector(`[data-placed-uid="${targetUid}"] .unit-card`);
            targetEl?.classList.add("socket-target");
          }
        } else if (payload.source === "placed" && isOverBench(ev.clientX, ev.clientY)) {
          document.getElementById("bench-bar")?.classList.add("drop-bench");
        } else {
          const rot = payload.rot || 0;
          const { w, h } = getRotatedDims(item, rot);
          const cell = getGridTargetAt(ev.clientX, ev.clientY, w, h);
          if (cell) {
            const unlocked = getUnlockedSet(state);
            const ok = canPlace(
              state.placed,
              unlocked,
              payload.itemId,
              cell.x,
              cell.y,
              rot,
              payload.source === "placed" ? payload.uid : null
            );
            for (const c of getOccupiedCells(payload.itemId, cell.x, cell.y, rot)) {
              const cellEl = document.querySelector(`.grid-cell[data-x="${c.x}"][data-y="${c.y}"]`);
              cellEl?.classList.add(ok ? "drop-ok" : "drop-bad");
            }
            // Live star-adjacency preview while dragging!
            const occupiedByOthers = new Set();
            for (const u of state.placed) {
              if (payload.source === "placed" && u.uid === payload.uid) continue;
              for (const oc of getOccupiedCells(u.itemId, u.x, u.y, u.rot)) {
                occupiedByOthers.add(`${oc.x},${oc.y}`);
              }
            }
            for (const sc of getStarCells(payload.itemId, cell.x, cell.y, rot)) {
              const sEl = document.querySelector(`.grid-cell[data-x="${sc.x}"][data-y="${sc.y}"]`);
              sEl?.classList.add(occupiedByOthers.has(`${sc.x},${sc.y}`) ? "star-lit" : "star-hl");
            }
          }
        }
      };

      const onUp = (ev) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        if (ghost) ghost.remove();
        clearDropPreview();

        if (!dragging || !activeDrag) return;
        suppressNextClick = true;
        setTimeout(() => {
          suppressNextClick = false;
        }, 60);

        const item = ITEMS[activeDrag.itemId];
        if (item.kind === "peripheral") {
          const targetUid = getPlacedTargetAt(ev.clientX, ev.clientY);
          if (targetUid) {
            const res = socketPeripheral(state, activeDrag.uid, targetUid);
            if (!res.ok) showToast(res.reason);
            else {
              SFX.snap();
              showToast(`已为同事装配【${item.name}】（已锁定，不可抠除）！`);
              selected = null;
              saveRun(state);
            }
            render();
          }
        } else if (activeDrag.source === "placed" && isOverBench(ev.clientX, ev.clientY)) {
          const res = returnToBench(state, activeDrag.uid);
          if (res.ok) {
            SFX.tap();
            showToast(`已将【${item.name}】调回候补席`);
            selected = null;
            saveRun(state);
          }
          render();
        } else {
          const rot = activeDrag.rot || 0;
          const { w, h } = getRotatedDims(item, rot);
          const cell = getGridTargetAt(ev.clientX, ev.clientY, w, h);
          if (cell) {
            const res =
              activeDrag.source === "bench"
                ? placeFromBench(state, activeDrag.uid, cell.x, cell.y, rot)
                : movePlaced(state, activeDrag.uid, cell.x, cell.y, rot);
            if (!res.ok) showToast(res.reason);
            else {
              SFX.snap();
              selected = null;
              saveRun(state);
            }
            render();
          }
        }
        activeDrag = null;
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  };

  document.querySelectorAll("[data-bench-uid]").forEach((el) => {
    const b = state.bench.find((x) => x.uid === el.dataset.benchUid);
    if (b) startDragListener(el, { source: "bench", uid: b.uid, itemId: b.itemId, rot: 0 });
    el.addEventListener("click", () => {
      if (suppressNextClick) return;
      SFX.tap();
      const uid = el.dataset.benchUid;
      if (selected?.source === "bench" && selected.uid === uid) {
        selected = null;
      } else {
        selected = { source: "bench", uid, rot: 0 };
        expandMode = false;
      }
      render();
    });
  });

  document.querySelectorAll("[data-placed-uid]").forEach((el) => {
    const pu = state.placed.find((p) => p.uid === el.dataset.placedUid);
    if (pu) startDragListener(el, { source: "placed", uid: pu.uid, itemId: pu.itemId, rot: pu.rot || 0 });
    el.addEventListener("click", (e) => {
      if (suppressNextClick) return;
      e.stopPropagation();
      const uid = el.dataset.placedUid;
      const selInfo = getSelectedItemInfo();
      if (selInfo && selInfo.item.kind === "peripheral" && selected?.source === "bench") {
        const res = socketPeripheral(state, selInfo.uid, uid);
        if (!res.ok) showToast(res.reason);
        else {
          SFX.snap();
          showToast(`已为同事装配【${selInfo.item.name}】（已锁定，不可抠除）！`);
          selected = null;
          saveRun(state);
        }
        render();
        return;
      }

      SFX.tap();
      if (selected?.source === "placed" && selected.uid === uid) {
        selected = null;
      } else {
        const u = state.placed.find((p) => p.uid === uid);
        selected = { source: "placed", uid, rot: u?.rot || 0 };
        expandMode = false;
      }
      render();
    });
  });

  document.querySelectorAll(".grid-cell").forEach((cell) => {
    cell.addEventListener("click", () => {
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);

      if (expandMode) {
        const res = expandCell(state, x, y);
        if (!res.ok) showToast(res.reason);
        else {
          SFX.coin();
          showToast("工位扩建成功！");
          saveRun(state);
        }
        render();
        return;
      }

      if (!selected) return;
      if (selected.source === "bench") {
        const res = placeFromBench(state, selected.uid, x, y, selected.rot || 0);
        if (!res.ok) showToast(res.reason);
        else {
          SFX.snap();
          selected = null;
          saveRun(state);
        }
        render();
      } else if (selected.source === "placed") {
        const res = movePlaced(state, selected.uid, x, y, selected.rot || 0);
        if (!res.ok) showToast(res.reason);
        else {
          SFX.snap();
          selected = null;
          saveRun(state);
        }
        render();
      }
    });
  });
}

window.addEventListener("keydown", (e) => {
  if (phase === "prep" && (e.key === "r" || e.key === "R")) {
    rotateSelection();
  }
});

if (!import.meta.env.VITEST) {
  render();
}
