import type { GameModeId, GameModeMeta } from './types'

export const GAME_MODES: Record<GameModeId, GameModeMeta> = {
  classic: {
    id: 'classic',
    name: '经典模式',
    en: 'CLASSIC',
    tagline: '团队竞技 · 40 击杀决胜负',
    description:
      '黄海校园被潜伏者占据。你和三名队友在校园里正面交火，先拿到 40 个击杀的一方获胜。死亡后 3 秒复活，拼的是枪法和推进节奏。',
    rules: ['目标击杀 40', '单局 6 分钟', '阵亡 3 秒复活', '队友 AI 协同作战'],
    accent: '#f2b544',
    objective: '击杀潜伏者，先到 40 分',
    duration: 360,
    icon: 'swords',
  },
  bomb: {
    id: 'bomb',
    name: '爆破模式',
    en: 'BOMB',
    tagline: 'C4 攻防 · 5 回合 3 胜',
    description:
      '奇数回合进攻 A / B 点并掩护 C4。偶数回合进入残局，赶在倒计时结束前夺回已经失守的爆破点并拆弹。',
    rules: ['5 回合 3 胜', '奇数回合进攻，偶数回合回防', '按住 E 安放或拆除 C4', 'C4 引爆 45 秒倒计时'],
    accent: '#ff6b3d',
    objective: '安放 C4 并守住爆破点',
    duration: 130,
    icon: 'bomb',
  },
  bio: {
    id: 'bio',
    name: '生化模式',
    en: 'BIOCHEMICAL',
    tagline: '感染爆发 · 存活 4 分钟',
    description:
      '实验泄漏，校园里全是感染体。你只有一条命：被近身撕咬、被腐蚀弹命中都会掉血，血量归零即被感染。撑满 4 分钟等到救援直升机。',
    rules: ['单条性命，无复活', '存活 4 分钟即胜利', '每 50 秒刷新强化母体', '击杀掉落医疗包 / 弹药'],
    accent: '#7ce07a',
    objective: '抵挡感染体，坚持 4 分钟',
    duration: 240,
    icon: 'biohazard',
  },
  challenge: {
    id: 'challenge',
    name: '挑战模式',
    en: 'CHALLENGE',
    tagline: '30 波守卫战 · 守住校园',
    description:
      '经典的 CF 守卫挑战：30 波怪兽分批冲进校园，每 10 波刷新 BOSS。清空全部 30 波即通关，考验压枪、走位和补给管理。',
    rules: ['共 30 波', '每 10 波 BOSS', '波间 6 秒补给', '阵亡即失败'],
    accent: '#6fb7ff',
    objective: '清空 30 波怪兽',
    duration: 1500,
    icon: 'target',
  },
  delta: {
    id: 'delta',
    name: '三角洲大战场',
    en: 'DELTA',
    tagline: '三点争夺 · 300 票征服',
    description:
      '三角洲行动式的征服战：A / B / C 三个据点，占领后持续消耗敌方票数。你带一支四人小队推进，红方会不断增援反扑。',
    rules: ['双方各 300 票', '击杀 -2 票 / 阵亡 -3 票', '占领据点持续扣票', '票数归零或时间结束定胜负'],
    accent: '#5ad2c8',
    objective: '占领并守住三个据点',
    duration: 480,
    icon: 'map',
  },
  free: {
    id: 'free', name: '个人竞技', en: 'FREE FOR ALL', tagline: '五人混战 · 20 击杀',
    description: '你与四名对手各自为战。AI 也会互相交火，阵亡后从战场外围重返对局。',
    rules: ['先到 20 击杀', '单局 5 分钟', '3 秒复活', 'Tab 查看个人排行'],
    accent: '#f39668', objective: '个人竞技 · 先到 20 击杀', duration: 300, icon: 'swords',
  },
  arms: {
    id: 'arms', name: '武器阶梯', en: 'ARMS LADDER', tagline: '击杀升级 · 五阶轮换',
    description: '从步枪打到近战。每完成 2 次击杀，下一套装备自动上手。',
    rules: ['步枪 → 冲锋枪 → 狙击 → 手枪 → 近战', '每阶 2 击杀', '3 秒复活', '限定当前阶武器'],
    accent: '#f4c875', objective: '完成五阶武器挑战', duration: 360, icon: 'target',
  },
  sniper: {
    id: 'sniper', name: '狙击对决', en: 'LONG SIGHT', tagline: '限定狙击枪 · 20 击杀',
    description: '在较开阔的校园道路与 AI 射手交锋。利用掩体调整站位，再开镜寻找机会。',
    rules: ['限定狙击主武器', '20 击杀胜利', '每局 4 分钟', '3 秒复活'],
    accent: '#91bfff', objective: '狙击对决 · 完成 20 击杀', duration: 240, icon: 'target',
  },
  melee: {
    id: 'melee', name: '近战对决', en: 'CLOSE QUARTERS', tagline: '限定近战 · 15 击杀',
    description: '只有近战装备与近身对手，合理使用角色技能拉开节奏。',
    rules: ['限定近战装备', '15 击杀胜利', '每局 4 分钟', '3 秒复活'],
    accent: '#efa179', objective: '近战对决 · 完成 15 击杀', duration: 240, icon: 'swords',
  },
  training: {
    id: 'training', name: '射击训练场', en: 'TARGET RANGE', tagline: '不限弹药 · 120 秒计时',
    description: '在校园靶场练习点射、开镜和切枪。靶标会复位，结算记录爆头与命中率。',
    rules: ['120 秒内命中并击倒 20 个靶标', '靶标不会还击', '换弹不消耗备用弹药', '可练习技能和投掷装备'],
    accent: '#79e5d6', objective: '射击训练 · 击倒 20 个靶标', duration: 120, icon: 'target',
  },
}

export const MODE_ORDER: GameModeId[] = ['classic', 'bomb', 'free', 'arms', 'sniper', 'melee', 'training', 'bio', 'challenge', 'delta']

export function resolveGameMode(value: unknown): GameModeId {
  return typeof value === 'string' && Object.hasOwn(GAME_MODES, value) ? value as GameModeId : 'classic'
}

export function getModeMeta(id: GameModeId): GameModeMeta {
  return GAME_MODES[id] ?? GAME_MODES.classic
}
