import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const projectId = "default-project";

const oldSeedIds = {
  ideas: ["idea-father-letter", "idea-male-lead-identity", "idea-border-city-opening"],
  outlineNodes: [
    "outline-volume-1",
    "outline-opening",
    "outline-chapter-1",
    "outline-chapter-2",
    "outline-middle",
    "outline-ending-hook"
  ],
  characters: ["character-heroine", "character-male-lead", "character-father"],
  foreshadowings: ["hook-blank-page", "hook-male-lead-code"],
  relations: [
    "relation-outline-ch1-heroine",
    "relation-outline-ch1-father",
    "relation-outline-ch1-blank-page"
  ],
  versions: ["version-outline-ch1-manual"]
};

const ideas = [
  {
    id: "idea-title-options",
    title: "标题备选",
    content: "《夜班事务所》《异常客户服务中心》《我在异世处理鬼域》《同名者日记》《第一天上班，客户不是人》。悬疑质感优先《同名者日记》，男频爽感可选更直接标题。",
    type: "剧情",
    status: "未整理"
  },
  {
    id: "idea-long-mystery",
    title: "长期悬念",
    content: "真正的本世界陈让去哪了？外来陈让为什么会被替换过来？A 和公司是否早就知道？",
    type: "伏笔",
    status: "已加入大纲"
  },
  {
    id: "idea-opening-hook",
    title: "开局钩子",
    content: "同名、同貌、同龄、身份证、日记本、陌生房间、第一天上班。",
    type: "剧情",
    status: "已加入大纲"
  }
];

const outlineNodes = [
  {
    id: "outline-core-positioning",
    parentId: null,
    title: "核心定位",
    content: "题材：男频恐怖、成长、灵异职业、后期无限流。主角陈让原本来自唯物主义世界，醒来后被迫顶替另一个世界的陈让。前期看点是误以为整蛊，逐渐发现世界不对，被迫进入灵异工作；中后期从现实小型鬼域升级到大型鬼域、副本空间、平行世界任务。",
    nodeType: "故事背景",
    status: "已确定",
    sortOrder: 0
  },
  {
    id: "outline-logline",
    parentId: "outline-core-positioning",
    title: "一句话概括",
    content: "陈让从陌生房间醒来，被迫顶替另一个世界的自己去上班，却发现这份“解决客户问题”的工作，真正服务对象是被鬼域困住的活人和死人，而他也在一次次任务中发现，自己来到这个世界并不是意外。",
    nodeType: "主线目标",
    status: "已确定",
    sortOrder: 0
  },
  {
    id: "outline-opening-volume",
    parentId: null,
    title: "开篇大纲",
    content: "从陌生出租屋醒来到第一次夜间任务，完成世界错位、公司、A、灵异职业和主角潜力的初次展示。",
    nodeType: "卷",
    status: "待细化",
    sortOrder: 1
  },
  {
    id: "outline-opening-01-wakeup",
    parentId: "outline-opening-volume",
    title: "1. 陈让醒来",
    content: "陈让在陌生出租屋醒来，没有手机通讯录里的熟人，也没有自己熟悉的城市细节。房间里只有身份证、日记本、几件普通衣物。身份证上的人和他一模一样。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 0
  },
  {
    id: "outline-opening-02-diary",
    parentId: "outline-opening-volume",
    title: "2. 日记本交代信息",
    content: "日记写得很生活化：最近找工作、见过某个房东、和林姨有来往、收到新公司入职通知、今天第一天上班。埋下不舒服的细节：晚上不要开窗；楼道灯坏了三天，但每晚都会亮一次。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 1
  },
  {
    id: "outline-opening-03-world-shift",
    parentId: "outline-opening-volume",
    title: "3. 从整蛊到世界错位",
    content: "陈让起初怀疑剧本杀、恶作剧、绑架或诈骗。强证据包括：地图街区布局完全不同；原世界重要新闻不存在；货币、年份、城市名称有微妙差异；记忆中的号码接通陌生人；出现本不该存在的夜间异常封控区新闻。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 2
  },
  {
    id: "outline-opening-04-work",
    parentId: "outline-opening-volume",
    title: "4. 被迫上班",
    content: "陈让没有身份、没有钱、没有可信任的人，只能沿用本世界陈让的身份。日记写着今天入职，他决定去公司弄清楚对方为什么招聘“陈让”。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 3
  },
  {
    id: "outline-opening-05-company",
    parentId: "outline-opening-volume",
    title: "5. 公司初登场",
    content: "公司外表普通，可叫安平事务咨询有限公司、明昼客户服务中心、万象民事协助所。门面像低配写字楼，办公区正常，员工不多，气氛过分安静。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 4
  },
  {
    id: "outline-opening-06-a",
    parentId: "outline-opening-volume",
    title: "6. A 出场",
    content: "A 是带他的前辈，冷酷、专业、话少。她知道陈让今天来，但不表现惊讶。她说：你之前面试时表现不错，基础能力够，流程我再讲一遍。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 5
  },
  {
    id: "outline-opening-07-workflow",
    parentId: "outline-opening-volume",
    title: "7. 工作说明",
    content: "A 讲的内容听起来像居委会杂事：客户求助、现场确认、寻找问题源头、解决纠纷、必要时安抚当事人、提交报告。陈让以为是跑腿、调解、物业外包。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 6
  },
  {
    id: "outline-opening-08-daywork",
    parentId: "outline-opening-volume",
    title: "8. 白天杂活",
    content: "陈让被安排整理档案、录入客户信息、跑腿拿材料。他看到古怪档案标题：三号楼重复敲门事件、无住户房间投诉案、公交末班车乘客失踪记录、镜面污染轻度处理报告。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 7
  },
  {
    id: "outline-opening-09-night-job",
    parentId: "outline-opening-volume",
    title: "9. 夜晚来活",
    content: "快晚上时，A 说有活了。陈让不满第一天就夜班，觉得公司压榨新人。A 报了夜间补贴和任务奖金，陈让沉默，觉得也不是不能接受。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 8
  },
  {
    id: "outline-opening-10-first-task",
    parentId: "outline-opening-volume",
    title: "10. 第一次任务",
    content: "地点从小场景开始，重点让陈让第一次真正看见鬼。建议采用物流仓库里的第三个盘点员。",
    nodeType: "章节",
    status: "待细化",
    sortOrder: 9
  },
  {
    id: "outline-first-event",
    parentId: null,
    title: "第一次灵异事件：仓库里的第三个盘点员",
    content: "客户是一家小物流仓库。夜班盘点总是多出一份记录，监控里货架间出现穿旧制服的人影。表面目标是查明异常，真实目标是找到鬼域源头，解除仓库夜间封闭。",
    nodeType: "事件",
    status: "待细化",
    sortOrder: 2
  },
  {
    id: "outline-first-event-progress",
    parentId: "outline-first-event",
    title: "事件推进",
    content: "陈让起初看不到异常，只觉得仓库阴冷。A 让他不要离开三步。灯一排排熄灭，门从里面打不开。陈让听见货架后有人点货，其他普通人听不到，说明他有特殊感知。",
    nodeType: "事件",
    status: "待细化",
    sortOrder: 0
  },
  {
    id: "outline-first-event-truth",
    parentId: "outline-first-event",
    title: "事件真相与解决",
    content: "线索指向几年前一个夜班员工被压死在货架下，公司隐瞒事故，把工牌和盘点册塞进废弃箱。鬼不是单纯杀人，而是重复盘点最后一批货。陈让冒险进入货架深处，把旧工牌交给鬼影，第一次触碰鬼物。",
    nodeType: "事件",
    status: "待细化",
    sortOrder: 1
  },
  {
    id: "outline-worldbuilding",
    parentId: null,
    title: "世界观设定",
    content: "世界表面和现实差不多，暗处存在异常事件。鬼是死亡、执念、规则、地点污染结合后的产物；鬼域是鬼影响现实形成的封闭区域；灵力者能看见、触碰、抵抗鬼物；公司表面民事服务，实际承接异常委托。",
    nodeType: "故事背景",
    status: "已确定",
    sortOrder: 3
  },
  {
    id: "outline-rules",
    parentId: "outline-worldbuilding",
    title: "恐怖规则",
    content: "每个鬼域都有自己的规则：听见三次敲门不能回应；电梯只在负一层开门时是真实出口；镜子里的人比你慢半拍说明它已经注意到你；档案上的名字被划掉，现实中这个人也会被遗忘。",
    nodeType: "冲突",
    status: "已确定",
    sortOrder: 0
  },
  {
    id: "outline-growth",
    parentId: null,
    title: "主角成长线",
    content: "第一阶段普通人求生；第二阶段新人处理员；第三阶段独立执行者；第四阶段规则破解者；第五阶段跨界任务者；第六阶段真相追索者。",
    nodeType: "主线目标",
    status: "已确定",
    sortOrder: 4
  },
  {
    id: "outline-volumes",
    parentId: null,
    title: "中长篇卷纲",
    content: "从陌生房间开始，经夜班新人、消失的陈让、城市鬼域、无限门、平行世界任务、替身真相，最终进入源头。",
    nodeType: "卷",
    status: "待细化",
    sortOrder: 5
  },
  ...[
    ["outline-volume-01", "第一卷：陌生房间", "陈让醒来，顶替身份，入职公司，完成第一次仓库任务。卷末发现入职档案早在一个月前就被公司盖章，而那时他还在原世界。"],
    ["outline-volume-02", "第二卷：夜班新人", "多个小型任务串联：出租屋、公交车、学校旧楼、医院太平间。陈让逐渐掌握规则，也发现 A 似乎在观察他。卷末出现第一次重大伤亡。"],
    ["outline-volume-03", "第三卷：消失的陈让", "陈让调查本世界自己的过去，发现日记缺页。缺页内容和某个大型鬼域有关，他开始怀疑自己是被另一个陈让主动换来的。"],
    ["outline-volume-04", "第四卷：城市鬼域", "异常扩大，整片街区被拖入鬼域。公司、官方、民间组织同时入局。陈让第一次独立带队。"],
    ["outline-volume-05", "第五卷：无限门", "任务形态升级，鬼域通向独立空间。副本包括永远上晚自习的学校、只有末班车能离开的城市、每天重复婚礼的小镇。"],
    ["outline-volume-06", "第六卷：平行世界任务", "陈让发现某些任务地点不是幻境，而是真实平行世界残片。每个世界都有一个陈让的痕迹。"],
    ["outline-volume-07", "第七卷：替身真相", "A、公司、原本陈让的秘密集中爆发。陈让不是单纯穿越，而是被某种规则选中的可替代者。"],
    ["outline-volume-08", "第八卷：源头", "最终鬼域和世界错位有关。陈让要决定这些世界如何继续存在。他可以回原世界，但代价是本世界某些人会消失。"]
  ].map(([id, title, content], index) => ({
    id,
    parentId: "outline-volumes",
    title,
    content,
    nodeType: "卷",
    status: "待细化",
    sortOrder: index
  })),
  {
    id: "outline-main-mysteries",
    parentId: null,
    title: "主线悬念设计",
    content: "为什么两个世界都有陈让？本世界陈让到底死了、失踪了，还是主动逃走了？A 是否见过真正的本世界陈让？公司招聘陈让是巧合还是安排？日记本是不是写给外来陈让看的？鬼域为什么越来越大？平行世界中的陈让们是否都经历过类似替换？陈让的能力到底是灵力，还是跨世界身份带来的异常权限？",
    nodeType: "冲突",
    status: "已确定",
    sortOrder: 6
  }
];

const characters = [
  {
    id: "character-chen-rang",
    name: "陈让",
    identity: "外来者 / 新人处理员",
    goal: "活下来，弄清替换真相，并逐渐承担处理异常的责任。",
    secret: "他可能拥有跨世界身份带来的异常权限。",
    personality: "谨慎、吐槽、现实，初期只想活命和赚钱。",
    status: "核心角色"
  },
  {
    id: "character-a",
    name: "A",
    identity: "冷酷女前辈 / 公司王牌",
    goal: "带陈让完成任务，同时观察他是否与本世界陈让不同。",
    secret: "可能见过真正的本世界陈让，也可能是失败任务幸存者。",
    personality: "冷酷、专业、话少，情绪克制。",
    status: "核心角色"
  },
  {
    id: "character-original-chen-rang",
    name: "本世界陈让",
    identity: "长期悬念人物",
    goal: "未知。可能主动留下日记，也可能只留下让外来陈让活下去的信息。",
    secret: "可能不是普通人，可能主动参与替换。",
    personality: "未知",
    status: "核心角色"
  },
  {
    id: "character-company-head",
    name: "公司负责人",
    identity: "温和但危险的知情者",
    goal: "维持公司运转和异常委托体系。",
    secret: "知道很多却不说全。",
    personality: "温和、克制、危险。",
    status: "核心角色"
  },
  {
    id: "character-intel",
    name: "情报型同事",
    identity: "档案和城市异常历史负责人",
    goal: "提供任务情报和历史记录。",
    secret: "",
    personality: "谨慎、信息敏感。",
    status: "可用"
  },
  {
    id: "character-fighter",
    name: "武力型同事",
    identity: "正面对抗鬼物的人",
    goal: "用硬实力拖住危险。",
    secret: "容易被规则克制。",
    personality: "直接、强硬。",
    status: "可用"
  },
  {
    id: "character-logistics",
    name: "医疗/后勤型同事",
    identity: "污染和精神损伤处理者",
    goal: "保证任务后的存活率。",
    secret: "",
    personality: "冷静、细致。",
    status: "可用"
  },
  {
    id: "character-veteran",
    name: "老油条型同事",
    identity: "行业潜规则讲解者",
    goal: "告诉陈让行业里不能明说的规矩。",
    secret: "",
    personality: "圆滑、怕死、经验丰富。",
    status: "可用"
  }
];

const foreshadowings = [
  {
    id: "hook-same-identity",
    title: "同名同貌同龄",
    surfaceMeaning: "陈让只是巧合顶替了另一个自己。",
    trueMeaning: "同名同貌同龄可能是进入替换系统的条件。",
    status: "已埋下",
    plantedOutlineNodeId: "outline-opening-01-wakeup",
    payoffOutlineNodeId: "outline-volume-07"
  },
  {
    id: "hook-diary-for-outsider",
    title: "日记本是否写给外来者",
    surfaceMeaning: "日记只是本世界陈让的生活记录。",
    trueMeaning: "日记可能故意留下足够外来陈让活下去的信息。",
    status: "已埋下",
    plantedOutlineNodeId: "outline-opening-02-diary",
    payoffOutlineNodeId: "outline-volume-03"
  },
  {
    id: "hook-early-file",
    title: "入职档案提前盖章",
    surfaceMeaning: "公司流程异常或文员错误。",
    trueMeaning: "公司早在外来陈让穿越前就知道他会入职。",
    status: "待回收",
    plantedOutlineNodeId: "outline-volume-01",
    payoffOutlineNodeId: "outline-volume-07"
  },
  {
    id: "hook-a-knows",
    title: "A 可能早知道陈让异常",
    surfaceMeaning: "A 只是职业冷淡，不对新人惊讶。",
    trueMeaning: "A 可能见过本世界陈让，也知道替换机制。",
    status: "已埋下",
    plantedOutlineNodeId: "outline-opening-06-a",
    payoffOutlineNodeId: "outline-volume-07"
  },
  {
    id: "hook-warehouse-badge",
    title: "旧工牌和盘点册",
    surfaceMeaning: "仓库事故遗留物。",
    trueMeaning: "鬼域源头往往不是鬼本身，而是被掩埋的规则缺口。",
    status: "已回收",
    plantedOutlineNodeId: "outline-first-event-progress",
    payoffOutlineNodeId: "outline-first-event-truth"
  }
];

const relations = [
  ["relation-ch1-chen-rang", "outline-opening-01-wakeup", "character", "character-chen-rang", "appears"],
  ["relation-diary-original", "outline-opening-02-diary", "character", "character-original-chen-rang", "referenced"],
  ["relation-a-opening", "outline-opening-06-a", "character", "character-a", "appears"],
  ["relation-first-event-chen-rang", "outline-first-event", "character", "character-chen-rang", "appears"],
  ["relation-first-event-a", "outline-first-event", "character", "character-a", "appears"],
  ["relation-first-event-badge", "outline-first-event-truth", "foreshadowing", "hook-warehouse-badge", "pays_off"],
  ["relation-diary-hook", "outline-opening-02-diary", "foreshadowing", "hook-diary-for-outsider", "plants"],
  ["relation-a-knows-hook", "outline-opening-06-a", "foreshadowing", "hook-a-knows", "plants"],
  ["relation-same-identity-hook", "outline-opening-01-wakeup", "foreshadowing", "hook-same-identity", "plants"]
].map(([id, sourceId, targetType, targetId, relationType]) => ({
  id,
  sourceType: "outlineNode",
  sourceId,
  targetType,
  targetId,
  relationType
}));

const versions = [
  {
    id: "version-first-event-structured",
    outlineNodeId: "outline-first-event",
    title: "结构版",
    content: "客户是一家小物流仓库。夜班盘点多出记录，监控出现旧制服人影。表面目标是查明异常，真实目标是找到鬼域源头，解除仓库夜间封闭。",
    source: "manual"
  },
  {
    id: "version-first-event-horror",
    outlineNodeId: "outline-first-event",
    title: "恐怖氛围版",
    content: "仓库夜里多出第三个盘点员。灯一排排熄灭，陈让听见货架深处有人数货，普通人却什么都听不见。A 要求他不要离开三步，而门已经从里面打不开。",
    source: "copied"
  },
  {
    id: "version-first-event-rule",
    outlineNodeId: "outline-first-event",
    title: "规则解谜版",
    content: "鬼域规则不是逃跑，而是补完最后一批货的盘点。旧工牌、盘点册、被隐瞒的工伤事故构成源头。陈让必须读懂记录漏洞，才能让鬼域松动。",
    source: "manual"
  }
];

async function main() {
  const project = await prisma.project.upsert({
    where: { id: projectId },
    update: {
      name: "同名者日记",
      description: "男频恐怖成长无限流：陈让顶替另一个世界的自己，进入处理鬼域的异常公司。"
    },
    create: {
      id: projectId,
      name: "同名者日记",
      description: "男频恐怖成长无限流：陈让顶替另一个世界的自己，进入处理鬼域的异常公司。"
    }
  });

  await prisma.relation.deleteMany({
    where: { id: { in: [...oldSeedIds.relations, ...relations.map((item) => item.id)] } }
  });
  await prisma.outlineVersion.deleteMany({
    where: { id: { in: [...oldSeedIds.versions, ...versions.map((item) => item.id)] } }
  });
  await prisma.foreshadowing.deleteMany({ where: { id: { in: oldSeedIds.foreshadowings } } });
  await prisma.character.deleteMany({ where: { id: { in: oldSeedIds.characters } } });
  await prisma.outlineNode.deleteMany({ where: { id: { in: oldSeedIds.outlineNodes } } });
  await prisma.idea.deleteMany({ where: { id: { in: oldSeedIds.ideas } } });

  for (const idea of ideas) {
    await prisma.idea.upsert({
      where: { id: idea.id },
      update: idea,
      create: { ...idea, projectId: project.id }
    });
  }

  for (const node of outlineNodes) {
    await prisma.outlineNode.upsert({
      where: { id: node.id },
      update: {
        parentId: node.parentId,
        title: node.title,
        content: node.content,
        nodeType: node.nodeType,
        status: node.status,
        sortOrder: node.sortOrder
      },
      create: { ...node, projectId: project.id }
    });
  }

  for (const character of characters) {
    await prisma.character.upsert({
      where: { id: character.id },
      update: character,
      create: { ...character, projectId: project.id }
    });
  }

  for (const hook of foreshadowings) {
    await prisma.foreshadowing.upsert({
      where: { id: hook.id },
      update: hook,
      create: { ...hook, projectId: project.id }
    });
  }

  for (const relation of relations) {
    await prisma.relation.upsert({
      where: { id: relation.id },
      update: relation,
      create: { ...relation, projectId: project.id }
    });
  }

  for (const version of versions) {
    await prisma.outlineVersion.upsert({
      where: { id: version.id },
      update: version,
      create: version
    });
  }

  await prisma.outlineNode.update({
    where: { id: "outline-first-event" },
    data: {
      currentVersionId: "version-first-event-structured",
      content: versions[0].content
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
