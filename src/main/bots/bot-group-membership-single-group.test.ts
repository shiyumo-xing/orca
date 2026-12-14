import { describe, expect, it } from 'vitest'
import type { Bot } from '../../shared/bot-types'
import type { BotGroup } from '../../shared/bots/bot-group'
import {
  BotFailureError,
  botFailureEnglish,
  readBotFailure
} from '../../shared/bots/bot-failure-copy'
import { assertBotsJoinOneGroup } from './bot-group-single-membership'

const ADA: Pick<Bot, 'id' | 'name'> = { id: 'ada', name: 'Ada' }
const BEA: Pick<Bot, 'id' | 'name'> = { id: 'bea', name: 'Bea' }

function group(id: string, botIds: readonly string[]): Pick<BotGroup, 'id' | 'members'> {
  return {
    id,
    members: botIds.map((botId) => ({ botId, sessionId: `session-${botId}` }))
  }
}

describe('a bot joins one group only', () => {
  it('refuses a bot another group already holds, naming the bot', () => {
    try {
      assertBotsJoinOneGroup([group('crew', ['ada'])], [ADA])
      expect.unreachable('the bot was accepted')
    } catch (error) {
      expect(error).toBeInstanceOf(BotFailureError)
      const failure =
        error instanceof BotFailureError ? readBotFailure(error.data.botFailure) : null
      expect(failure && botFailureEnglish(failure)).toBe(
        'Ada is already in another group. A bot can join only one group.'
      )
    }
  })

  it('accepts a bot no group holds', () => {
    expect(() => assertBotsJoinOneGroup([group('crew', ['bea'])], [ADA])).not.toThrow()
    expect(() => assertBotsJoinOneGroup([], [ADA])).not.toThrow()
  })

  it('lets an edit keep its own members but refuses a bot from another group', () => {
    const groups = [group('crew', ['ada']), group('shift', ['bea'])]
    expect(() => assertBotsJoinOneGroup(groups, [ADA], 'crew')).not.toThrow()
    expect(() => assertBotsJoinOneGroup(groups, [ADA, BEA], 'crew')).toThrow(BotFailureError)
  })
})
