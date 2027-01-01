// P3 Playable Department Managers (Heroes) with unique passives

export const HEROES = [
  {
    id: "tech_lead",
    name: "技术部卷王主管",
    tag: "内卷流",
    art: "overtime_coder",
    hp: 60,
    budget: 10,
    lives: 3,
    startUnit: "intern",
    passive: { maxEnergyBonus: 6, energyRegenBonus: 0.6 },
    desc: "发量精力上限 +6，每秒额外恢复 +0.6 精力，驾驭高频卷王毫无压力。",
  },
  {
    id: "product_dir",
    name: "产品部画饼总监",
    tag: "画饼流",
    art: "pie_director",
    hp: 60,
    budget: 13,
    lives: 3,
    startUnit: "intern",
    passive: { shieldMult: 1.2 },
    desc: "开局多领 +3 部门预算，战斗中我方获得的所有业绩护盾额外 +20%。",
  },
  {
    id: "admin_slacker",
    name: "行政部摸鱼大王",
    tag: "摸鱼流",
    art: "slacker",
    hp: 75,
    budget: 10,
    lives: 4,
    startUnit: "slacker",
    passive: { startSlack: 2 },
    desc: "初始心态值(HP) +15、容错警告 +1（4颗心），每场战斗开局自带 2 层「摸鱼」。",
  },
];

export function getHeroById(id) {
  return HEROES.find((h) => h.id === id) || HEROES[0];
}
