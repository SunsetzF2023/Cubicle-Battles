// Pure ES6 BG-filtered & balanced round-tiered Shop generation (with anti-duplicate pass)
import { SHOP_POOL } from "../data/items.js";
import { getHeroById } from "../data/heroes.js";

export function getShopPoolForHero(heroId = "teg") {
  const hero = getHeroById(heroId);
  const allowedDepts = new Set(["通用", "外设", ...(hero.depts || [])]);
  return SHOP_POOL.filter((item) => allowedDepts.has(item.dept));
}

function getTierWeights(round) {
  if (round <= 2) {
    return [
      { rarity: "common", w: 0.88 },
      { rarity: "rare", w: 0.12 },
    ];
  }
  if (round <= 4) {
    return [
      { rarity: "common", w: 0.65 },
      { rarity: "rare", w: 0.27 },
      { rarity: "epic", w: 0.08 },
    ];
  }
  if (round <= 6) {
    return [
      { rarity: "common", w: 0.45 },
      { rarity: "rare", w: 0.35 },
      { rarity: "epic", w: 0.16 },
      { rarity: "legendary", w: 0.04 },
    ];
  }
  return [
    { rarity: "common", w: 0.30 },
    { rarity: "rare", w: 0.35 },
    { rarity: "epic", w: 0.25 },
    { rarity: "legendary", w: 0.10 },
  ];
}

function pickFromTieredPool(pool, round, rng, excludeIds = new Set()) {
  const weights = getTierWeights(round);
  const roll = rng();
  let acc = 0;
  let chosenRarity = weights[0].rarity;
  for (const tw of weights) {
    acc += tw.w;
    if (roll <= acc) {
      chosenRarity = tw.rarity;
      break;
    }
  }
  let bucket = pool.filter((item) => item.rarity === chosenRarity && !excludeIds.has(item.id));
  if (bucket.length === 0) bucket = pool.filter((item) => !excludeIds.has(item.id));
  if (bucket.length === 0) bucket = pool;
  return bucket[Math.floor(rng() * bucket.length)];
}

export function rollShopOffers(round = 1, count = 3, rng = Math.random, heroId = "teg") {
  const pool = getShopPoolForHero(heroId);
  const used = new Set();
  const offers = [];
  for (let i = 0; i < count; i++) {
    const pick = pickFromTieredPool(pool, round, rng, used);
    used.add(pick.id);
    offers.push({
      offerId: `off_${Date.now()}_${i}_${Math.floor(rng() * 10000)}`,
      itemId: pick.id,
      locked: false,
      sold: false,
    });
  }
  return offers;
}

export function refreshShopOffers(currentOffers, round = 1, rng = Math.random, heroId = "teg") {
  const pool = getShopPoolForHero(heroId);
  const used = new Set(currentOffers.filter((o) => o.locked && !o.sold).map((o) => o.itemId));
  return currentOffers.map((off, i) => {
    if (off.locked && !off.sold) return off;
    const pick = pickFromTieredPool(pool, round, rng, used);
    used.add(pick.id);
    return {
      offerId: `off_${Date.now()}_${i}_${Math.floor(rng() * 10000)}`,
      itemId: pick.id,
      locked: false,
      sold: false,
    };
  });
}
