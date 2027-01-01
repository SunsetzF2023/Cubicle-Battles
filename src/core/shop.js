// Pure ES6 Shop generation & economic helpers
import { SHOP_POOL } from "../data/items.js";

export function rollShopOffers(round = 1, count = 4, rng = Math.random) {
  const pool = SHOP_POOL.filter((item) => {
    if (round <= 1 && item.rarity === "legendary") return false;
    return true;
  });
  const offers = [];
  for (let i = 0; i < count; i++) {
    const pick = pool[Math.floor(rng() * pool.length)];
    offers.push({
      offerId: `off_${Date.now()}_${i}_${Math.floor(rng() * 10000)}`,
      itemId: pick.id,
      locked: false,
      sold: false,
    });
  }
  return offers;
}

export function refreshShopOffers(currentOffers, round = 1, rng = Math.random) {
  const pool = SHOP_POOL.filter((item) => !(round <= 1 && item.rarity === "legendary"));
  return currentOffers.map((off, i) => {
    if (off.locked && !off.sold) return off;
    const pick = pool[Math.floor(rng() * pool.length)];
    return {
      offerId: `off_${Date.now()}_${i}_${Math.floor(rng() * 10000)}`,
      itemId: pick.id,
      locked: false,
      sold: false,
    };
  });
}
