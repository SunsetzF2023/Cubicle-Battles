// Pure ES6 BG-filtered & round-tiered Shop generation
import { SHOP_POOL } from "../data/items.js";
import { getHeroById } from "../data/heroes.js";

export function getShopPoolForHero(heroId = "teg") {
  const hero = getHeroById(heroId);
  const allowedDepts = new Set(["通用", "外设", ...(hero.depts || [])]);
  return SHOP_POOL.filter((item) => allowedDepts.has(item.dept));
}

function getTierWeights(round) {
  if (round <= 2) return [
    { rarity: "common", w: 0.75 },
    { rarity: "rare", w: 0.25 },
  ];
  if (round <= 4) return [
    { rarity: "common", w: 0.42 },
    { rarity: "rare", w: 0.35 },
    { rarity: "epic", w: 0.23 },
  ];
  return [
    { rarity: "common", w: 0.18 },
    { rarity: "rare", w: 0.32 },
    { rarity: "epic", w: 0.32 },
    { rarity: "legendary", w: 0.18 },
  ];
}

function pickFromTieredPool(pool, round, rng) {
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
  const bucket = pool.filter((item) => item.rarity === chosenRarity);
  const target = bucket.length > 0 ? bucket : pool;
  return target[Math.floor(rng() * target.length)];
}

export function rollShopOffers(round = 1, count = 3, rng = Math.random, heroId = "teg") {
  const pool = getShopPoolForHero(heroId);
  const offers = [];
  for (let i = 0; i < count; i++) {
    const pick = pickFromTieredPool(pool, round, rng);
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
  return currentOffers.map((off, i) => {
    if (off.locked && !off.sold) return off;
    const pick = pickFromTieredPool(pool, round, rng);
    return {
      offerId: `off_${Date.now()}_${i}_${Math.floor(rng() * 10000)}`,
      itemId: pick.id,
      locked: false,
      sold: false,
    };
  });
}
