import React from 'react'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { selectDrawsNewWorktreeCards } from '@/store/appearance/worktree-card-style'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import type { BotSidebarEntry as BotSidebarEntryRecord } from '../../../../shared/bots/bot-sidebar-entries'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import {
  BotSidebarDragFrame,
  BotSidebarEntry,
  BOT_WORKSPACE_LINE_INDENT,
  BOT_WORKSPACE_LINE_INDENT_NEW_CARD_STYLE,
  type BotSidebarEntryDrag
} from './BotSidebarEntry'
import { BotGroupRow } from './BotGroupRow'
import type { BotSidebarRowSelection } from './BotSidebarRow'
import {
  toggleBotGroupSidebarFold,
  useBotGroupSidebarUnfolded
} from './bot-group-sidebar-fold-memory'

type Entry = BotSidebarEntryRecord<Bot, BotGroup, FolderWorkspace>
type GroupEntry = Extract<Entry, { kind: 'group' }>
type BotEntry = Extract<Entry, { kind: 'bot' }>

/** A group's row, and under it its folded-in members. Members keep their own workspaces and chats,
 *  but the top-level drag, multi-selection and keyboard cycle stay with the group's row. */
export function BotGroupSidebarEntry({
  entry,
  members,
  memberEntries,
  isActive,
  isActiveHome,
  onOpenBot,
  onManageMembers,
  onDelete,
  drag,
  dragHandle = false,
  beginRename = false,
  onBeginRenameConsumed,
  selection
}: {
  entry: GroupEntry
  /** Its members' bots, as loaded, for the row's faces and hover card. */
  members: readonly Bot[]
  /** The member rows to show unfolded; undefined where this sidebar doesn't fold groups. */
  memberEntries?: readonly BotEntry[]
  isActive: boolean
  isActiveHome: (bot: Bot, homeId: string) => boolean
  onOpenBot: () => void
  onManageMembers: () => void
  onDelete: () => void
  drag: BotSidebarEntryDrag | undefined
  dragHandle?: boolean
  beginRename?: boolean
  onBeginRenameConsumed?: () => void
  selection?: BotSidebarRowSelection
}): React.JSX.Element {
  const unfolded = useBotGroupSidebarUnfolded(entry.id)
  const newCardStyle = useAppStoreFields(
    ['settings', 'worktreeCardsIntroChoice'],
    selectDrawsNewWorktreeCards
  )
  const foldable = memberEntries !== undefined && memberEntries.length > 0
  return (
    <>
      <BotSidebarDragFrame id={entry.id} drag={drag}>
        <BotGroupRow
          group={entry.group}
          home={entry.home}
          members={members}
          isActive={isActive}
          onOpen={onOpenBot}
          onManageMembers={onManageMembers}
          onDelete={onDelete}
          dragHandle={dragHandle}
          fold={
            foldable
              ? {
                  folded: !unfolded,
                  onToggle: () => toggleBotGroupSidebarFold(entry.id)
                }
              : null
          }
          beginRename={beginRename}
          onBeginRenameConsumed={onBeginRenameConsumed}
          selection={selection}
        />
      </BotSidebarDragFrame>
      {foldable && unfolded ? (
        <div
          className="flex flex-col gap-1 pt-1 pb-2"
          style={{
            marginLeft: newCardStyle
              ? BOT_WORKSPACE_LINE_INDENT_NEW_CARD_STYLE
              : BOT_WORKSPACE_LINE_INDENT
          }}
        >
          {memberEntries.map((member) => (
            <BotSidebarEntry
              key={member.id}
              bot={member.bot}
              home={member.home}
              isActive={isActiveHome(member.bot, member.home.id)}
              onOpen={onOpenBot}
            />
          ))}
        </div>
      ) : null}
    </>
  )
}
