// Pure ES6 auto-battle engine (zero DOM dependencies)
import { ITEMS } from "../data/items.js";
import { getStarNeighbors } from "./grid.js";

export const BASE_MAX_ENERGY = 20;
export const BASE_ENERGY_REGEN = 1.6;
export const OVERTIME_START = 24.0;

function computeSocketBonuses(unit) {
  const bonuses = {
    cdMult: 1,
    flatDmg: 0,
    flatShield: 0,
    energyRegen: 0,
    slackChance: 0,
    resistPua: false,
  };
  for (const sockId of unit.sockets || []) {
    const s = ITEMS[sockId];
    if (!s || !s.mod) continue;
    if (s.mod.cdMult) bonuses.cdMult *= s.mod.cdMult;
    if (s.mod.flatDmg) bonuses.flatDmg += s.mod.flatDmg;
    if (s.mod.flatShield) bonuses.flatShield += s.mod.flatShield;
    if (s.mod.energyRegen) bonuses.energyRegen += s.mod.energyRegen;
    if (s.mod.slackChance) bonuses.slackChance += s.mod.slackChance;
    if (sockId === "noise_canceling") bonuses.resistPua = true;
  }
  return bonuses;
}

function createTeamState(name, maxHp, placedUnits, event = null, passive = null) {
  const hpMult = event?.hpMult || 1;
  const finalHp = Math.round(maxHp * hpMult);
  const maxEnergy = BASE_MAX_ENERGY + (passive?.maxEnergyBonus || 0);
  const startEnergy = Math.min(maxEnergy, Math.max(4, 10 + (event?.energyDelta || 0)));

  let extraRegen = passive?.energyRegenBonus || 0;
  const actors = placedUnits.map((u) => {
    const def = ITEMS[u.itemId];
    const sock = computeSocketBonuses(u);
    extraRegen += sock.energyRegen;
    const neighbors = getStarNeighbors(placedUnits, u);

    let cdMult = sock.cdMult * (event?.cdMult || 1);
    if (def.effect?.starCdBonus) {
      const hasSenior = neighbors.some((n) => {
        const nd = ITEMS[n.itemId];
        return nd && nd.rarity !== "common";
      });
      if (hasSenior) cdMult *= 1 - def.effect.starCdBonus;
    }
    if (def.effect?.starSpeedPerNeighbor && neighbors.length > 0) {
      cdMult *= 1 / (1 + def.effect.starSpeedPerNeighbor * neighbors.length);
    }

    const baseCd = Math.max(0.8, (def.cd || 4) * cdMult);
    return {
      uid: u.uid,
      itemId: u.itemId,
      name: def.name,
      def,
      sock,
      neighborUids: neighbors.map((n) => n.uid),
      baseCd,
      timer: 0,
      triggers: 0,
      dmgDealt: 0,
      shieldGiven: 0,
    };
  });

  return {
    name,
    hp: finalHp,
    maxHp: finalHp,
    shield: 0,
    shieldMult: passive?.shieldMult || 1,
    energy: startEnergy,
    maxEnergy,
    energyRegen: BASE_ENERGY_REGEN + extraRegen,
    poison: 0,
    pua: 0,
    slack: passive?.startSlack || 0,
    pie: 0,
    pieTimer: 0,
    poisonTick: 0,
    actors,
  };
}

function applyDamage(target, amount, logs, time, sourceName, rng) {
  if (amount <= 0) return 0;
  if (target.slack > 0) {
    target.slack -= 1;
    logs.push({ t: time, type: "dodge", text: `[${target.name}] 触发「摸鱼」，完美闪避了来自 ${sourceName} 的 ${amount} 点内耗！` });
    return 0;
  }
  let rem = amount;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, rem);
    target.shield -= absorbed;
    rem -= absorbed;
  }
  if (rem > 0) {
    target.hp = Math.max(0, target.hp - rem);
  }
  return amount;
}

/**
 * Run a full deterministic auto-battle simulation and return timeline snapshots + result.
 */
export function simulateBattle(playerSide, enemySide, event = null, rng = Math.random) {
  const player = createTeamState(
    playerSide.name || "我方部门",
    playerSide.hp || 60,
    playerSide.units,
    event,
    playerSide.passive || null
  );
  const enemy = createTeamState(
    enemySide.name || "敌方部门",
    enemySide.hp || 60,
    enemySide.units,
    event,
    enemySide.passive || null
  );

  const logs = [];
  const frames = [];
  const dt = 0.1;
  const maxTime = 45.0;
  const delayStart = event?.delayStart || 0;

  if (event) {
    logs.push({ t: 0, type: "event", text: `⚡ 突发事件【${event.name}】：${event.desc}` });
  }

  let t = 0;
  let overtimeNotified = false;

  const pushFrame = (time) => {
    frames.push({
      t: Number(time.toFixed(1)),
      player: {
        hp: Math.ceil(player.hp),
        maxHp: player.maxHp,
        shield: Math.ceil(player.shield),
        energy: Number(player.energy.toFixed(1)),
        maxEnergy: player.maxEnergy,
        poison: player.poison,
        pua: Number(player.pua.toFixed(1)),
        slack: player.slack,
        pie: player.pie,
        actors: player.actors.map((a) => ({ uid: a.uid, pct: Math.min(1, a.timer / a.baseCd) })),
      },
      enemy: {
        hp: Math.ceil(enemy.hp),
        maxHp: enemy.maxHp,
        shield: Math.ceil(enemy.shield),
        energy: Number(enemy.energy.toFixed(1)),
        maxEnergy: enemy.maxEnergy,
        poison: enemy.poison,
        pua: Number(enemy.pua.toFixed(1)),
        slack: enemy.slack,
        pie: enemy.pie,
        actors: enemy.actors.map((a) => ({ uid: a.uid, pct: Math.min(1, a.timer / a.baseCd) })),
      },
    });
  };

  pushFrame(0);

  while (t < maxTime && player.hp > 0 && enemy.hp > 0) {
    t = Number((t + dt).toFixed(2));
    const isOvertime = t >= OVERTIME_START;
    if (isOvertime && !overtimeNotified) {
      overtimeNotified = true;
      logs.push({ t, type: "overtime", text: "🔥 进入【996 死线时刻】！全员加速，心态持续流失！" });
    }

    for (const [self, foe] of [[player, enemy], [enemy, player]]) {
      // Energy regen
      self.energy = Math.min(self.maxEnergy, self.energy + self.energyRegen * dt);

      // Decay PUA & Pie
      if (self.pua > 0) self.pua = Math.max(0, self.pua - dt);
      if (self.pieTimer > 0) {
        self.pieTimer = Math.max(0, self.pieTimer - dt);
        if (self.pieTimer === 0) self.pie = 0;
      }

      // Poison (黑锅) tick every 1.0s
      self.poisonTick += dt;
      if (self.poisonTick >= 1.0) {
        self.poisonTick -= 1.0;
        if (self.poison > 0) {
          applyDamage(self, self.poison, logs, t, "黑锅结算", rng);
        }
        if (isOvertime) {
          const otDmg = Math.max(2, Math.floor((t - OVERTIME_START) / 2) + 2);
          applyDamage(self, otDmg, logs, t, "996 加班消耗", rng);
        }
      }

      if (t < delayStart || self.hp <= 0 || foe.hp <= 0) continue;

      // Speed modifier
      const hasPptAmp = self.shield > 0 && self.actors.some((a) => a.def.effect?.amplifyPieWithShield);
      const pieBonus = self.pie > 0 ? (hasPptAmp ? 0.4 * self.pie : 0.2 * self.pie) : 0;
      const puaPenalty = self.pua > 0 ? 0.25 : 0;
      const otMult = isOvertime ? 1.5 : 1.0;
      const speedMult = Math.max(0.4, (1 + pieBonus - puaPenalty) * otMult);

      for (const actor of self.actors) {
        actor.timer += dt * speedMult;
        if (actor.timer >= actor.baseCd) {
          const eCost = actor.def.energyCost || 0;
          if (self.energy < eCost) {
            // Out of energy: stall slightly
            actor.timer = actor.baseCd * 0.75;
            continue;
          }
          actor.timer -= actor.baseCd;
          self.energy -= eCost;
          actor.triggers += 1;

          const eff = actor.def.effect || {};
          const dmg = (eff.dmg || 0) + actor.sock.flatDmg;
          const rawShield = (eff.shield || 0) + actor.sock.flatShield;
          const shield = rawShield > 0 ? Math.round(rawShield * self.shieldMult) : 0;

          if (shield > 0) {
            self.shield += shield;
            actor.shieldGiven += shield;
          }
          if (dmg > 0) {
            const dealt = applyDamage(foe, dmg, logs, t, actor.name, rng);
            actor.dmgDealt += dealt;
          }
          if (eff.poison) {
            foe.poison += eff.poison;
          }
          if (eff.pua) {
            const resisted = foe.actors.some((a) => a.sock.resistPua) && rng() < 0.35;
            if (!resisted) foe.pua = Math.min(5, foe.pua + 2.5);
          }
          if (eff.energyGain) {
            self.energy = Math.min(self.maxEnergy, self.energy + eff.energyGain);
          }
          if (eff.slack) {
            self.slack += eff.slack;
          }
          if (eff.pieBuff) {
            self.pie = Math.min(3, self.pie + eff.pieBuff);
            self.pieTimer = 4.5;
          }
          if (eff.reflectPoison && self.poison > 0) {
            const moved = Math.min(self.poison, eff.reflectPoison);
            self.poison -= moved;
            foe.poison += moved;
            logs.push({ t, type: "skill", text: `🍳 [${self.name}] ${actor.name} 把 ${moved} 层黑锅甩给了对方！` });
          }
          if (eff.stealBuff && (foe.pie > 0 || foe.slack > 0)) {
            if (foe.pie > 0) {
              foe.pie -= 1;
              self.pie = Math.min(3, self.pie + 1);
              self.pieTimer = 4.0;
            } else if (foe.slack > 0) {
              foe.slack -= 1;
              self.slack += 1;
            }
          }
          if (eff.cleanseEnemyBuff) {
            foe.pie = 0;
            foe.slack = Math.max(0, foe.slack - 1);
          }
          if (eff.starHaste && actor.neighborUids.length > 0) {
            for (const nUid of actor.neighborUids) {
              const targetActor = self.actors.find((a) => a.uid === nUid);
              if (targetActor) {
                targetActor.timer = Math.min(targetActor.baseCd, targetActor.timer + targetActor.baseCd * eff.starHaste);
              }
            }
          }
          if (actor.sock.slackChance > 0 && rng() < actor.sock.slackChance) {
            self.slack += 1;
          }

          if (dmg > 0 || shield > 0 || eff.poison) {
            logs.push({
              t,
              type: "action",
              side: self === player ? "player" : "enemy",
              actorUid: actor.uid,
              text: `${self === player ? "🔵" : "🔴"} ${actor.name}：${dmg ? `内耗-${dmg} ` : ""}${shield ? `护盾+${shield} ` : ""}${eff.poison ? `黑锅+${eff.poison}` : ""}`,
            });
          }
        }
      }
    }

    pushFrame(t);
  }

  const win = player.hp > 0 && (enemy.hp <= 0 || player.hp >= enemy.hp);
  const mvpStats = player.actors
    .map((a) => ({
      uid: a.uid,
      itemId: a.itemId,
      name: a.name,
      dmgDealt: a.dmgDealt,
      shieldGiven: a.shieldGiven,
      triggers: a.triggers,
      score: a.dmgDealt + a.shieldGiven,
    }))
    .sort((a, b) => b.score - a.score);

  return {
    win,
    duration: t,
    playerHpLeft: Math.ceil(player.hp),
    enemyHpLeft: Math.ceil(enemy.hp),
    mvpStats,
    frames,
    logs: logs.slice(0, 60),
  };
}
