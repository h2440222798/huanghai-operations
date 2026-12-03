export interface OperatorColors {
  shell: string
  shellDark: string
  fabric: string
  rubber: string
  glove: string
  accent: string
  light: string
}

export const OPERATORS = {
  tide: {
    name: '潮汐', role: '防护', active: '潮壁', passive: '护甲回收',
    description: '7 秒内受到的伤害降低 42%。',
    passiveDescription: '亲自击倒对手后恢复 8 点护甲。',
    duration: 7, cooldown: 24,
    colors: {
      shell: '#c9d6d9', shellDark: '#668293', fabric: '#2a4f61', rubber: '#172632',
      glove: '#233644', accent: '#f18445', light: '#59e5ec',
    },
  },
  echo: {
    name: '回声', role: '侦察', active: '声呐扫描', passive: '稳瞄',
    description: '8 秒内在雷达上标记 130 米内的对手。',
    passiveDescription: '常态探测距离更远，开镜散布降低 24%。',
    duration: 8, cooldown: 22,
    colors: {
      shell: '#b8b8dc', shellDark: '#71699b', fabric: '#47395f', rubber: '#241e36',
      glove: '#332c48', accent: '#d596ff', light: '#c4a1ff',
    },
  },
  gale: {
    name: '疾风', role: '机动', active: '疾行', passive: '快装',
    description: '6 秒内移动速度提升 32%。',
    passiveDescription: '换弹时间缩短 18%。',
    duration: 6, cooldown: 21,
    colors: {
      shell: '#d7d3a8', shellDark: '#767c50', fabric: '#35564a', rubber: '#172d26',
      glove: '#293d34', accent: '#d6ef78', light: '#aaed90',
    },
  },
  astral: {
    name: '星落', role: '星术', active: '天坠陨星', passive: '星火回流',
    description: '用准星指定前方落点，陨石在 1.6 秒后撞击，对 8 米内的对手造成伤害。',
    passiveDescription: '每次亲自击倒对手，陨星冷却缩短 2 秒。',
    duration: 1.6, cooldown: 24,
    colors: {
      shell: '#465367', shellDark: '#313348', fabric: '#312f40', rubber: '#1c1922',
      glove: '#3c3443', accent: '#ff905a', light: '#ffc87f',
    },
  },
  ember: {
    name: '余烬', role: '救援', active: '战地急救', passive: '医疗专精',
    description: '受伤时可启动，在 5 秒内恢复最多 35 点生命。',
    passiveDescription: '医疗包额外恢复 12 点生命。',
    duration: 5, cooldown: 25,
    colors: {
      shell: '#e0c5b7', shellDark: '#a17869', fabric: '#56323a', rubber: '#321e26',
      glove: '#473038', accent: '#ff8273', light: '#fff0be',
    },
  },
} satisfies Record<string, {
  name: string; role: string; active: string; passive: string
  description: string; passiveDescription: string; duration: number; cooldown: number; colors: OperatorColors
}>

export type OperatorId = keyof typeof OPERATORS

export function resolveOperator(value: unknown): OperatorId {
  return typeof value === 'string' && Object.hasOwn(OPERATORS, value) ? value as OperatorId : 'tide'
}

export const GADGETS = {
  pulse: { name: '脉冲球', description: '触地后击退目标并对无遮挡的对手造成范围伤害。', color: '#ffac64', uses: 2 },
  smoke: { name: '雾幕球', description: '在落点生成雾幕，降低穿过雾幕的敌方射击命中率。', color: '#a7c3db', uses: 2 },
  disrupt: { name: '干扰球', description: '扰乱落点附近对手的行动，延迟其下一次攻击。', color: '#a787ff', uses: 2 },
} as const

export type GadgetId = keyof typeof GADGETS

export function resolveGadget(value: unknown): GadgetId {
  return typeof value === 'string' && Object.hasOwn(GADGETS, value) ? value as GadgetId : 'pulse'
}
