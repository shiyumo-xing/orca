import { describe, expect, it } from 'vitest'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { botGroupSidebarMemberKeys, botGroupSidebarMembers } from './bot-group-sidebar-members'

type Entry =
  | { kind: 'bot'; id: string; bot: { id: string }; home: { id: string } }
  | { kind: 'group'; id: string; group: { id: string }; home: { id: string } }

const LOCAL: ExecutionHostId = 'local'
const SERVER: ExecutionHostId = 'runtime:studio'

function botEntry(hostId: ExecutionHostId, botId: string): Entry {
  return {
    kind: 'bot',
    id: `${hostId}/${botId}`,
    bot: { id: botId },
    home: { id: `home-${botId}` }
  }
}

function entriesById(...entries: Entry[]): Map<string, Entry> {
  return new Map(entries.map((entry) => [entry.id, entry]))
}

describe('a group’s member rows', () => {
  it('lists the members the sidebar holds, in the room’s order', () => {
    const group = { id: 'g1', hostId: LOCAL, members: [{ botId: 'b2' }, { botId: 'b1' }] }
    const members = botGroupSidebarMembers(
      group,
      entriesById(botEntry(LOCAL, 'b1'), botEntry(LOCAL, 'b2'))
    )
    expect(members.map((member) => member.id)).toEqual(['local/b2', 'local/b1'])
  })

  it('leaves out a member this host’s list does not hold', () => {
    const group = { id: 'g1', hostId: LOCAL, members: [{ botId: 'b1' }, { botId: 'gone' }] }
    const members = botGroupSidebarMembers(group, entriesById(botEntry(LOCAL, 'b1')))
    expect(members.map((member) => member.id)).toEqual(['local/b1'])
  })

  it('does not take a same-id bot on another host for a member', () => {
    const group = { id: 'g1', hostId: LOCAL, members: [{ botId: 'b1' }] }
    const members = botGroupSidebarMembers(group, entriesById(botEntry(SERVER, 'b1')))
    expect(members).toEqual([])
  })

  it('names every bot the top-level list must leave out', () => {
    const groups = [
      { id: 'g1', hostId: LOCAL, members: [{ botId: 'b1' }, { botId: 'b2' }] },
      { id: 'g2', hostId: SERVER, members: [{ botId: 'b3' }] }
    ]
    const keys = botGroupSidebarMemberKeys(
      groups,
      entriesById(botEntry(LOCAL, 'b1'), botEntry(LOCAL, 'b2'), botEntry(SERVER, 'b3'))
    )
    expect([...keys].sort()).toEqual(['local/b1', 'local/b2', 'runtime:studio/b3'])
  })
})
