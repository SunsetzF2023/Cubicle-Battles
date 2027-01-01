// P2 Roguelike 2-choice workplace route nodes (inspired by Night of the Full Moon)
import { ITEMS } from "./items.js";
import { isAdjacentToUnlocked } from "../core/grid.js";

const PERIPHERAL_IDS = Object.values(ITEMS)
  .filter((i) => i.kind === "peripheral")
  .map((i) => i.id);

export const ROUTE_NODES = [
  {
    id: "headhunter",
    title: "猎头人才市场",
    subtitle: "经济路线",
    badge: "💰 +3 预算",
    art: "pie_director",
    desc: "HR 偷偷批了一笔招聘经费：立即获得 +3 部门预算，方便多刷简历凑齐核心阵容。",
    apply(state) {
      state.budget += 3;
      return "获得 +3 部门预算！";
    },
  },
  {
    id: "pantry_gear",
    title: "茶水间外设盲盒",
    subtitle: "装备路线",
    badge: "⚡ 免费外设",
    art: "slacker",
    desc: "在茶水间捡到行政发的新设备：免费随机获得 1 件工位外设，直接放入候补席！",
    apply(state, rng, nextUid) {
      const pick = PERIPHERAL_IDS[Math.floor(rng() * PERIPHERAL_IDS.length)];
      state.bench.push({ uid: nextUid("node"), itemId: pick, sockets: [] });
      return `获得免费外设【${ITEMS[pick].name}】！`;
    },
  },
  {
    id: "admin_expand",
    title: "行政部工位审批",
    subtitle: "扩建路线",
    badge: "📐 免费扩建+心态",
    art: "ppt_weaver",
    desc: "审批火速通过！免费解锁 1 个相邻工位格子，并额外提升 +8 点部门心态值 (HP)。",
    apply(state, rng, _nextUid, unlockedSet) {
      const candidates = [];
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 5; x++) {
          if (isAdjacentToUnlocked(unlockedSet, x, y)) candidates.push(`${x},${y}`);
        }
      }
      state.hp = Math.min(140, state.hp + 8);
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(rng() * candidates.length)];
        state.unlockedCells.push(pick);
        return "免费扩建 1 个工位 + 心态值(HP) +8！";
      }
      state.budget += 2;
      return "工位已全满，折算发放 +2 预算 + 心态值(HP) +8！";
    },
  },
  {
    id: "fusion_boost",
    title: "高压特训营",
    subtitle: "晋升路线",
    badge: "🍳 赠实习生/高压锅",
    art: "intern",
    desc: "部门急招工具人：免费获得 1 名「应届实习生」或「高压锅」，加速触发职场晋升融合！",
    apply(state, rng, nextUid) {
      const hasIntern = state.placed.some((u) => u.itemId === "intern") || state.bench.some((b) => b.itemId === "intern");
      const pick = hasIntern ? "pressure_cooker" : "intern";
      state.bench.push({ uid: nextUid("node"), itemId: pick, sockets: [] });
      return `特训营报到：【${ITEMS[pick].name}】已加入候补席！`;
    },
  },
  {
    id: "gossip_intel",
    title: "茶水间八卦情报",
    subtitle: "发育路线",
    badge: "🏆 +2 预算 +10 HP",
    art: "gossip",
    desc: "提前打听到隔壁部门底细：士气大振，获得 +2 预算与 +10 点部门心态值 (HP)。",
    apply(state) {
      state.budget += 2;
      state.hp = Math.min(140, state.hp + 10);
      return "士气大振！+2 预算，心态值(HP) +10！";
    },
  },
];

export function rollRouteChoices(rng = Math.random) {
  const pool = [...ROUTE_NODES];
  const picks = [];
  for (let i = 0; i < 2 && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    picks.push(pool.splice(idx, 1)[0].id);
  }
  return picks;
}
