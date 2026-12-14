import { describe, expect, it } from 'vitest'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { botsOutsideOtherGroups } from './bot-group-members-dialog-roster'

const LOCAL: ExecutionHostId = 'local'
const SERVER: ExecutionHostId = 'runtime:studio'

function group(
  id: string,
  hostId: ExecutionHostId,
  memberIds: readonly string[],
  remoteIds: readonly string[] = []
) {
  return {
    id,
    hostId,
    members: memberIds.map((botId) => ({ botId, sessionId: `session-${botId}` })),
    remoteMembers: remoteIds.map((botId) => ({ botId, environmentId: 'studio' }))
  }
}

const localBot = (id: string) => ({ id, hostId: LOCAL })
const serverBot = (id: string) => ({ id, hostId: SERVER })

describe('the members dialog’s bot list', () => {
  it('leaves out a bot another group already holds', () => {
    const shown = botsOutsideOtherGroups(
      [localBot('ada'), localBot('bea')],
      [group('crew', LOCAL, ['ada'])],
      undefined
    )
    expect(shown.map((bot) => bot.id)).toEqual(['bea'])
  })

  it('keeps the edited group’s own members selectable', () => {
    const crew = group('crew', LOCAL, ['ada'])
    const shown = botsOutsideOtherGroups([localBot('ada')], [crew], crew)
    expect(shown.map((bot) => bot.id)).toEqual(['ada'])
  })

  it('leaves out a bot a remote room on another computer holds', () => {
    const shown = botsOutsideOtherGroups(
      [serverBot('ada'), serverBot('bea')],
      [group('crew', SERVER, [], ['ada'])],
      undefined
    )
    expect(shown.map((bot) => bot.id)).toEqual(['bea'])
  })

  it('keeps a bot whose id matches a member on another computer', () => {
    const shown = botsOutsideOtherGroups(
      [localBot('ada'), serverBot('ada')],
      [group('crew', LOCAL, ['ada'])],
      undefined
    )
    expect(shown.map((bot) => bot.hostId)).toEqual([SERVER])
  })
})
