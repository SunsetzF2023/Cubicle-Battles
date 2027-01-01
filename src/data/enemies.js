// Enemy department presets & every-3-round Office Events

export const EVENTS = [
  {
    id: "team_building",
    name: "突发团建",
    desc: "部门强制聚餐！本回合双方最大心态值 +20%。",
    hpMult: 1.2,
    delayStart: 0,
  },
  {
    id: "cost_cut",
    name: "降本增效",
    desc: "公司削减开支！所有同事 CD 加快 10%，但初始发量精力 -3。",
    cdMult: 0.9,
    energyDelta: -3,
  },
  {
    id: "client_change",
    name: "甲方改需求",
    desc: "需求全盘推翻！开局前 3 秒双方同事无法读条，只能靠被动撑住。",
    delayStart: 3.0,
  },
];

export function getEnemyForRound(round) {
  const presets = [
    {
      name: "隔壁行政实习组",
      hp: 45,
      units: [
        { itemId: "intern", x: 1, y: 1, rot: 0, sockets: [] },
        { itemId: "slacker", x: 2, y: 1, rot: 0, sockets: [] },
      ],
    },
    {
      name: "测试背锅小分队",
      hp: 65,
      units: [
        { itemId: "intern", x: 1, y: 1, rot: 0, sockets: ["iced_americano"] },
        { itemId: "pressure_cooker", x: 2, y: 1, rot: 0, sockets: [] },
        { itemId: "slacker", x: 1, y: 2, rot: 0, sockets: [] },
      ],
    },
    {
      name: "前端内卷攻坚组",
      hp: 85,
      units: [
        { itemId: "overtime_coder", x: 1, y: 1, rot: 0, sockets: ["mech_keyboard"] },
        { itemId: "intern", x: 2, y: 1, rot: 0, sockets: [] },
        { itemId: "gossip", x: 2, y: 2, rot: 0, sockets: [] },
      ],
    },
    {
      name: "太极产品协调部",
      hp: 110,
      units: [
        { itemId: "taichi_master", x: 1, y: 1, rot: 0, sockets: ["noise_canceling"] },
        { itemId: "overtime_coder", x: 3, y: 1, rot: 0, sockets: ["iced_americano"] },
        { itemId: "slacker", x: 1, y: 2, rot: 0, sockets: [] },
      ],
    },
    {
      name: "画饼战略委员会",
      hp: 140,
      units: [
        { itemId: "pie_director", x: 1, y: 1, rot: 0, sockets: ["ergonomic_chair"] },
        { itemId: "overtime_coder", x: 3, y: 1, rot: 0, sockets: ["mech_keyboard", "iced_americano"] },
        { itemId: "intern", x: 3, y: 3, rot: 0, sockets: [] },
      ],
    },
  ];

  const idx = Math.min(round - 1, presets.length - 1);
  const base = presets[idx];
  const scale = round > presets.length ? 1 + (round - presets.length) * 0.22 : 1;
  return {
    name: round > presets.length ? `卷王总部门 (第${round}关)` : base.name,
    hp: Math.round(base.hp * scale),
    units: base.units.map((u, i) => ({ ...u, uid: `e_${round}_${i}` })),
  };
}
