import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

import type { GameModeId, LoadoutChoice } from '@/game/types'
import { resolveGameMode } from '@/game/meta'
import { resolveGadget, resolveOperator, type GadgetId, type OperatorId } from '@/game/operators'

const STORAGE_KEY = 'huanghai-battlefield/v1'

interface Persisted {
  loadout: LoadoutChoice
  lastMode: GameModeId
  sensitivity: number
  operator: OperatorId
  gadget: GadgetId
}

function readStorage(): Partial<Persisted> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<Persisted>
  } catch {
    return {}
  }
}

export const useGameStore = defineStore('game', () => {
  const saved = readStorage()

  const loadout = ref<LoadoutChoice>(
    saved.loadout ?? { primary: 'ak47', secondary: 'deagle', melee: 'kukri' },
  )
  const lastMode = ref<GameModeId>(resolveGameMode(saved.lastMode))
  const sensitivity = ref(saved.sensitivity ?? 1)
  const operator = ref(resolveOperator(saved.operator))
  const gadget = ref(resolveGadget(saved.gadget))

  watch(
    [loadout, lastMode, sensitivity, operator, gadget],
    () => {
      const payload: Persisted = {
        loadout: loadout.value,
        lastMode: lastMode.value,
        sensitivity: sensitivity.value,
        operator: operator.value,
        gadget: gadget.value,
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      } catch {
        // 隐私模式下 localStorage 不可写，忽略即可
      }
    },
    { deep: true },
  )

  function setWeapon(slot: keyof LoadoutChoice, id: string) {
    loadout.value = { ...loadout.value, [slot]: id }
  }

  return { loadout, lastMode, sensitivity, operator, gadget, setWeapon }
})
