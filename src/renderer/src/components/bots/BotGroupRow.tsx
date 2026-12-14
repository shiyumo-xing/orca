import React, { useId, useState } from 'react'
import { callBotRpc } from '@/lib/bot-hosts'
import { ChevronDown, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import StatusIndicator from '@/components/sidebar/workspace-card/surface/StatusIndicator'
import { cn } from '@/lib/class-names'
import { getWorktreeStatusLabel } from '@/lib/workspace/activity/worktree-status'
import { ContextMenuItem, ContextMenuSeparator } from '@/components/ui/context-menu'
import { createAgentStatusEpochSelector } from '@/lib/agent-status/evidence/agent-status-epoch-selector'
import { useNow } from '@/lib/window-activity/use-now'
import { useAppStore } from '@/store'
import type { AppState } from '@/store/types'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { openBotGroup } from '@/lib/bot-group-catalog'
import type { Bot } from '../../../../shared/bot-types'
import type { BotGroup } from '../../../../shared/bots/bot-group'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { BotAvatar } from './BotAvatar'
import { botRowLineAge, BotHoverLatestLine, BotRowLineView } from './BotRowActivityLine'
import type { BotRowLine } from './bot-row-activity-line'
import { botGroupStatus } from '../../../../shared/bots/bot-group-status'
import { botGroupRowLine } from '../../../../shared/bots/bot-sidebar-entries'
import { BotSidebarRow, type BotSidebarRowSelection } from './BotSidebarRow'
import { FOLD_TOGGLE_CLASS } from './BotChatRowControls'
import { BotRowWindowMenuItems } from './BotRowContextMenu'
import { botErrorMessage, botErrorText } from './bot-presentation'
import { botGroupFaces } from '../../../../shared/bots/bot-group-face-layout'
import { BotGroupFaces } from './BotGroupFaces'
import { WindowMarkerBadge } from '@/components/window-ownership/WindowMarkerBadge'
import { focusWindowByKey } from '@/lib/workspace/ownership/window-ownership-client'
import {
  getSidebarWorkspaceMarkerWindowKey,
  useWindowOwnershipIndex
} from '@/lib/workspace/ownership/window-ownership-index'

const createBotGroupStatusSelector = () =>
  createAgentStatusEpochSelector((state: AppState, group: Pick<BotGroup, 'members' | 'threads'>) =>
    botGroupStatus(group, state.agentStatusByPaneKey, Date.now())
  )

/** A group in the Bots section: its members' faces, then the room's newest post. */
export function BotGroupRow({
  group,
  home,
  members,
  isActive,
  onOpen,
  onManageMembers,
  onDelete,
  dragHandle = false,
  fold = null,
  beginRename = false,
  onBeginRenameConsumed,
  selection
}: {
  group: BotGroup
  home: FolderWorkspace
  /** Its members' bots, as loaded. */
  members: readonly Bot[]
  isActive: boolean
  onOpen: () => void
  onManageMembers: () => void
  onDelete: () => void
  dragHandle?: boolean
  /** The fold toggle for a group whose members the sidebar can list under it. */
  fold?: { folded: boolean; onToggle: () => void } | null
  beginRename?: boolean
  onBeginRenameConsumed?: () => void
  selection?: BotSidebarRowSelection
}): React.JSX.Element {
  const intlLocale = useIntlLocale()
  const t = useTranslate()
  const workspaceId = folderWorkspaceKey(home.id)
  const ownershipIndex = useWindowOwnershipIndex()
  const windowMarkerKey = getSidebarWorkspaceMarkerWindowKey(
    workspaceId,
    group.hostId,
    ownershipIndex
  )
  const now = useNow(60_000)
  // Recompute only when agentStatusEpoch or group changes (turn/state updates and freshness ticks).
  const [selectGroupStatus] = useState(createBotGroupStatusSelector)
  const status = useAppStore((state) => selectGroupStatus(state, group))
  const line: BotRowLine = {
    kind: 'activity',
    place: null,
    ...botGroupRowLine(group, members, t('bots.groups.you', 'You'))
  }
  return (
    <BotSidebarRow
      avatar={
        <BotGroupFaces
          faces={botGroupFaces(members, (bot) => bot.id)}
          className="size-8"
          slot={32}
        />
      }
      name={group.name}
      windowBadge={
        windowMarkerKey ? <WindowMarkerBadge windowKey={windowMarkerKey} variant="icon" /> : null
      }
      windowMarkerKey={windowMarkerKey}
      workspaceId={workspaceId}
      hostId={LOCAL_EXECUTION_HOST_ID}
      status={status}
      isUnread={home.isUnread}
      isActive={isActive && !windowMarkerKey}
      expanded={fold ? !fold.folded : undefined}
      dragHandle={dragHandle}
      beginRename={beginRename}
      onBeginRenameConsumed={onBeginRenameConsumed}
      onOpen={() => {
        if (windowMarkerKey) {
          void focusWindowByKey(windowMarkerKey).catch(() => {})
          return
        }
        void openBotGroup(group)
          .then(onOpen)
          .catch((error: unknown) => toast.error(botErrorText(error)))
      }}
      onRename={async (name) => {
        try {
          await callBotRpc(group, 'bots.groups.update', {
            groupId: group.id,
            revision: group.revision,
            name
          })
        } catch (error) {
          throw new Error(botErrorMessage(error))
        }
      }}
      age={windowMarkerKey ? null : botRowLineAge(line, now, intlLocale)}
      line={
        windowMarkerKey ? null : <BotRowLineView line={line} unread={home.isUnread} now={now} />
      }
      trailing={
        fold ? (
          <BotGroupFoldToggle groupName={group.name} fold={fold} working={status === 'working'} />
        ) : null
      }
      hoverDetails={() => (
        <BotGroupHoverDetails
          group={group}
          members={members}
          latest={<BotHoverLatestLine line={line} now={now} />}
        />
      )}
      menuHeader={
        windowMarkerKey ? (
          <BotRowWindowMenuItems
            bot={group}
            home={home}
            windowKey={windowMarkerKey}
            offline={false}
            allowPopOut={false}
          />
        ) : null
      }
      menuItems={
        <ContextMenuItem onSelect={onManageMembers}>
          <Users className="size-3.5" />
          {t('bots.groups.manageMembersMenu', 'Manage members…')}
        </ContextMenuItem>
      }
      menuFooter={
        <>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 className="size-3.5" />
            {t('bots.groups.deleteGroupMenu', 'Delete group…')}
          </ContextMenuItem>
        </>
      }
      selection={selection}
    />
  )
}

function BotGroupFoldToggle({
  groupName,
  fold,
  working
}: {
  groupName: string
  fold: { folded: boolean; onToggle: () => void }
  /** The room is working: the row's working mark sits here, on the strip. */
  working: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const statusId = useId()
  const label = fold.folded
    ? t('bots.groups.unfold', 'Unfold {{name}}', { name: groupName })
    : t('bots.groups.fold', 'Fold {{name}}', { name: groupName })
  return (
    <button
      type="button"
      className={cn(
        FOLD_TOGGLE_CLASS,
        '-mt-1.25 -mr-1.5 -mb-1.25 min-w-10 gap-0.5 self-stretch rounded-none px-1.5 text-xs tabular-nums',
        'focus-visible:ring-2 focus-visible:ring-inset',
        'can-hover:pointer-fine:@max-[15rem]/bot-row:min-w-6 can-hover:pointer-fine:@max-[15rem]/bot-row:px-1'
      )}
      aria-label={label}
      aria-describedby={working ? statusId : undefined}
      aria-expanded={!fold.folded}
      onClick={(event) => {
        event.stopPropagation()
        fold.onToggle()
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {working ? (
        <>
          <span id={statusId} className="sr-only">
            {getWorktreeStatusLabel('working')}
          </span>
          <span className="flex items-center">
            <StatusIndicator status="working" showTooltip={false} />
          </span>
        </>
      ) : null}
      <span className="flex size-4 items-center justify-center">
        <ChevronDown
          className={cn(
            'size-3.5 transition-transform',
            fold.folded
              ? '-rotate-90'
              : "can-hover:opacity-0 group-hover/bot-row:opacity-100 [[class~='group/bot-row']:has(:focus-visible)_&]:opacity-100"
          )}
        />
      </span>
    </button>
  )
}

function BotGroupHoverDetails({
  group,
  members,
  latest
}: {
  group: BotGroup
  members: readonly Bot[]
  /** The row's second line, whole. */
  latest: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-2">
      <div className="break-words text-[13px] font-semibold leading-snug text-foreground">
        {group.name}
      </div>
      <div className="flex flex-col gap-1.5">
        {members.map((bot) => (
          <div key={bot.id} className="flex items-center gap-2 text-xs text-foreground">
            <BotAvatar bot={bot} className="size-5 rounded text-2xs" />
            <span className="min-w-0 truncate">{bot.name}</span>
          </div>
        ))}
      </div>
      {latest}
    </div>
  )
}
