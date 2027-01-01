// Pure ES6 auto-battle engine (zero DOM dependencies)
// Supports heal, lifesteal, regen, poison, PUA, slack, pie, hero passives & department synergies
import { ITEMS, getTierMult } from "../data/items.js";
import { DEPT_SYNERGIES } from "../data/heroes.js";
import { POLICIES } from "../data/events.js";
import { getStarNeighbors } from "./grid.js";

export const BASE_MAX_ENERGY = 20;
export const BASE_ENERGY_REGEN = 1.6;
export const OVERTIME_START = 24.0;

export function computeActiveSynergies(placedUnits) {
  const counts = {};
  for (const u of placedUnits) {
    const dept = ITEMS[u.itemId]?.dept;
    if (!dept || dept === "外设") continue;
    counts[dept] = (counts[dept] || 0) + 1;
  }
  return DEPT_SYNERGIES.filter((s) => (counts[s.dept] || 0) >= s.need);
}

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

function createTeamState(name, maxHp, placedUnits, event = null, passive = null, policyIds = []) {
  const synergies = computeActiveSynergies(placedUnits);
  const policies = (policyIds || []).map((id) => POLICIES[id]).filter(Boolean);
  const polCdMult = policies.reduce((m, p) => m * (p.mod.cdMult || 1), 1);
  const polFlatDmg = policies.reduce((s, p) => s + (p.mod.flatDmg || 0), 0);
  const polStartPie = policies.reduce((s, p) => s + (p.mod.startPie || 0), 0);
  const polLifesteal = policies.reduce((s, p) => s + (p.mod.globalLifesteal || 0), 0);
  const polHealToShield = policies.reduce((s, p) => s + (p.mod.healToShield || 0), 0);
  const polEmergencyPct = policies.reduce((s, p) => s + (p.mod.emergencyShieldPct || 0), 0);
  const hasSoloPolicy = policies.some((p) => p.mod.soloDmgMult);

  const synFlatDmg = synergies.reduce((sum, s) => sum + (s.bonus.flatDmgAll || 0), 0);
  const synCdMult = synergies.reduce((m, s) => m * (s.bonus.cdMultAll || 1), 1);
  const synShieldAdd = synergies.reduce((sum, s) => sum + (s.bonus.shieldMultAdd || 0), 0);
  const synStartRegen = synergies.reduce((sum, s) => sum + (s.bonus.startRegen || 0), 0);
  const synStartSlack = synergies.reduce((sum, s) => sum + (s.bonus.startSlack || 0), 0);
  const synStartPie = synergies.reduce((sum, s) => sum + (s.bonus.startPie || 0), 0);
  const synEnemyPoison = synergies.reduce((sum, s) => sum + (s.bonus.enemyStartPoison || 0), 0);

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

    let cdMult = sock.cdMult * (event?.cdMult || 1) * synCdMult * polCdMult;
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
      tier: u.tier || 1,
      tierMult: getTierMult(u.tier || 1),
      timer: 0,
      triggers: 0,
      dmgDealt: 0,
      shieldGiven: 0,
      healed: 0,
      bonusDmg: 0,
      neighborCount: neighbors.length,
    };
  });

  const dmgActorCount = actors.filter((a) => (a.def.effect?.dmg || 0) > 0).length;
  const soloDmgMult = hasSoloPolicy && dmgActorCount === 1 ? 2.0 : 1.0;
  const startPie = (passive?.startPie || 0) + synStartPie + polStartPie;

  return {
    name,
    hp: finalHp,
    maxHp: finalHp,
    shield: 0,
    shieldMult: (passive?.shieldMult || 1) + synShieldAdd,
    healMult: passive?.healMult || 1,
    flatDmgBonus: synFlatDmg + polFlatDmg,
    soloDmgMult,
    globalLifesteal: polLifesteal,
    healToShield: polHealToShield,
    emergencyShieldPct: polEmergencyPct,
    emergencyTriggered: false,
    enemyStartPoison: (passive?.enemyStartPoison || 0) + synEnemyPoison,
    energy: startEnergy,
    maxEnergy,
    energyRegen: BASE_ENERGY_REGEN + extraRegen,
    poison: 0,
    regen: (passive?.startRegen || 0) + synStartRegen,
    pua: 0,
    slack: (passive?.startSlack || 0) + synStartSlack,
    pie: startPie,
    pieTimer: startPie > 0 ? 5.0 : 0,
    secondTick: 0,
    synergies,
    actors,
  };
}

function applyDamage(target, amount, logs, time, sourceName) {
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
    if (
      target.emergencyShieldPct > 0 &&
      !target.emergencyTriggered &&
      target.hp > 0 &&
      target.hp <= target.maxHp * 0.5
    ) {
      target.emergencyTriggered = true;
      const emShield = Math.round(target.maxHp * target.emergencyShieldPct);
      target.shield += emShield;
      logs.push({ t: time, type: "skill", text: `[${target.name}] 触发【金色降落伞】，获得 ${emShield} 点紧急护盾！` });
    }
  }
  return amount;
}

function applyHeal(target, amount) {
  if (amount <= 0 || target.hp <= 0) return 0;
  const finalAmt = Math.round(amount * target.healMult);
  const before = target.hp;
  target.hp = Math.min(target.maxHp, target.hp + finalAmt);
  const actual = Math.max(0, target.hp - before);
  if (actual > 0 && target.healToShield > 0) {
    target.shield += target.healToShield;
  }
  return actual;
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
    playerSide.passive || null,
    playerSide.policies || []
  );
  const enemy = createTeamState(
    enemySide.name || "敌方部门",
    enemySide.hp || 60,
    enemySide.units,
    event,
    enemySide.passive || null,
    enemySide.policies || []
  );

  // Apply opening enemy poison from passives/synergies
  if (player.enemyStartPoison > 0) enemy.poison += player.enemyStartPoison;
  if (enemy.enemyStartPoison > 0) player.poison += enemy.enemyStartPoison;

  const logs = [];
  const frames = [];
  const dt = 0.1;
  const maxTime = 45.0;
  const delayStart = event?.delayStart || 0;

  if (event) {
    logs.push({ t: 0, type: "event", text: `突发事件【${event.name}】：${event.desc}` });
  }
  if (player.synergies.length > 0) {
    logs.push({ t: 0, type: "synergy", text: `部门羁绊生效：${player.synergies.map((s) => s.label).join("、")}` });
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
        regen: player.regen,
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
        regen: enemy.regen,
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
      logs.push({ t, type: "overtime", text: "进入【996 死线时刻】！全员加速，心态持续流失！" });
    }

    for (const [self, foe] of [[player, enemy], [enemy, player]]) {
      self.energy = Math.min(self.maxEnergy, self.energy + self.energyRegen * dt);

      if (self.pua > 0) self.pua = Math.max(0, self.pua - dt);
      if (self.pieTimer > 0) {
        self.pieTimer = Math.max(0, self.pieTimer - dt);
        if (self.pieTimer === 0) self.pie = 0;
      }

      // Per-second ticks: regen (再生), poison (黑锅), overtime
      self.secondTick += dt;
      if (self.secondTick >= 1.0) {
        self.secondTick -= 1.0;
        if (self.regen > 0 && self.hp > 0) {
          applyHeal(self, self.regen);
        }
        if (self.poison > 0) {
          applyDamage(self, self.poison, logs, t, "黑锅结算");
        }
        if (isOvertime) {
          const otDmg = Math.max(2, Math.floor((t - OVERTIME_START) / 2) + 2);
          applyDamage(self, otDmg, logs, t, "996 加班消耗");
        }
      }

      if (t < delayStart || self.hp <= 0 || foe.hp <= 0) continue;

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
            actor.timer = actor.baseCd * 0.75;
            continue;
          }
          actor.timer -= actor.baseCd;
          self.energy -= eCost;
          actor.triggers += 1;

          const eff = actor.def.effect || {};
          const tm = actor.tierMult || 1;
          const nCount = actor.neighborCount || 0;
          const baseDmg =
            Math.round((eff.dmg || 0) * tm) +
            actor.sock.flatDmg +
            (actor.bonusDmg || 0) +
            (eff.starDmgPerNeighbor ? eff.starDmgPerNeighbor * nCount : 0);
          const dmg = baseDmg > 0 ? Math.round((baseDmg + self.flatDmgBonus) * self.soloDmgMult) : 0;
          const rawShield =
            Math.round((eff.shield || 0) * tm) +
            actor.sock.flatShield +
            (eff.starShieldPerNeighbor ? eff.starShieldPerNeighbor * nCount : 0);
          const shield = rawShield > 0 ? Math.round(rawShield * self.shieldMult) : 0;
          const rawHeal = Math.round((eff.heal || 0) * tm) + (eff.starHealPerNeighbor ? eff.starHealPerNeighbor * nCount : 0);
          let healedTotal = 0;

          if (shield > 0) {
            self.shield += shield;
            actor.shieldGiven += shield;
            for (const a of self.actors) {
              if (a.def.effect?.growDmgOnShield) a.bonusDmg += a.def.effect.growDmgOnShield;
            }
          }
          if (rawHeal > 0) {
            healedTotal += applyHeal(self, rawHeal);
          }
          if (dmg > 0) {
            const dealt = applyDamage(foe, dmg, logs, t, actor.name);
            actor.dmgDealt += dealt;
            const totalLs = (eff.lifesteal || 0) + self.globalLifesteal;
            if (totalLs > 0 && dealt > 0) {
              healedTotal += applyHeal(self, Math.ceil(dealt * totalLs));
            }
          }
          if (healedTotal > 0) {
            actor.healed += healedTotal;
          }
          if (eff.regen) {
            self.regen += eff.regen;
          }
          const poisonTotal =
            Math.round((eff.poison || 0) * tm) +
            (eff.starPoisonPerNeighbor && nCount > 0 ? eff.starPoisonPerNeighbor * Math.min(2, nCount) : 0);
          if (poisonTotal > 0) {
            foe.poison += poisonTotal;
          }
          if (eff.cleansePoison && self.poison > 0) {
            self.poison = Math.max(0, self.poison - eff.cleansePoison);
          }
          if (eff.pua) {
            const resisted = foe.actors.some((a) => a.sock.resistPua) && rng() < 0.35;
            if (!resisted) foe.pua = Math.min(5, foe.pua + 2.5 * eff.pua);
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

          // Neighbor reaction triggers (like Moon's Pangolin / Porcupine!)
          for (const other of self.actors) {
            if (other.uid === actor.uid) continue;
            if (!other.neighborUids.includes(actor.uid)) continue;
            const oEff = other.def.effect || {};
            if (oEff.onNeighborTriggerShield) {
              const bonusS = Math.round(oEff.onNeighborTriggerShield * self.shieldMult);
              self.shield += bonusS;
              other.shieldGiven += bonusS;
            }
            if (oEff.onNeighborTriggerCharge) {
              other.timer = Math.min(other.baseCd * 0.98, other.timer + oEff.onNeighborTriggerCharge);
            }
          }

          // Enemy trigger reaction (e.g. HR Terminator)
          for (const foeActor of foe.actors) {
            if (foeActor.def.effect?.onEnemyTriggerCharge) {
              foeActor.timer = Math.min(foeActor.baseCd * 0.98, foeActor.timer + foeActor.def.effect.onEnemyTriggerCharge);
            }
          }

          if (dmg > 0 || shield > 0 || healedTotal > 0 || poisonTotal > 0 || eff.regen) {
            logs.push({
              t,
              type: "action",
              side: self === player ? "player" : "enemy",
              actorUid: actor.uid,
              text: `${actor.name}：${dmg ? `内耗-${dmg} ` : ""}${shield ? `护盾+${shield} ` : ""}${healedTotal ? `回血+${healedTotal} ` : ""}${poisonTotal ? `黑锅+${poisonTotal} ` : ""}${eff.regen ? `再生+${eff.regen}` : ""}`.trim(),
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
      healed: a.healed,
      triggers: a.triggers,
      score: a.dmgDealt + a.shieldGiven + a.healed,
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
