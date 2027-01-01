import "../assets/css/main.css";
import { ITEMS, RARITY_META, RECIPES } from "./data/items.js";
import { getEnemyForRound } from "./data/enemies.js";
import {
  GRID_COLS,
  GRID_ROWS,
  canPlace,
  findPendingFusions,
  getOccupiedCells,
  getRotatedDims,
  getStarCells,
  isAdjacentToUnlocked,
} from "./core/grid.js";
import { simulateBattle } from "./core/battle.js";
import {
  advanceAfterBattle,
  buyOffer,
  clearRun,
  createNewRun,
  expandCell,
  getUnlockedSet,
  loadRun,
  movePlaced,
  placeFromBench,
  rerollShop,
  returnToBench,
  saveRun,
  sellUnit,
  socketPeripheral,
  toggleLockOffer,
} from "./core/state.js";
import { PROJECTILES, getItemArtHtml } from "./ui/art.js";
import { ico } from "./ui/icons.js";

let state = loadRun() || createNewRun();
let selected = null; // { source: 'bench' | 'placed', uid, rot }
let expandMode = false;
let showRecipes = false;
let zoomItemId = null;
let zoomSockets = [];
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

function spawnProjectileAndFloat(log, enemyUnits, playerUnits) {
  const layer = ensureFxLayer();
  const actorEl = document.querySelector(`[data-battle-uid="${log.actorUid}"]`);
  const isPlayer = log.side === "player";
  const targetHpEl = document.getElementById(isPlayer ? "enemy-hp-bar" : "player-hp-bar");
  if (!actorEl || !targetHpEl) return;

  const aRect = actorEl.getBoundingClientRect();
  const tRect = targetHpEl.getBoundingClientRect();
  const allUnits = isPlayer ? playerUnits : enemyUnits;
  const actorUnit = allUnits.find((u) => u.uid === log.actorUid);
  const emoji = PROJECTILES[actorUnit?.itemId] || "📁";

  actorEl.querySelector(".unit-card")?.classList.add("fire-pop");

  const proj = document.createElement("div");
  proj.className = "proj-fly";
  proj.textContent = emoji;
  proj.style.left = `${aRect.left + aRect.width / 2}px`;
  proj.style.top = `${aRect.top + aRect.height / 2}px`;
  layer.appendChild(proj);

  requestAnimationFrame(() => {
    proj.style.left = `${tRect.left + tRect.width / 2 + (Math.random() * 40 - 20)}px`;
    proj.style.top = `${tRect.top + tRect.height / 2}px`;
    proj.style.transform = "translate(-50%, -50%) scale(1.25) rotate(220deg)";
  });

  setTimeout(() => {
    proj.remove();
    const num = document.createElement("div");
    const isShieldOnly = log.text.includes("护盾+") && !log.text.includes("内耗-");
    num.className = `float-num ${isShieldOnly ? "shield" : ""}`;
    num.textContent = log.text.replace(/^.*?：/, "");
    num.style.left = `${tRect.left + tRect.width / 2 + (Math.random() * 50 - 25)}px`;
    num.style.top = `${tRect.top}px`;
    layer.appendChild(num);
    setTimeout(() => num.remove(), 650);
  }, 240);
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
    saveRun(state);
  } else {
    selected.rot = nextRot;
  }
  render();
}

function startBattle() {
  if (state.placed.length === 0) {
    showToast("请至少安排 1 位同事上阵再开战！");
    return;
  }
  const enemy = getEnemyForRound(state.round);
  const result = simulateBattle(
    { name: "我方部门", hp: state.hp, units: state.placed },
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
    frameIdx: 0,
    lastLogTime: -1,
    done: false,
    fused: [],
    timer: null,
  };
  render();

  battlePlayback.timer = setInterval(() => {
    if (!battlePlayback) return;
    if (battlePlayback.frameIdx < battlePlayback.result.frames.length - 1) {
      battlePlayback.frameIdx += 2;
      const frame =
        battlePlayback.result.frames[
          Math.min(battlePlayback.frameIdx, battlePlayback.result.frames.length - 1)
        ];
      const newLogs = battlePlayback.result.logs.filter(
        (l) => l.t > battlePlayback.lastLogTime && l.t <= frame.t && l.type === "action"
      );
      battlePlayback.lastLogTime = frame.t;

      if (battlePlayback.frameIdx >= battlePlayback.result.frames.length - 1) {
        finishBattlePlayback();
      } else {
        renderBattleOnly();
        newLogs.slice(0, 3).forEach((l) =>
          spawnProjectileAndFloat(l, battlePlayback.enemy.units, battlePlayback.playerUnitsSnapshot)
        );
      }
    } else {
      finishBattlePlayback();
    }
  }, 100);
}

function finishBattlePlayback() {
  if (!battlePlayback || battlePlayback.done) return;
  clearInterval(battlePlayback.timer);
  battlePlayback.frameIdx = battlePlayback.result.frames.length - 1;
  battlePlayback.done = true;
  const { fused } = advanceAfterBattle(state, battlePlayback.result.win);
  battlePlayback.fused = fused;
  saveRun(state);
  render();
}

function renderHudTop() {
  return `
    <header class="hud-top">
      <div class="hud-group">
        <div class="coin-badge">${ico("coin")} ${state.budget}</div>
        <div class="round-badge">第 ${state.round}/${state.maxRounds} 季 · ${ico("trophy")} ${state.wins}胜</div>
      </div>
      <div class="hud-group">
        <button class="btn" id="btn-recipes">${ico("book")} 晋升表</button>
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
  const { isBattle = false, actorProgress = [], selInfo = null, isSocketing = false } = options;
  return units
    .map((u) => {
      const item = ITEMS[u.itemId];
      const { w, h } = getRotatedDims(item, u.rot);
      const isSel = !isBattle && selInfo && selected?.source === "placed" && selected.uid === u.uid;
      const canSock = !isBattle && isSocketing && (u.sockets?.length || 0) < (item.slots || 0);
      const act = isBattle ? actorProgress.find((a) => a.uid === u.uid) : null;
      const pct = act ? Math.round(act.pct * 100) : 0;

      const slotsDots = Array.from({ length: item.slots || 0 }, (_, idx) => {
        const sid = u.sockets?.[idx];
        return `<span class="socket-dot ${sid ? "filled" : ""}" title="${sid ? ITEMS[sid].name : "空外设槽"}">${sid ? ico("bolt") : ""}</span>`;
      }).join("");

      return `
        <div class="placed-unit"
          ${isBattle ? `data-battle-uid="${u.uid}"` : `data-placed-uid="${u.uid}"`}
          style="left:calc(${u.x} * (var(--cell-size) + 2px) + 3px); top:calc(${u.y} * (var(--cell-size) + 2px) + 3px); width:calc(${w} * var(--cell-size) + ${(w - 1) * 2}px); height:calc(${h} * var(--cell-size) + ${(h - 1) * 2}px);">
          <div class="unit-card ${isSel ? "selected" : ""} ${canSock ? "socket-target" : ""}">
            <div class="unit-sockets">${slotsDots}</div>
            ${getItemArtHtml(item.id)}
            <div class="unit-cd-badge">${item.cd}s</div>
            <div class="unit-name-strip">${item.name}</div>
            ${isBattle ? `<div class="cd-scanline" style="height:${pct}%"></div>` : ""}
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
      return `
        <div class="recruit-card ${off.sold ? "sold" : ""}">
          <div class="rc-title" style="background:${meta.color}">${item.name}</div>
          <div class="rc-art-box">
            ${getItemArtHtml(item.id)}
            <div class="rc-cost-tag">${ico("coin")} ${item.cost}</div>
            <button class="rc-zoom-btn" data-zoom-id="${item.id}" title="放大查看">${ico("zoom")}</button>
          </div>
          <div class="rc-size-tag">${item.sizeLabel}${item.cd ? ` · ${item.cd}秒` : ""}</div>
          <div class="rc-desc">${item.desc}</div>
          <div class="rc-actions">
            <button class="btn" data-lock-id="${off.offerId}" ${off.sold ? "disabled" : ""}>${off.locked ? ico("lock") : ico("unlock")}</button>
            <button class="btn btn-gold" data-buy-id="${off.offerId}" ${off.sold ? "disabled" : ""}>${off.sold ? "已招" : "录用"}</button>
          </div>
        </div>
      `;
    })
    .join("");

  const benchHtml =
    state.bench.length === 0
      ? `<span style="color:#94a3b8;font-size:11px;margin:auto 6px;">候补席空空如也 — 在上方人才市场录用同事或外设后，点选即可放入工位</span>`
      : state.bench
          .map((b) => {
            const item = ITEMS[b.itemId];
            const isSel = selected?.source === "bench" && selected.uid === b.uid;
            return `
              <div class="bench-chip ${isSel ? "selected" : ""}" data-bench-uid="${b.uid}">
                <span style="width:26px;height:26px;display:inline-flex;border-radius:4px;overflow:hidden;">${getItemArtHtml(item.id)}</span>
                <span>${item.name}</span>
              </div>
            `;
          })
          .join("");

  return `
    ${renderHudTop()}
    <section class="upper-stage">
      ${
        state.pendingEvent
          ? `<div class="event-strip">⚡ 突发事件【${state.pendingEvent.name}】：${state.pendingEvent.desc}</div>`
          : ""
      }
      ${
        pendingFusions.length > 0
          ? `<div class="event-strip" style="background:#dcfce7;">✨ 晋升就绪：${pendingFusions.map((f) => f.recipe.label).join("、")}（战后融合）</div>`
          : ""
      }
      ${
        showRecipes
          ? `<div class="event-strip" style="background:#ede9fe;">
              🎓 晋升融合公式（相邻 1 轮自动进化）：<br/>
              ${RECIPES.map((r) => `• ${r.label}`).join("<br/>")}
            </div>`
          : ""
      }
      <div class="shop-cards-row">${shopHtml}</div>
      <div class="shop-controls">
        <button class="btn" id="btn-reroll">${ico("refresh")} 刷新简历 (${ico("coin")} 1)</button>
        <button class="btn btn-red" id="btn-fight" style="font-size:14px;padding:7px 16px;">${ico("sword")} 开始部门交锋</button>
      </div>
    </section>

    <section class="lower-stage">
      <div class="board-toolbar">
        <button class="btn ${expandMode ? "btn-gold" : ""}" id="btn-expand">${ico("expand")} 扩建工位 (${ico("coin")} ${state.expandCost})</button>
        <div style="display:flex;gap:6px;">
          ${
            selInfo && selInfo.item.kind === "colleague"
              ? `<button class="btn" id="btn-rotate">${ico("rotate")} 旋转 (R)</button>`
              : ""
          }
          ${
            selInfo
              ? `<button class="btn btn-red" id="btn-sell">${ico("sell")} 跳槽 (+${ico("coin")} ${Math.max(1, Math.floor(selInfo.item.cost * 0.7))})</button>`
              : ""
          }
        </div>
      </div>

      <div class="cubicle-board" id="cubicle-grid">
        ${renderBoardCells(unlocked, starKeys, expandMode, GRID_ROWS)}
        ${renderPlacedCards(state.placed, { isBattle: false, selInfo, isSocketing })}
      </div>

      <div class="bench-bar" id="bench-bar">${benchHtml}</div>

      <div class="hp-bar-wrap">
        <div class="hp-bar" id="player-hp-bar">
          <div class="hp-fill" style="width:100%"></div>
          <div class="hp-text">${ico("heart")} 心态值 ${state.hp}</div>
        </div>
      </div>
    </section>

    <footer class="boss-dock">
      <div class="boss-portrait">${getItemArtHtml("intern")}</div>
      <div style="flex:1;">
        <div style="font-weight:900;font-size:13px;">我方部门主管</div>
        <div style="font-size:11px;color:#cbd5e1;">容错警告：${Array.from({ length: Math.max(0, state.lives) }, () => ico("heart")).join("")}</div>
      </div>
        <div style="font-size:11px;color:#fde047;text-align:right;max-width:170px;">
        ${selInfo ? `选中：${selInfo.item.name}` : `长按卡面或点 ${ico("zoom")} 可放大详情`}
      </div>
    </footer>
    ${renderZoomModal()}
  `;
}

const KEYWORD_GLOSSARY = [
  { match: /精力|发量/, title: "⚡ 发量精力", desc: "部门共用精力，战斗中每秒自然恢复；高耗能同事触发技能需消耗精力，不足时会卡壳。" },
  { match: /护盾/, title: "🛡️ 业绩护盾", desc: "优先抵消敌方造成的精神内耗伤害，保护部门心态值。" },
  { match: /内耗/, title: "💢 精神内耗", desc: "直接伤害，先扣护盾再扣心态值（心态归零即全员离职判负）。" },
  { match: /黑锅/, title: "🍳 黑锅", desc: "持续伤害状态，每层每秒扣减 1 点心态值，可无限叠加。" },
  { match: /PUA/, title: "📉 PUA", desc: "降速状态，使对方部门全员技能冷却（CD）恢复速度降低 25%。" },
  { match: /摸鱼/, title: "🐟 摸鱼", desc: "闪避状态，消耗 1 层即可完全躲避下一次伤害或黑锅扣血。" },
  { match: /画饼/, title: "🥧 画饼", desc: "加速状态，每层提升全员 20% 攻速；存在 PPT 护盾时效果翻倍。" },
  { match: /⭐/, title: "⭐ 星标工位", desc: "代表人际/汇报辐射格，在工位上选中同事可高亮查看对应格子。" },
  { match: /镶嵌|外设/, title: "⚡ 外设插槽", desc: "选中或拖放候补席外设到已上阵同事身上即可装配强化；注意：一旦镶嵌无法抠除或拆下！" },
];

function renderZoomModal() {
  if (!zoomItemId) return "";
  const item = ITEMS[zoomItemId];
  if (!item) return "";
  const meta = RARITY_META[item.rarity];
  const textToScan = `${item.desc} ${item.energyCost ? "精力" : ""} ${item.stars?.length ? "⭐" : ""}`;
  const matchedTerms = KEYWORD_GLOSSARY.filter((k) => k.match.test(textToScan));
  return `
    <div class="zoom-backdrop" id="zoom-backdrop">
      <div class="zoom-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:16px;">${item.name}</strong>
          <span style="background:${meta.bg};color:${meta.color};border:1.5px solid #000;border-radius:4px;padding:1px 6px;font-size:11px;font-weight:900;">${meta.label} · ${item.sizeLabel}</span>
        </div>
        <div class="zoom-art">${getItemArtHtml(item.id)}</div>
        <div style="font-size:12px;font-weight:800;margin-bottom:4px;">
          💰 预算 ${item.cost} ${item.cd ? `· ⏱️ CD ${item.cd}秒` : ""} ${item.energyCost ? `· ⚡ 耗精力 ${item.energyCost}` : ""}
        </div>
        <div style="font-size:12px;line-height:1.45;color:#1e293b;">${item.desc}</div>
        ${
          zoomSockets.length
            ? `<div style="margin-top:6px;font-size:11px;font-weight:800;color:#1d4ed8;">已镶嵌外设：${zoomSockets.map((s) => ITEMS[s].name).join("、")}</div>`
            : ""
        }
        ${
          matchedTerms.length
            ? `<div class="zoom-glossary">
                <strong style="color:#0f172a;">📖 词条解释：</strong>
                ${matchedTerms.map((t) => `<div><strong>${t.title}</strong>：${t.desc}</div>`).join("")}
              </div>`
            : ""
        }
        <button class="btn btn-gold" id="btn-close-zoom" style="width:100%;margin-top:10px;">关闭</button>
      </div>
    </div>
  `;
}

function renderBattleMarkup() {
  const { result, enemy, frameIdx, done, fused, playerUnitsSnapshot } = battlePlayback;
  const frame = result.frames[Math.min(frameIdx, result.frames.length - 1)];
  const logs = result.logs.filter((l) => l.t <= frame.t);
  const lastLog = logs[logs.length - 1]?.text || "双方部门正在工位就位...";

  const enemyUnlocked = new Set();
  for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) enemyUnlocked.add(`${x},${y}`);
  const playerUnlocked = getUnlockedSet(state);

  const statusHtml = (side) => `
    <div class="status-pills">
      ${side.shield > 0 ? `<span class="st-tag">${ico("shield")} 护盾 ${side.shield}</span>` : ""}
      ${side.poison > 0 ? `<span class="st-tag" style="color:#f87171;">${ico("pan")} 黑锅 ${side.poison}</span>` : ""}
      ${side.pie > 0 ? `<span class="st-tag" style="color:#fde047;">${ico("pie")} 画饼 ${side.pie}</span>` : ""}
      ${side.slack > 0 ? `<span class="st-tag" style="color:#5eead4;">${ico("fish")} 摸鱼 ${side.slack}</span>` : ""}
      ${side.pua > 0 ? `<span class="st-tag" style="color:#c084fc;">${ico("pua")} PUA</span>` : ""}
    </div>
  `;

  return `
    ${renderHudTop()}
    <section class="upper-stage" style="background:linear-gradient(180deg,#2a1f2d 0%,#3a2632 100%);">
      <div class="battle-enemy-head">
        <div style="display:flex;align-items:center;gap:8px;">
          <div class="boss-portrait" style="width:42px;height:42px;">${getItemArtHtml("pie_director")}</div>
          <div>
            <div style="font-weight:900;font-size:13px;">🔴 ${enemy.name}</div>
            <div style="font-size:11px;color:#fda4af;">交锋时间 ${frame.t.toFixed(1)}s ${frame.t >= 24 ? "🔥996死线" : ""}</div>
          </div>
        </div>
        <div>
          ${!done ? `<button class="btn" id="btn-skip">⏩ 跳过</button>` : ""}
        </div>
      </div>

      <div class="battle-board" style="grid-template-rows:repeat(4,var(--cell-size));width:fit-content;">
        ${renderBoardCells(enemyUnlocked, new Set(), false, 4)}
        ${renderPlacedCards(enemy.units, { isBattle: true, actorProgress: frame.enemy.actors })}
      </div>

      <div class="hp-bar-wrap">
        <div class="hp-bar" id="enemy-hp-bar">
          <div class="hp-fill" style="width:${(frame.enemy.hp / frame.enemy.maxHp) * 100}%"></div>
          <div class="hp-text">${frame.enemy.hp} / ${frame.enemy.maxHp} ${frame.enemy.shield > 0 ? `(+🛡️${frame.enemy.shield})` : ""}</div>
        </div>
        <div class="energy-mini"><div class="energy-fill" style="width:${(frame.enemy.energy / frame.enemy.maxEnergy) * 100}%"></div></div>
        ${statusHtml(frame.enemy)}
      </div>
    </section>

    <section class="lower-stage">
      ${
        done
          ? `<div class="stamp-overlay">
              <div class="stamp ${result.win ? "win" : "lose"}">${result.win ? "KPI 达标 · 晋升！" : "心态崩溃 · 优化！"}</div>
              ${fused.length ? `<div style="color:#4ade80;font-size:12px;font-weight:800;margin-bottom:6px;">🎉 晋升融合：${fused.join("、")}</div>` : ""}
              ${
                state.gameOver
                  ? `<div style="color:#fde047;font-size:13px;font-weight:900;margin-bottom:8px;">${
                      state.lives > 0 ? "🏆 熬过 8 季，成为职场传奇！" : "💼 部门全员离职，本局结束！"
                    }</div>
                    <button class="btn btn-gold" id="btn-restart-end" style="width:100%;padding:8px;font-size:14px;">${ico("refresh")} 再开一局</button>`
                  : `<button class="btn btn-green" id="btn-next-round" style="width:100%;padding:8px;font-size:14px;margin-top:4px;">${ico("next")} 进入第 ${state.round} 季（领预算招人）</button>`
              }
            </div>`
          : ""
      }

      <div class="battle-board" style="width:fit-content;">
        ${renderBoardCells(playerUnlocked, new Set(), false, GRID_ROWS)}
        ${renderPlacedCards(playerUnitsSnapshot, { isBattle: true, actorProgress: frame.player.actors })}
      </div>

      <div class="hp-bar-wrap">
        <div class="hp-bar" id="player-hp-bar">
          <div class="hp-fill" style="width:${(frame.player.hp / frame.player.maxHp) * 100}%"></div>
          <div class="hp-text">${frame.player.hp} / ${frame.player.maxHp} ${frame.player.shield > 0 ? `(+🛡️${frame.player.shield})` : ""}</div>
        </div>
        <div class="energy-mini"><div class="energy-fill" style="width:${(frame.player.energy / frame.player.maxEnergy) * 100}%"></div></div>
        ${statusHtml(frame.player)}
      </div>

      <div class="battle-ticker">📢 ${lastLog}</div>
    </section>
  `;
}

function renderBattleOnly() {
  app.innerHTML = renderBattleMarkup();
  bindBattleEvents();
}

function bindBattleEvents() {
  document.getElementById("btn-reset")?.addEventListener("click", () => {
    if (battlePlayback?.timer) clearInterval(battlePlayback.timer);
    clearRun();
    state = createNewRun();
    phase = "prep";
    selected = null;
    render();
  });
  document.getElementById("btn-skip")?.addEventListener("click", finishBattlePlayback);
  document.getElementById("btn-next-round")?.addEventListener("click", () => {
    phase = "prep";
    battlePlayback = null;
    render();
  });
  document.getElementById("btn-restart-end")?.addEventListener("click", () => {
    clearRun();
    state = createNewRun();
    phase = "prep";
    battlePlayback = null;
    render();
  });
}

function render() {
  if (phase === "battle" && battlePlayback) {
    renderBattleOnly();
    return;
  }

  app.innerHTML = renderPrep();

  document.getElementById("btn-recipes")?.addEventListener("click", () => {
    showRecipes = !showRecipes;
    render();
  });

  document.getElementById("btn-reset")?.addEventListener("click", () => {
    clearRun();
    state = createNewRun();
    selected = null;
    expandMode = false;
    saveRun(state);
    render();
  });

  document.getElementById("btn-fight")?.addEventListener("click", startBattle);
  document.getElementById("btn-expand")?.addEventListener("click", () => {
    expandMode = !expandMode;
    selected = null;
    render();
  });
  document.getElementById("btn-rotate")?.addEventListener("click", rotateSelection);
  document.getElementById("btn-sell")?.addEventListener("click", () => {
    if (!selected) return;
    const res = sellUnit(state, selected.uid);
    if (res.ok) {
      showToast(`同事跳槽成功，收回 💰${res.refund}！`);
      selected = null;
      saveRun(state);
      render();
    }
  });
  document.getElementById("btn-reroll")?.addEventListener("click", () => {
    const res = rerollShop(state);
    if (!res.ok) showToast(res.reason);
    else saveRun(state);
    render();
  });

  document.querySelectorAll("[data-zoom-id]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      zoomItemId = btn.dataset.zoomId;
      zoomSockets = [];
      render();
    });
  });

  document.getElementById("btn-close-zoom")?.addEventListener("click", () => {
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

  // 长按 320ms 放大查看（支持手机端和电脑端）
  let pressTimer = null;
  const attachLongPress = (el, getTarget) => {
    el.addEventListener("pointerdown", () => {
      pressTimer = setTimeout(() => {
        const t = getTarget();
        if (t) {
          zoomItemId = t.itemId;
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
      selected = { source: "bench", uid: res.unit.uid, rot: 0 };
      expandMode = false;
      saveRun(state);
      render();
    });
  });

  document.querySelectorAll("[data-lock-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleLockOffer(state, btn.dataset.lockId);
      saveRun(state);
      render();
    });
  });

  let suppressNextClick = false;
  let activeDrag = null;

  const clearDropPreview = () => {
    document.querySelectorAll(".grid-cell.drop-ok, .grid-cell.drop-bad").forEach((c) => {
      c.classList.remove("drop-ok", "drop-bad");
    });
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
            ghost.innerHTML = `<div class="unit-card selected" style="width:100%;height:100%;">
              ${getItemArtHtml(item.id)}
              <div class="unit-name-strip">${item.name}</div>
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
              showToast(`已为同事装配【${item.name}】（已锁定，不可抠除）！`);
              selected = null;
              saveRun(state);
            }
            render();
          }
        } else if (activeDrag.source === "placed" && isOverBench(ev.clientX, ev.clientY)) {
          const res = returnToBench(state, activeDrag.uid);
          if (res.ok) {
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
                ? placeFromBench(state, activeDrag.uid, cell.x, cell.y, activeDrag.rot || 0)
                : movePlaced(state, activeDrag.uid, cell.x, cell.y, activeDrag.rot || 0);
            if (!res.ok) showToast(res.reason);
            else {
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
          showToast(`已为同事装配【${selInfo.item.name}】（已锁定，不可抠除）！`);
          selected = null;
          saveRun(state);
        }
        render();
        return;
      }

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
          selected = null;
          saveRun(state);
        }
        render();
      } else if (selected.source === "placed") {
        const res = movePlaced(state, selected.uid, x, y, selected.rot || 0);
        if (!res.ok) showToast(res.reason);
        else {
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
