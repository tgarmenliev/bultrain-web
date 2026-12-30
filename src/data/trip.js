// A trip somebody shared: bultrain.eu/trip#<code>. The code stands after "#", which a browser never sends when it opens
// a page, and goes to the API in the request body - so it reaches no server log. Never put it in an address or a log here.
//
//  - asks once a minute, only while the page is on screen, and at once when it comes back
//  - 404 {reason: "ended"} is final. Anything else that goes wrong may pass: keep trying
//  - the last good answer stays through a short outage (the page says from when it is); after KEEP_MS a position means nothing
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { API } from './live'

const EVERY_MS = 60_000
const RETRY_MS = 30_000
const TIMEOUT_MS = 15_000
const KEEP_MS = 10 * 60_000

const onHash = (fn) => { window.addEventListener('hashchange', fn); return () => window.removeEventListener('hashchange', fn) }
// a messenger may glue a full stop or a bracket to the end of a link
const readCode = () => window.location.hash.match(/^#([\w-]{22})(?![\w-])/)?.[1] ?? null

/** The code in the address: null when there is none, undefined while the prerendered page is starting. */
export const useTripCode = () => useSyncExternalStore(onHash, readCode, () => undefined)

const LOADING = { status: 'loading', trip: null }
const ENDED = { status: 'ended', trip: null }

/** {status: 'loading'|'ok'|'error'|'ended', trip, retry}. With 'error', `trip` is the last good answer or null. */
export function useSharedTrip(code) {
  const [state, setState] = useState(LOADING)
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => { setState(LOADING); setAttempt((n) => n + 1) }, [])

  useEffect(() => {
    if (!code) return
    let timer = null
    let request = null
    let done = false
    let receivedAt = 0
    const tooOld = () => Date.now() - receivedAt > KEEP_MS

    async function load() {
      clearTimeout(timer)
      if (done || request || document.visibilityState !== 'visible') return
      request = new AbortController()
      const limit = setTimeout(() => request.abort(), TIMEOUT_MS)
      let next = EVERY_MS
      try {
        const res = await fetch(`${API}/api/shared-trip`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
          credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: request.signal,
        })
        const body = await res.json()
        if (done) return
        if (res.status === 404 && body.reason === 'ended') {
          done = true
          setState(ENDED)
          return
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        receivedAt = Date.now()
        setState({ status: 'ok', trip: body })
      } catch {
        if (done) return
        next = RETRY_MS
        setState((s) => ({ status: 'error', trip: tooOld() ? null : s.trip }))
      } finally {
        clearTimeout(limit)
        request = null
        if (!done) timer = setTimeout(load, next)
      }
    }
    // Back after a long time in the background: do not show where the train was an hour ago, not even for a second.
    const onVisible = () => {
      if (done || document.visibilityState !== 'visible') return
      if (tooOld()) setState((s) => (s.trip ? LOADING : s))
      load()
    }

    load()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', load)
    return () => {
      done = true
      clearTimeout(timer)
      request?.abort()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', load)
    }
  }, [code, attempt])

  if (code === null) return { ...ENDED, retry }
  return { ...state, retry }
}

// ---- words and times ---------------------------------------------------------------------------------

const ZONE = 'Europe/Sofia'
const hhmm = (ms, timeZone) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(ms)
const dayOf = (ms) => Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(ms))

/** Always Bulgarian time: it is what the station clocks show. */
export const clock = (ms) => hhmm(ms, ZONE)
export const viewerElsewhere = (ms) => hhmm(ms) !== clock(ms)

/** ", tomorrow" / ", 3 January" after the name of a station, or nothing for today. */
export function dayNote(ms, nowMs, lang, words) {
  const days = Math.round((dayOf(ms) - dayOf(nowMs)) / 86_400_000)
  if (days === 0) return ''
  if (days === 1) return `, ${words.tomorrow}`
  if (days === -1) return `, ${words.yesterday}`
  return `, ${new Intl.DateTimeFormat(lang === 'bg' ? 'bg-BG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: ZONE }).format(ms)}`
}
