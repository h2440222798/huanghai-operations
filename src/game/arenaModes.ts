import type { GameModeId } from './types'

export const ARENA_KILL_GOALS = { free: 20, arms: 10, sniper: 20, melee: 15, training: 20 } as const

export function isArenaMode(mode: GameModeId): mode is keyof typeof ARENA_KILL_GOALS {
  return Object.hasOwn(ARENA_KILL_GOALS, mode)
}

export const ARMS_LADDER = ['ak47', 'thompson', 'barrett', 'deagle', 'kukri'] as const
export const FREE_CALLSIGNS = ['锋线', '锚点', '飞桥', '灯塔'] as const

/** 不同时段沿用同一套按需刷新的光照和自适应后期。 */
export function matchTimeOfDay(mode: GameModeId) {
  if (mode === 'training' || mode === 'sniper') return 14.8
  if (mode === 'bio') return 19.25
  if (mode === 'melee' || mode === 'arms') return 16.75
  return 17.62
}
