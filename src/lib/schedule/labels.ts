/**
 * Every user-visible name for schedule overrides (spec §7), in one place. Code identifiers keep their old names
 * (`scheduleOverrides`, `OneOff`, `oneOffChanges`).
 */
export const SPECIAL = {
  singular: 'Special program',
  plural: 'Special programming',
  thisWeek: 'Special programming this week',
  add: 'Add special program',
  scheduleHint: 'Weekly programs and special programming',
  attentionDetail: 'Special programming',
} as const
