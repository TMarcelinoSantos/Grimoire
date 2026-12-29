import { ref } from 'vue'
import { defineStore } from 'pinia'
import { rollDie, rollText, type Die } from '@/lib/dice'

export interface Roll {
  id: number
  label: string
  dice: Die[]
  mod: number
  total: number
  /** A d20 check, which can take advantage or disadvantage. */
  check: boolean
  mode?: 'Advantage' | 'Disadvantage'
}

// shortcut: the history lasts until the page is closed; save it with the character if it should stay.
export const useRollStore = defineStore('rolls', () => {
  const history = ref<Roll[]>([])
  let nextId = 1

  function push(roll: Omit<Roll, 'id'>) {
    history.value = [{ ...roll, id: nextId++ }, ...history.value].slice(0, 50)
  }

  function check(label: string, mod: number) {
    const die = rollDie(20)
    push({ label, dice: [die], mod, total: die.value + mod, check: true })
  }

  /** Rolls the dice in a text such as "1d8 + 3 radiant". */
  function dice(label: string, text: string) {
    const rolled = rollText(text)
    if (rolled)
      push({ label, dice: rolled.dice, mod: rolled.mod, total: rolled.total, check: false })
  }

  /** Records dice that were thrown on the 3D table. */
  function thrown(label: string, dice: Die[], mod: number) {
    push({ label, dice, mod, total: dice.reduce((sum, d) => sum + d.value, mod), check: false })
  }

  /** Adds the second d20 to the latest check and keeps the better or the worse one. */
  function secondDie(mode: NonNullable<Roll['mode']>) {
    const [latest, ...rest] = history.value
    const first = latest?.dice[0]
    if (!latest?.check || latest.mode || !first) return
    const second = rollDie(20)
    const keepFirst =
      mode === 'Advantage' ? first.value >= second.value : first.value <= second.value
    const dice = [
      { ...first, dropped: !keepFirst },
      { ...second, dropped: keepFirst },
    ]
    history.value = [
      {
        ...latest,
        id: nextId++,
        mode,
        dice,
        total: (keepFirst ? first : second).value + latest.mod,
      },
      ...rest,
    ]
  }

  return { history, check, dice, thrown, secondDie }
})
