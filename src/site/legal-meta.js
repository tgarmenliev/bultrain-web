import { formatDay } from '../data/dates'

// The date the TEXT of the policies last changed. Update it only when the wording changes
// (it used to show "today", which made every visit look like a fresh legal update).
export const LEGAL_UPDATED = '2026-10-04'
// The privacy policy has its own date: on 30 Dec 2026 it got the section about sharing a trip.
export const PRIVACY_UPDATED = '2026-12-30'

export const formatLegalDate = (iso, lang) => formatDay(iso, lang, { year: 'numeric', month: 'long', day: 'numeric' })
