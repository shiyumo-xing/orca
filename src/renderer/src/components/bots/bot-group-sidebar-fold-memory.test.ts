import { beforeEach, describe, expect, it } from 'vitest'
import {
  isBotGroupSidebarUnfolded,
  resetBotGroupSidebarFoldForTests,
  toggleBotGroupSidebarFold
} from './bot-group-sidebar-fold-memory'

describe('bot group sidebar fold memory', () => {
  beforeEach(() => {
    resetBotGroupSidebarFoldForTests()
  })

  it('starts every group folded and folds or unfolds one group at a time', () => {
    expect(isBotGroupSidebarUnfolded('crew')).toBe(false)
    toggleBotGroupSidebarFold('crew')
    expect(isBotGroupSidebarUnfolded('crew')).toBe(true)
    expect(isBotGroupSidebarUnfolded('other')).toBe(false)
    toggleBotGroupSidebarFold('crew')
    expect(isBotGroupSidebarUnfolded('crew')).toBe(false)
  })

  it('forgets every fold at reset', () => {
    toggleBotGroupSidebarFold('crew')
    resetBotGroupSidebarFoldForTests()
    expect(isBotGroupSidebarUnfolded('crew')).toBe(false)
  })
})
