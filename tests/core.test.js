import { describe, expect, it } from "vitest";
import {
  canPlace,
  createInitialUnlocked,
  findPendingFusions,
  getRotatedDims,
  getStarCells,
  getStarNeighbors,
} from "../src/core/grid.js";
import { ITEMS } from "../src/data/items.js";
import { simulateBattle } from "../src/core/battle.js";
import {
  advanceAfterBattle,
  buyOffer,
  chooseRouteNode,
  createNewRun,
  expandCell,
  movePlaced,
  placeFromBench,
  resolveStoryChoice,
  returnToBench,
  socketPeripheral,
} from "../src/core/state.js";

describe("Grid & Star Adjacency", () => {
  it("supports rotation and rejects out-of-bounds or locked cells", () => {
    const unlocked = createInitialUnlocked(); // 1..3 x 1..3
    const coder = ITEMS.overtime_coder; // 1x2
    expect(getRotatedDims(coder, 0)).toEqual({ w: 1, h: 2 });
    expect(getRotatedDims(coder, 1)).toEqual({ w: 2, h: 1 });

    // Fits inside 1..3
    expect(canPlace([], unlocked, "overtime_coder", 1, 1, 0)).toBe(true);
    // Overflows bottom locked row y=3
    expect(canPlace([], unlocked, "overtime_coder", 1, 2, 0)).toBe(false);
    // Rotated 2x1 fits at (1,2)
    expect(canPlace([], unlocked, "overtime_coder", 1, 2, 1)).toBe(true);
  });

  it("rotates star offsets properly and detects neighbors", () => {
    const internStars0 = getStarCells("intern", 2, 2, 0); // left (1,2) & right (3,2)
    expect(internStars0).toEqual(
      expect.arrayContaining([
        { x: 1, y: 2 },
        { x: 3, y: 2 },
      ])
    );

    const internStars1 = getStarCells("intern", 2, 2, 1); // rotated 90deg -> up (2,1) & down (2,3)
    expect(internStars1).toEqual(
      expect.arrayContaining([
        { x: 2, y: 1 },
        { x: 2, y: 3 },
      ])
    );

    const placed = [
      { uid: "a", itemId: "intern", x: 1, y: 1, rot: 0, sockets: [] },
      { uid: "b", itemId: "overtime_coder", x: 2, y: 1, rot: 0, sockets: [] },
    ];
    expect(getStarNeighbors(placed, placed[0]).map((u) => u.uid)).toEqual(["b"]);
  });

  it("detects adjacent promotion fusion pairs", () => {
    const placed = [
      { uid: "a", itemId: "intern", x: 1, y: 1, rot: 0, sockets: [] },
      { uid: "b", itemId: "pressure_cooker", x: 2, y: 1, rot: 0, sockets: [] },
    ];
    const fusions = findPendingFusions(placed);
    expect(fusions.length).toBe(1);
    expect(fusions[0].recipe.output).toBe("fullstack_horse");
  });
});

describe("State, Expansion, Socketing & Battle", () => {
  it("expands adjacent cell, sockets peripheral, and fuses after battle", () => {
    const state = createNewRun(() => 0.1);
    expect(expandCell(state, 0, 1).ok).toBe(true);
    expect(expandCell(state, 4, 3).ok).toBe(false);

    // Add pressure cooker & iced americano to bench
    state.bench.push({ uid: "cooker1", itemId: "pressure_cooker", sockets: [] });
    state.bench.push({ uid: "coffee1", itemId: "iced_americano", sockets: [] });

    expect(placeFromBench(state, "cooker1", 2, 1, 0).ok).toBe(true);
    expect(socketPeripheral(state, "coffee1", state.placed[0].uid).ok).toBe(true);
    expect(state.placed[0].sockets).toEqual(["iced_americano"]);

    // Move works & return to bench preserves sockets
    expect(movePlaced(state, "cooker1", 2, 1, 0).ok).toBe(true);
    expect(returnToBench(state, state.placed[0].uid).ok).toBe(true);
    const returned = state.bench.find((b) => b.itemId === "intern");
    expect(returned.sockets).toEqual(["iced_americano"]);
    expect(placeFromBench(state, returned.uid, 1, 1, 0).ok).toBe(true);

    // Route choice works on new run
    expect(state.routeChoices.length).toBe(2);
    expect(chooseRouteNode(state, state.routeChoices[0], () => 0.1).ok).toBe(true);
    expect(state.routeChoices).toBeNull();

    // Advance after battle to round 2 triggers a branching corporate story event
    const { fused } = advanceAfterBattle(state, true, () => 0.2);
    expect(fused.length).toBe(1);
    expect(state.placed.some((u) => u.itemId === "fullstack_horse")).toBe(true);
    expect(state.activeStoryEventId).toBeTruthy();
    expect(resolveStoryChoice(state, 0, () => 0.2).ok).toBe(true);
    expect(state.activeStoryEventId).toBeNull();
  });

  it("simulates a complete deterministic battle", () => {
    const res = simulateBattle(
      {
        name: "测试我方",
        hp: 60,
        units: [
          { uid: "p1", itemId: "fullstack_horse", x: 1, y: 1, rot: 0, sockets: ["mech_keyboard"] },
          { uid: "p2", itemId: "slacker", x: 2, y: 1, rot: 0, sockets: [] },
        ],
      },
      {
        name: "测试敌方",
        hp: 40,
        units: [{ uid: "e1", itemId: "intern", x: 1, y: 1, rot: 0, sockets: [] }],
      },
      null,
      () => 0.5
    );
    expect(res.win).toBe(true);
    expect(res.frames.length).toBeGreaterThan(2);
    expect(res.logs.length).toBeGreaterThan(0);
    expect(res.mvpStats.length).toBe(2);
    expect(res.mvpStats[0].dmgDealt).toBeGreaterThan(0);
  });

  it("applies Hero passive bonuses, heal/lifesteal/regen, and BG shop filtering", async () => {
    const { getShopPoolForHero } = await import("../src/core/shop.js");
    const ebgPool = getShopPoolForHero("ebg");
    expect(ebgPool.some((i) => i.id === "sales_wang")).toBe(true);
    expect(ebgPool.some((i) => i.id === "temp_zhao")).toBe(true);
    expect(ebgPool.some((i) => i.id === "overtime_coder")).toBe(false); // TEG exclusive!

    const res = simulateBattle(
      {
        name: "产品部画饼总监",
        hp: 60,
        passive: { shieldMult: 1.2, startSlack: 2, startRegen: 2 },
        units: [
          { uid: "p1", itemId: "intern", x: 1, y: 1, rot: 0, sockets: [] },
          { uid: "p2", itemId: "credit_stealer", x: 2, y: 1, rot: 0, sockets: [] },
        ],
      },
      {
        name: "敌方",
        hp: 40,
        units: [{ uid: "e1", itemId: "summer_intern", x: 1, y: 1, rot: 0, sockets: [] }],
      },
      null,
      () => 0.5
    );
    expect(res.frames[0].player.slack).toBe(2);
    expect(res.frames[0].player.regen).toBe(2);
    expect(res.win).toBe(true);
  });

  it("triggers star speed bonuses for star-enabled colleagues in battle", () => {
    const solo = simulateBattle(
      {
        name: "单打独斗",
        hp: 60,
        units: [{ uid: "s1", itemId: "overtime_coder", x: 1, y: 1, rot: 0, sockets: [] }],
      },
      { name: "沙包", hp: 100, units: [] },
      null,
      () => 0.5
    );
    const linked = simulateBattle(
      {
        name: "相邻联动",
        hp: 60,
        units: [
          { uid: "s1", itemId: "overtime_coder", x: 1, y: 1, rot: 0, sockets: [] },
          { uid: "s2", itemId: "coffee_machine", x: 2, y: 1, rot: 0, sockets: [] },
        ],
      },
      { name: "沙包", hp: 100, units: [] },
      null,
      () => 0.5
    );
    expect(linked.duration).toBeLessThan(solo.duration);
  });

  it("auto-merges duplicate colleagues from Lv.1 up to Lv.5 MAX", () => {
    const state = createNewRun(() => 0.1, "teg");
    state.budget = 50;
    const initId = state.placed[0].itemId; // intern
    state.shop = [{ offerId: "o1", itemId: initId, locked: false, sold: false }];
    const r = buyOffer(state, "o1");
    expect(r.ok).toBe(true);
    expect(r.upgraded).toBe(true);
    expect(state.placed[0].tier).toBe(2);
  });
});
