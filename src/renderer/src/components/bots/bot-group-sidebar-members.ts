import { useMemo } from 'react'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import type { BotSidebarEntry } from '../../../../shared/bots/bot-sidebar-entries'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { botSidebarEntryKey } from './bot-sidebar-entry-keys'

type GroupMemberShape = {
  id: string
  hostId: ExecutionHostId
  members: readonly { botId: string }[]
}

type BotEntry<B, G, W> = Extract<BotSidebarEntry<B, G, W>, { kind: 'bot' }>

/** A group's member bots, in the room's member order, as the sidebar's own entries. A member the
 *  list doesn't hold (its host is away) has no row. */
export function botGroupSidebarMembers<B, G, W>(
  group: GroupMemberShape,
  entriesById: ReadonlyMap<string, BotSidebarEntry<B, G, W>>
): BotEntry<B, G, W>[] {
  return group.members.flatMap((member) => {
    const entry = entriesById.get(botSidebarEntryKey({ hostId: group.hostId, id: member.botId }))
    return entry?.kind === 'bot' ? [entry] : []
  })
}

/** Every bot the sidebar lists under a group, so the top-level list can leave them out. */
export function botGroupSidebarMemberKeys<B, G, W>(
  groups: readonly GroupMemberShape[],
  entriesById: ReadonlyMap<string, BotSidebarEntry<B, G, W>>
): Set<string> {
  return new Set(
    groups.flatMap((group) => botGroupSidebarMembers(group, entriesById).map((entry) => entry.id))
  )
}

type Entry = BotSidebarEntry<Bot, BotGroup, FolderWorkspace>
type MemberBotEntry = Extract<Entry, { kind: 'bot' }>

/** The Bots section's rows with each group's members taken out of the top level and kept for its
 *  unfolded row; a popped-out bot window keeps every row as it was. */
export function useBotGroupSidebarEntries(
  savedEntries: readonly Entry[],
  arrangedEntries: readonly Entry[],
  windowScoped: boolean
): {
  entries: Entry[]
  memberEntriesByGroupId: ReadonlyMap<string, MemberBotEntry[]> | null
} {
  const entriesById = useMemo(
    () => new Map(savedEntries.map((entry) => [entry.id, entry])),
    [savedEntries]
  )
  const groups = useMemo(
    () => savedEntries.flatMap((entry) => (entry.kind === 'group' ? [entry.group] : [])),
    [savedEntries]
  )
  const memberEntriesByGroupId = useMemo(
    () =>
      windowScoped
        ? null
        : new Map(
            savedEntries.flatMap((entry) =>
              entry.kind === 'group'
                ? [[entry.id, botGroupSidebarMembers(entry.group, entriesById)] as const]
                : []
            )
          ),
    [savedEntries, entriesById, windowScoped]
  )
  const groupedBotKeys = useMemo(
    () => (windowScoped ? new Set<string>() : botGroupSidebarMemberKeys(groups, entriesById)),
    [groups, entriesById, windowScoped]
  )
  const entries = useMemo(
    () =>
      groupedBotKeys.size === 0
        ? arrangedEntries.slice()
        : arrangedEntries.filter(
            (entry) => !(entry.kind === 'bot' && groupedBotKeys.has(entry.id))
          ),
    [arrangedEntries, groupedBotKeys]
  )
  return { entries, memberEntriesByGroupId }
}
