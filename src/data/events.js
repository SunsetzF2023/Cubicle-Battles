// Open-world branching Corporate Crisis Events, Company Policies (Global Passives), and Multiple Endings

export const POLICIES = {
  wolf_culture: {
    id: "wolf_culture",
    name: "狼性文化",
    tag: "全体提速",
    desc: "我方所有上阵同事的技能冷却时间 (CD) 缩短 12%。",
    mod: { cdMult: 0.88 },
  },
  solo_carry: {
    id: "solo_carry",
    name: "单核大牛",
    tag: "孤勇爆发",
    desc: "若我方仅上阵 1 位输出型同事，其造成的所有内耗伤害翻倍 (+100%)！",
    mod: { soloDmgMult: 2.0 },
  },
  golden_parachute: {
    id: "golden_parachute",
    name: "金色降落伞",
    tag: "绝境保命",
    desc: "我方心态值 (HP) 首次低于 50% 时，立刻获得 30% 最大心态值的业绩护盾！",
    mod: { emergencyShieldPct: 0.3 },
  },
  paid_wellness: {
    id: "paid_wellness",
    name: "带薪养生条例",
    tag: "治疗转盾",
    desc: "战斗中我方每次获得治疗或吸血时，同步获得 4 点业绩护盾。",
    mod: { healToShield: 4 },
  },
  last_place_out: {
    id: "last_place_out",
    name: "末位淘汰制",
    tag: "压力爆发",
    desc: "我方所有同事每次造成内耗伤害额外 +3，且开局获得 1 层「画饼」。",
    mod: { flatDmg: 3, startPie: 1 },
  },
  vampire_kpi: {
    id: "vampire_kpi",
    name: "全员抢功制度",
    tag: "全局吸血",
    desc: "我方所有输出型同事获得 25%「吸血」（造成内耗同步回复心态值）。",
    mod: { globalLifesteal: 0.25 },
  },
};

export const STORY_EVENTS = [
  {
    id: "hacker_attack",
    title: "午夜勒索病毒 · 集团遭黑客入侵",
    tag: "突发危机",
    art: "overtime_coder",
    story:
      "凌晨两点，集团内网突然弹出骷髅头勒索窗口，核心数据危在旦夕！信息安全部紧急拉响全员警报并开展全集团漏洞大排查，却意外顺藤摸瓜查出了内部黑料与商业间谍的蛛丝马迹……",
    choices: [
      {
        label: "呼叫运维部连夜筑墙救火",
        hint: "消耗 2 预算 → 获得专属卡【运维部 · 删库防线哥】+ 合规 +2",
        apply(state, _rng, nextUid) {
          state.budget = Math.max(0, state.budget - 2);
          state.bench.push({ uid: nextUid("ev"), itemId: "ops_guardian", sockets: [] });
          state.traits.compliance += 2;
          return "运维部连夜保住核心库！【删库防线哥】已加入候补席！";
        },
      },
      {
        label: "借机联合道德审查委抓商业间谍",
        hint: "心态 -8 → 查获黑钱 +5 预算 + 专属卡【廉政监察员】+ 权谋 +2",
        apply(state, _rng, nextUid) {
          state.hp = Math.max(30, state.hp - 8);
          state.budget += 5;
          state.bench.push({ uid: nextUid("ev"), itemId: "ethics_auditor", sockets: [] });
          state.traits.scheming += 2;
          state.flags.caughtSpy = true;
          return "当场抓获商业间谍！没收 +5 预算，【廉政监察员】加入候补席！";
        },
      },
      {
        label: "甩锅给外包并偷偷掩盖漏洞",
        hint: "白赚 +4 预算 + 制度【金色降落伞】，但埋下审计隐患…",
        apply(state) {
          state.budget += 4;
          if (!state.policies.includes("golden_parachute")) state.policies.push("golden_parachute");
          state.flags.hidVulnerability = true;
          state.traits.slacking += 2;
          return "暂时糊弄过去了！获得 +4 预算与制度【金色降落伞】（隐患已埋下）";
        },
      },
    ],
  },
  {
    id: "ceo_secret_visit",
    title: "总裁办深夜密电 · 董事长微服私访",
    tag: "高层博弈",
    art: "pie_director",
    story:
      "董事长听说五大事业群斗得不可开交，特意派总裁办大秘下来暗访摸底。谁能抓住这次露脸机会，就能拿到集团核心隐藏资源。",
    choices: [
      {
        label: "重金招待并汇报宏伟蓝图",
        hint: "消耗 3 预算 → 获得专属卡【总裁办 · 董事长大秘】+ 正统 +2",
        apply(state, _rng, nextUid) {
          state.budget = Math.max(0, state.budget - 3);
          state.bench.push({ uid: nextUid("ev"), itemId: "ceo_secretary", sockets: [] });
          state.traits.reputation += 2;
          return "董事长大秘频频点头！【董事长大秘】已加入候补席！";
        },
      },
      {
        label: "私下递交竞争事业群的黑料",
        hint: "免费获得专属卡【HR · 约谈劝退师】+ 权谋 +2",
        apply(state, _rng, nextUid) {
          state.bench.push({ uid: nextUid("ev"), itemId: "hr_terminator", sockets: [] });
          state.traits.scheming += 2;
          return "黑料直达天听！【HR 约谈劝退师】派驻到你的候补席！";
        },
      },
      {
        label: "全员装病休假、低调避风头",
        hint: "心态值 +14 + 制度【带薪养生条例】+ 摸鱼 +2",
        apply(state) {
          state.hp = Math.min(150, state.hp + 14);
          if (!state.policies.includes("paid_wellness")) state.policies.push("paid_wellness");
          state.traits.slacking += 2;
          return "避开风口浪尖！心态值 +14，激活制度【带薪养生条例】！";
        },
      },
    ],
  },
  {
    id: "crisis_315",
    title: "315 客诉海啸 · 集团冲上全网热搜",
    tag: "公关危机",
    art: "gossip",
    story:
      "集团王牌业务突然被曝光隐性条款，客服热线瞬间被打爆，股价开始剧烈波动，你必须在 10 分钟内拍板应对方案！",
    choices: [
      {
        label: "调动客户支援部连夜诚恳灭火",
        hint: "获得专属卡【客户支援 · 危机灭火侠】+ 正统 +2",
        apply(state, _rng, nextUid) {
          state.bench.push({ uid: nextUid("ev"), itemId: "support_hero", sockets: [] });
          state.traits.reputation += 2;
          return "舆情奇迹般反转！【危机灭火侠】已加入候补席！";
        },
      },
      {
        label: "借机推行高压绩效整改",
        hint: "获得制度【狼性文化】+ 专属卡【秘书部 · 日程总控官】",
        apply(state, _rng, nextUid) {
          if (!state.policies.includes("wolf_culture")) state.policies.push("wolf_culture");
          state.bench.push({ uid: nextUid("ev"), itemId: "exec_assistant", sockets: [] });
          state.traits.compliance += 1;
          return "全员进入战备状态！获得【狼性文化】与【日程总控官】！";
        },
      },
      {
        label: "发大额优惠券花钱消灾",
        hint: "获得制度【全员抢功制度】+ 预算 +3",
        apply(state) {
          state.budget += 3;
          if (!state.policies.includes("vampire_kpi")) state.policies.push("vampire_kpi");
          state.traits.scheming += 1;
          return "热搜迅速撤下！预算 +3，激活制度【全员抢功制度】！";
        },
      },
    ],
  },
  {
    id: "audit_backlash",
    title: "连锁危机 · 审计风暴突然反噬！",
    tag: "因果报应",
    art: "hrbp",
    chainOnly: true,
    story:
      "你还记得之前偷偷掩盖的黑客漏洞吗？第三方审计机构今天突击进驻你的事业群，全员人心惶惶！",
    choices: [
      {
        label: "主动认错并立下军令状",
        hint: "扣除 3 预算，但换来制度【末位淘汰制】+ 正统 +2",
        apply(state) {
          state.budget = Math.max(0, state.budget - 3);
          if (!state.policies.includes("last_place_out")) state.policies.push("last_place_out");
          state.flags.hidVulnerability = false;
          state.traits.compliance += 2;
          return "破财消灾！激活强力制度【末位淘汰制】！";
        },
      },
      {
        label: "破罐破摔，提拔核心孤勇者顶雷",
        hint: "心态 -6 → 获得制度【单核大牛】+ 预算 +4",
        apply(state) {
          state.hp = Math.max(30, state.hp - 6);
          state.budget += 4;
          if (!state.policies.includes("solo_carry")) state.policies.push("solo_carry");
          state.flags.hidVulnerability = false;
          state.traits.scheming += 2;
          return "绝地反击！获得 +4 预算与制度【单核大牛】！";
        },
      },
    ],
  },
];

export function pickStoryEvent(state, rng = Math.random) {
  if (state.flags?.hidVulnerability && !state.seenEvents.includes("audit_backlash")) {
    return STORY_EVENTS.find((e) => e.id === "audit_backlash");
  }
  const pool = STORY_EVENTS.filter((e) => !e.chainOnly && !state.seenEvents.includes(e.id));
  if (pool.length === 0) return null;
  return pool[Math.floor(rng() * pool.length)];
}

export function resolveEnding(state) {
  if (state.lives <= 0) {
    return {
      title: "体面毕业 · 另谋高就",
      desc: "你的事业群在激烈内斗中心态崩盘，不过你带着丰厚 N+1 赔偿开启了新人生。",
    };
  }
  const t = state.traits || { reputation: 0, scheming: 0, compliance: 0, slacking: 0 };
  const entries = [
    {
      k: "reputation",
      v: t.reputation,
      title: "正统继承人 · 众望所归",
      desc: "你凭借稳健业绩与极佳口碑赢得董事会全票通过，正式接任集团新任董事长！",
    },
    {
      k: "scheming",
      v: t.scheming,
      title: "暗黑权谋董事 · 幕后操盘手",
      desc: "你靠抓间谍、递黑料与资本运作横扫对手，令整个集团既敬畏又胆寒。",
    },
    {
      k: "compliance",
      v: t.compliance,
      title: "铁腕合规掌门 · 集团守护神",
      desc: "你堵住所有安全漏洞、肃清内部蛀虫，带领集团市值再创新高！",
    },
    {
      k: "slacking",
      v: t.slacking,
      title: "摸鱼隐士董事 · 躺赢传奇",
      desc: "你几乎没怎么亲自加班，却靠极致的摸鱼养生把其他四个卷王事业群全熬走了！",
    },
  ].sort((a, b) => b.v - a.v);

  return entries[0];
}
