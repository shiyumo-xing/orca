import type { Bot } from '../../shared/bot-types'
import type { BotGroup } from '../../shared/bots/bot-group'
import { BotFailureError } from '../../shared/bots/bot-failure-copy'
import type { BotGroupRuntime } from './bot-group-runtime'

/** The bots behind these ids, refusing duplicates and bots this host cannot run in a room. */
export function requireGroupBots(groups: BotGroupRuntime, ids: readonly string[]): Bot[] {
  groups.runtime.bots.assertEnabled()
  if (new Set(ids).size !== ids.length) {
    throw new BotFailureError('groupBotTwice')
  }
  return ids.map((id) => {
    const bot = groups.runtime.bots.list().find((bot) => bot.id === id)
    if (!bot) {
      throw new BotFailureError('groupBotGone')
    }
    if (bot.hostId !== 'local') {
      throw new BotFailureError('groupLocalOnly')
    }
    return bot
  })
}

/** A bot joins one group only. `exceptGroupId` lets an edit keep the members the group already
 *  has, while still refusing a bot another group holds. */
export function assertBotsJoinOneGroup(
  groups: readonly Pick<BotGroup, 'id' | 'members'>[],
  bots: readonly Pick<Bot, 'id' | 'name'>[],
  exceptGroupId?: string
): void {
  for (const bot of bots) {
    const other = groups.find(
      (group) =>
        group.id !== exceptGroupId && group.members.some((member) => member.botId === bot.id)
    )
    if (other) {
      throw new BotFailureError('groupBotAlreadyGrouped', { name: bot.name })
    }
  }
}
