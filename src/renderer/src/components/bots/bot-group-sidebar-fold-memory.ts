import { useSyncExternalStore } from 'react'

// Which group rows in the Bots sidebar are unfolded. Groups start folded, and the saved sidebar
// order keeps no fold state for them, so this memory lasts for the session.
const unfoldedGroupIds = new Set<string>()
const listeners = new Set<() => void>()

export function isBotGroupSidebarUnfolded(groupId: string): boolean {
  return unfoldedGroupIds.has(groupId)
}

export function toggleBotGroupSidebarFold(groupId: string): void {
  if (!unfoldedGroupIds.delete(groupId)) {
    unfoldedGroupIds.add(groupId)
  }
  for (const listener of listeners) {
    listener()
  }
}

export function resetBotGroupSidebarFoldForTests(): void {
  unfoldedGroupIds.clear()
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Whether a group's members show; a group with no saved fold shows folded. */
export function useBotGroupSidebarUnfolded(groupId: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isBotGroupSidebarUnfolded(groupId),
    () => false
  )
}
