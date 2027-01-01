import "../assets/css/main.css";
import { ITEMS, RARITY_META, RECIPES } from "./data/items.js";
import { getEnemyForRound } from "./data/enemies.js";
import {
  GRID_COLS,
  GRID_ROWS,
  findPendingFusions,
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
  saveRun,
  sellUnit,
  socketPeripheral,
  toggleLockOffer,
} from "./core/state.js";
import { getItemSvg } from "./ui/art.js";

let state = loadRun() || createNewRun();
let selected = null; // { source: 'bench' | 'placed', uid, rot }
let expandMode = false;
let phase = "prep"; // 'prep' | 'battle'
let battlePlayback = null; // { result, enemy, frameIdx, timer, fused }

const app = document.getElementById("app");

function showToast(msg) {
  const old = document.querySelector(".toast");
  if (old) old.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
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
    done: false,
    fused: [],
    timer: null,
  };
  render();

  battlePlayback.timer = setInterval(() => {
    if (!battlePlayback) return;
    if (battlePlayback.frameIdx < battlePlayback.result.frames.length - 1) {
      battlePlayback.frameIdx += 2;
      if (battlePlayback.frameIdx >= battlePlayback.result.frames.length - 1) {
        finishBattlePlayback();
      } else {
        renderBattleOnly();
      }
    } else {
      finishBattlePlayback();
    }
  }, 90);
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

function renderTopbar() {
  return `
    <header class="topbar">
      <div class="brand">
        <span>📊 工位修罗场 Cubicle Battles</span>
        <span class="brand-tag">第 ${state.round}/${state.maxRounds} 季</span>
      </div>
      <div class="stats-bar">
        <div class="stat-pill">💰 部门预算: <strong>${state.budget}</strong></div>
        <div class="stat-pill">❤️ 部门心态: <strong>${state.hp}</strong></div>
        <div class="stat-pill">🏆 胜场: <strong>${state.wins}</strong></div>
        <div class="stat-pill">⚠️ 容错(毕业警告): <strong>${"★".repeat(Math.max(0, state.lives))}</strong></div>
        <button class="btn" id="btn-reset">🔄 重开一局</button>
        ${
          phase === "prep"
            ? `<button class="btn btn-battle" id="btn-fight">⚔️ 开始部门交锋</button>`
            : ""
        }
      </div>
    </header>
  `;
}

function renderPrep() {
  const unlocked = getUnlockedSet(state);
  const selInfo = getSelectedItemInfo();
  const isSocketing = selInfo && selInfo.item.kind === "peripheral";
  const pendingFusions = findPendingFusions(state.placed);

  // Star cells highlight for selected placed unit
  const starKeys = new Set();
  if (selInfo && selected?.source === "placed") {
    for (const sc of getStarCells(selInfo.itemId, selInfo.x, selInfo.y, selInfo.rot)) {
      starKeys.add(`${sc.x},${sc.y}`);
    }
  }

  const colLetters = ["A", "B", "C", "D", "E", "F"];
  let cellsHtml = "";
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const key = `${x},${y}`;
      const isUnl = unlocked.has(key);
      const canExp = expandMode && isAdjacentToUnlocked(unlocked, x, y);
      const isStar = starKeys.has(key);
      const cls = [
        "grid-cell",
        isUnl ? "unlocked" : "locked",
        canExp ? "expandable" : "",
        isStar ? "star-hl" : "",
      ]
        .filter(Boolean)
        .join(" ");
      cellsHtml += `<div class="${cls}" data-x="${x}" data-y="${y}"></div>`;
    }
  }

  const placedHtml = state.placed
    .map((u) => {
      const item = ITEMS[u.itemId];
      const { w, h } = getRotatedDims(item, u.rot);
      const isSel = selected?.source === "placed" && selected.uid === u.uid;
      const canSock = isSocketing && (u.sockets?.length || 0) < (item.slots || 0);
      const slotsDots = Array.from({ length: item.slots || 0 }, (_, idx) => {
        const sid = u.sockets?.[idx];
        return `<span class="socket-dot ${sid ? "filled" : ""}" title="${sid ? ITEMS[sid].name : "空外设槽"}">${sid ? "⚡" : ""}</span>`;
      }).join("");
      return `
        <div class="placed-unit" data-placed-uid="${u.uid}" style="left:calc(${u.x} * var(--cell-size)); top:calc(${u.y} * var(--cell-size)); width:calc(${w} * var(--cell-size)); height:calc(${h} * var(--cell-size));">
          <div class="unit-card ${isSel ? "selected" : ""} ${canSock ? "socket-target" : ""}" style="background:${RARITY_META[item.rarity].bg}">
            <div class="unit-sockets">${slotsDots}</div>
            <div class="unit-art">${getItemSvg(item.id)}</div>
            <div class="unit-name">${item.name}</div>
          </div>
        </div>
      `;
    })
    .join("");

  const benchHtml =
    state.bench.length === 0
      ? `<span style="color:#64748b;font-size:12px;">备选区暂无人员/外设，请在右侧招聘市场录用。</span>`
      : state.bench
          .map((b) => {
            const item = ITEMS[b.itemId];
            const isSel = selected?.source === "bench" && selected.uid === b.uid;
            return `
              <div class="bench-chip ${isSel ? "selected" : ""}" data-bench-uid="${b.uid}">
                <span style="width:24px;height:24px;display:inline-flex;">${getItemSvg(item.id)}</span>
                <span>${item.name} <small style="color:#64748b">(${item.sizeLabel})</small></span>
              </div>
            `;
          })
          .join("");

  const shopHtml = state.shop
    .map((off) => {
      const item = ITEMS[off.itemId];
      const meta = RARITY_META[item.rarity];
      return `
        <div class="shop-card ${off.sold ? "sold" : ""}">
          <div class="shop-top">
            <div class="shop-art">${getItemSvg(item.id)}</div>
            <div>
              <div style="font-weight:900;font-size:13px;">${item.name}</div>
              <span class="badge" style="background:${meta.bg};color:${meta.color}">${meta.label} · ${item.sizeLabel}</span>
            </div>
          </div>
          <div class="shop-desc">${item.desc}</div>
          <div class="shop-actions">
            <button class="btn" data-lock-id="${off.offerId}" ${off.sold ? "disabled" : ""}>${off.locked ? "🔒 已锁" : "🔓 锁定"}</button>
            <button class="btn btn-primary" data-buy-id="${off.offerId}" ${off.sold ? "disabled" : ""}>${off.sold ? "已录用" : `💰 ${item.cost}`}</button>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    ${renderTopbar()}
    <main class="workspace">
      <section class="panel">
        <div class="panel-head">
          <span>📋 部门工位表 (Department_Layout.xlsx)</span>
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="btn ${expandMode ? "btn-primary" : ""}" id="btn-expand">📐 扩建工位 (💰${state.expandCost})</button>
            ${
              selInfo && selInfo.item.kind === "colleague"
                ? `<button class="btn" id="btn-rotate">🔄 旋转 (R)</button>`
                : ""
            }
            ${
              selInfo
                ? `<button class="btn btn-danger" id="btn-sell">💼 跳槽变现 (+💰${Math.max(1, Math.floor(selInfo.item.cost * 0.7))})</button>`
                : ""
            }
          </div>
        </div>
        <div class="panel-body">
          ${
            state.pendingEvent
              ? `<div class="event-banner">⚡ 本季突发事件【${state.pendingEvent.name}】：${state.pendingEvent.desc}</div>`
              : ""
          }
          ${
            pendingFusions.length > 0
              ? `<div class="event-banner" style="background:#dcfce7;">✨ 检测到可晋升组合：${pendingFusions.map((f) => f.recipe.label).join("、")}（本轮战斗结束后自动融合！）</div>`
              : ""
          }
          <div class="excel-wrap">
            <div class="excel-col-headers">
              <div></div>${colLetters.map((c) => `<div>${c}</div>`).join("")}
            </div>
            <div class="excel-body">
              <div class="excel-row-headers">
                ${Array.from({ length: GRID_ROWS }, (_, i) => `<div>${i + 1}</div>`).join("")}
              </div>
              <div class="cubicle-grid" id="cubicle-grid">
                ${cellsHtml}
                ${placedHtml}
              </div>
            </div>
          </div>

          <div style="margin-top:12px;">
            <div style="font-weight:800;font-size:13px;margin-bottom:6px;">
              🪑 候补席 / 外设包（先点击选中，再点工位格放置；外设请直接点已上阵同事镶嵌）
            </div>
            <div class="bench-list">${benchHtml}</div>
          </div>

          ${
            selInfo
              ? `<div class="recipe-hint">
                  <strong>当前选中：${selInfo.item.name}</strong>（${selInfo.item.sizeLabel}）— ${selInfo.item.desc}
                  ${
                    selInfo.sockets?.length
                      ? `<br/>已镶嵌外设：${selInfo.sockets.map((s) => ITEMS[s].name).join("、")}`
                      : ""
                  }
                </div>`
              : ""
          }
        </div>
      </section>

      <aside class="panel">
        <div class="panel-head">
          <span>💼 BOSS 直聘 · 人才市场</span>
          <button class="btn" id="btn-reroll">🔄 刷新简历 (💰1)</button>
        </div>
        <div class="panel-body">
          <div class="shop-grid">${shopHtml}</div>
          <div class="recipe-hint">
            <strong>🎓 职场晋升融合公式（相邻摆放 1 轮后自动进化）：</strong><br/>
            ${RECIPES.map((r) => `• ${r.label}`).join("<br/>")}
          </div>
        </div>
      </aside>
    </main>
  `;
}

function renderBattleMarkup() {
  const { result, enemy, frameIdx, done, fused } = battlePlayback;
  const frame = result.frames[Math.min(frameIdx, result.frames.length - 1)];
  const logs = result.logs.filter((l) => l.t <= frame.t);

  const renderTeam = (label, sideData, units) => `
    <div class="team-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:16px;">${label}</strong>
        <span>心态 <strong>${sideData.hp}</strong>/${sideData.maxHp} ${sideData.shield > 0 ? `🛡️${sideData.shield}` : ""}</span>
      </div>
      <div class="bar-track"><div class="bar-fill-hp" style="width:${(sideData.hp / sideData.maxHp) * 100}%"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:12px;">
        <span>⚡ 发量精力: ${sideData.energy}/${sideData.maxEnergy}</span>
        <span>
          ${sideData.poison > 0 ? `🍳黑锅:${sideData.poison} ` : ""}
          ${sideData.pie > 0 ? `🥧画饼:${sideData.pie} ` : ""}
          ${sideData.slack > 0 ? `🐟摸鱼:${sideData.slack} ` : ""}
          ${sideData.pua > 0 ? `💢PUA ` : ""}
        </span>
      </div>
      <div class="bar-track" style="height:10px;"><div class="bar-fill-energy" style="width:${(sideData.energy / sideData.maxEnergy) * 100}%"></div></div>
      <div class="actor-row">
        ${units
          .map((u) => {
            const act = sideData.actors.find((a) => a.uid === u.uid);
            const pct = act ? Math.round(act.pct * 100) : 0;
            return `
              <div class="actor-pill">
                <div>${ITEMS[u.itemId].name}</div>
                <div class="cd-mini"><div style="width:${pct}%"></div></div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;

  return `
    ${renderTopbar()}
    <main class="workspace" style="grid-template-columns:1fr;">
      <section class="panel">
        <div class="panel-head">
          <span>⚔️ 部门交锋现场 · 经过时间 ${frame.t.toFixed(1)}s ${frame.t >= 24 ? "🔥【996 死线时刻】" : ""}</span>
          <div>
            ${
              !done
                ? `<button class="btn" id="btn-skip">⏩ 跳过动画</button>`
                : state.gameOver
                ? `<button class="btn btn-primary" id="btn-restart-end">🔄 再开一局</button>`
                : `<button class="btn btn-primary" id="btn-next-round">➡️ 进入第 ${state.round} 季</button>`
            }
          </div>
        </div>
        <div class="panel-body">
          <div class="battle-stage">
            ${renderTeam("🔵 我方部门", frame.player, battlePlayback.playerUnitsSnapshot)}
            ${renderTeam(`🔴 ${enemy.name}`, frame.enemy, enemy.units)}
          </div>
          ${
            done
              ? `<div style="text-align:center;margin-top:14px;">
                  <div class="stamp ${result.win ? "win" : "lose"}">${result.win ? "KPI 达标 · 晋升！" : "心态崩溃 · 优化！"}</div>
                  ${
                    fused.length
                      ? `<div class="event-banner" style="background:#dcfce7;">🎉 职场晋升触发：${fused.join("、")}</div>`
                      : ""
                  }
                  ${
                    state.gameOver
                      ? `<div style="font-weight:900;font-size:16px;margin-top:6px;">
                          ${state.lives > 0 ? "🏆 恭喜你带领部门熬过 8 个季度，成为职场传奇！" : "💼 部门全员离职，本局结束！"}（总胜场：${state.wins}）
                        </div>`
                      : ""
                  }
                </div>`
              : ""
          }
          <div class="battle-log" id="battle-log">
            ${logs.map((l) => `<div>[${l.t.toFixed(1)}s] ${l.text}</div>`).join("")}
          </div>
        </div>
      </section>
    </main>
  `;
}

function renderBattleOnly() {
  app.innerHTML = renderBattleMarkup();
  bindBattleEvents();
  const logEl = document.getElementById("battle-log");
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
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
      showToast(`同事跳槽成功，收回 💰${res.refund} 预算！`);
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

  document.querySelectorAll("[data-bench-uid]").forEach((el) => {
    el.addEventListener("click", () => {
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
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      const uid = el.dataset.placedUid;
      const selInfo = getSelectedItemInfo();
      if (selInfo && selInfo.item.kind === "peripheral" && selected?.source === "bench") {
        const res = socketPeripheral(state, selInfo.uid, uid);
        if (!res.ok) showToast(res.reason);
        else {
          showToast(`已为同事装配【${selInfo.item.name}】！`);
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
