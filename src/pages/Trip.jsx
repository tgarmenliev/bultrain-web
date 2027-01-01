import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import { stationName } from '../data/live'
import { APP_STORE, GOOGLE_PLAY, useStoreLink } from '../data/stores'
import { clock, dayNote, useSharedTrip, useTripCode, viewerElsewhere } from '../data/trip'
import { LangSwitch } from '../site/Nav'
import '../site/trip.css'

// The answer of POST /api/shared-trip is described in the backend's docs/HANDBOOK.md ("Shared trips"). It is about the
// train, never about the person: the page says "the train", because it cannot know whether they caught it.

const APPROACHING_MS = 5 * 60_000

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k])

function useWords() {
  const { lang, t } = useLanguage()
  const name = (s) => stationName(s[lang] ?? s.bg, lang)
  const w = t.trip
  return {
    lang, w, name,
    /** "във Варна", "в Бургас" / "at Varna" */
    at: (s) => (lang === 'en' ? `at ${name(s)}` : `${/^[вф]/i.test(name(s)) ? 'във' : 'в'} ${name(s)}`),
    duration: (min) => [min >= 60 && fill(w.hours, { h: Math.floor(min / 60) }), (min % 60 > 0 || min < 60) && fill(w.min, { m: min % 60 })].filter(Boolean).join(' '),
  }
}

/** What is known about a time. Without live data what the feed once said is out of date: only the timetable counts. */
const known = (time, live) => (live ? time : { scheduled: time.scheduled, expected: null, delayMinutes: null })
const best = (time) => time.expected ?? time.scheduled

/** The timetable's time, struck through, when the real one is different. */
function Struck({ time }) {
  const { w } = useWords()
  if (!time.delayMinutes) return null
  return <s className="trip__was tnum"><span className="sr-only">{w.wasScheduled} </span>{clock(time.scheduled)}</s>
}

function Status({ time }) {
  const { w, duration } = useWords()
  const d = time.delayMinutes
  const [kind, text] = d == null ? ['plain', w.scheduled]
    : d > 0 ? ['late', fill(w.late, { d: duration(d) })]
      : ['ok', d < 0 ? fill(w.early, { d: duration(-d) }) : w.onTime]
  return <p className="trip__status"><span className={`trip__chip is-${kind}`}>{text}</span> <Struck time={time} /></p>
}

/** The whole trip as one line, a dot where trains are changed. The point is there only when the position is known. */
function Line({ trip }) {
  const { name } = useWords()
  const arrived = trip.phase === 'arrived'
  return (
    <div className="trip__line" data-arrived={arrived}>
      <div className="trip__track" aria-hidden="true">
        {trip.legs.map((leg, i) => {
          const position = i === trip.currentLeg ? leg.position : null
          const part = arrived || i < trip.currentLeg ? 1 : position?.progress ?? 0
          return (
            <div key={i} className="trip__leg" style={{ flexGrow: Math.max(1, leg.arrival.scheduled - leg.departure.scheduled), '--part': part }}>
              <span className="trip__done" />
              {i > 0 && <span className="trip__change-dot" data-done={part > 0 || i <= trip.currentLeg} />}
              {position && !arrived && <span className="trip__here" />}
            </div>
          )
        })}
      </div>
      <p className="trip__ends"><span>{name(trip.from)}</span><span>{name(trip.to)}</span></p>
    </div>
  )
}

function Arrival({ trip }) {
  const { lang, w, name, at } = useWords()
  const arrived = trip.phase === 'arrived'
  const time = known(trip.arrival, trip.live || arrived)
  const label = fill(arrived ? w.arrived : w.arrives, { at: at(trip.to) }) + dayNote(best(time), trip.generatedAt, lang, w)

  if (trip.arrivalUncertain && !arrived) {
    const legNames = (leg) => ({ from: name(leg.from), to: name(leg.to) })
    const reasons = [
      ...trip.legs.filter((l) => l.status).map((l) => fill(l.status === 'cancelled' ? w.cancelled : w.notStopping, legNames(l))),
      ...trip.legs.filter((l) => l.unconfirmed).map((l) => fill(w.unconfirmed, legNames(l))),
      ...trip.connections.filter((c, i) => c.atRisk && !trip.legs[i].status && !trip.legs[i + 1].status).map((c) => fill(w.risk, { at: at(c.station) })),
    ]
    return (
      <section className="trip__card">
        <h2 className="trip__label">{label}</h2>
        <p className="trip__value">{w.unsure}</p>
        {reasons.map((r) => <p key={r} className="trip__reason">{r}</p>)}
        <p className="trip__label tnum">{fill(w.planned, { time: clock(time.scheduled) })}</p>
      </section>
    )
  }
  return (
    <section className="trip__card">
      <h2 className="trip__label">{label}</h2>
      <p className={`trip__time${arrived ? ' is-arrived' : ''}`}>{clock(best(time))}</p>
      <Status time={time} />
    </section>
  )
}

function Now({ trip }) {
  const { lang, w, name, at } = useWords()
  const leg = trip.legs[trip.currentLeg]
  if (trip.phase === 'arrived') return <section className="trip__card"><Line trip={trip} /></section>
  if (leg.status) return null // cancelled: said above, and there is no train to follow

  if (trip.phase !== 'travelling') {
    const time = known(leg.departure, leg.live)
    const label = trip.phase === 'before' ? fill(w.departs, { st: name(leg.from) }) : `${fill(w.change, { at: at(leg.from) })}. ${w.next[leg.mode]}`
    return (
      <section className="trip__card">
        <h2 className="trip__label">{label}{dayNote(best(time), trip.generatedAt, lang, w)}</h2>
        <p className="trip__value">{clock(best(time))}</p>
        <Status time={time} />
        <Line trip={trip} />
      </section>
    )
  }

  let where = w.noLive
  if (trip.live) {
    const p = leg.position
    const next = p && leg.stops.find((s) => s.station.bg === p.station.bg)
    const near = next?.arrival && best(next.arrival) - trip.generatedAt <= APPROACHING_MS
    where = p?.state === 'at' ? fill(w.stopped, { at: at(p.station) }) : fill(near ? w.approaching : w.heading, { st: name(p?.station ?? leg.to) })
  }
  return (
    <section className="trip__card">
      <h2 className="trip__label">{w.now[leg.mode]}</h2>
      <p className="trip__value" aria-live="polite">{where}</p>
      <Line trip={trip} />
    </section>
  )
}

/** The changes still ahead (the one being made right now is in <Now>). */
function Changes({ trip }) {
  const { w, at } = useWords()
  return trip.connections.map((c, i) => i >= trip.currentLeg && (
    <section key={i} className="trip__card">
      <h2 className="trip__label">{fill(w.change, { at: at(c.station) })}</h2>
      <dl className="trip__change">
        {[[w.changeArrives, known(c.arrival, trip.legs[i].live)], [w.changeDeparts, known(c.departure, trip.legs[i + 1].live)]].map(([label, time]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="tnum"><span className={time.delayMinutes > 0 ? 'is-late' : undefined}>{clock(best(time))}</span> <Struck time={time} /></dd>
          </div>
        ))}
      </dl>
    </section>
  ))
}

function Timetable({ trip }) {
  const { w, name } = useWords()
  return (
    <details className="trip__card trip__table">
      <summary>{w.timetable}<ChevronDown size={20} aria-hidden="true" /></summary>
      {trip.legs.map((leg, i) => (
        <div key={i}>
          {trip.legs.length > 1 && <h3>{name(leg.from)} → {name(leg.to)}</h3>}
          <ol>
            {leg.stops.map((stop, j) => {
              const time = known(stop.arrival ?? stop.departure, leg.live)
              return (
                <li key={j} data-passed={stop.passed === true}>
                  <span className="trip__stop">{name(stop.station)}</span>
                  <span className="trip__stop-time tnum"><Struck time={time} /> <span className={time.delayMinutes > 0 ? 'is-late' : undefined}>{clock(best(time))}</span></span>
                </li>
              )
            })}
          </ol>
        </div>
      ))}
    </details>
  )
}

function Journey({ trip, offline }) {
  const { w, name } = useWords()
  const time = clock(trip.generatedAt)
  const arrived = trip.phase === 'arrived'
  return (
    <>
      <h1 className="trip__title">{name(trip.from)} → {name(trip.to)}</h1>
      <Arrival trip={trip} />
      <Now trip={trip} />
      {!arrived && <Changes trip={trip} />}
      {!arrived && <Timetable trip={trip} />}
      <div className="trip__note tnum">
        {offline ? <p className="is-offline" role="status">{fill(w.offline, { time })}</p>
          : <p>{arrived ? w.linkEnds : fill(w.asOf, { time }) + (trip.legs[trip.currentLeg].position ? ` · ${w.approximate}` : '')}</p>}
        {viewerElsewhere(trip.generatedAt) && <p>{w.zone}</p>}
      </div>
    </>
  )
}

function Ended() {
  const { w } = useWords()
  const first = useStoreLink()
  const stores = [[APP_STORE, 'App Store'], [GOOGLE_PLAY, 'Google Play']]
  if (first === GOOGLE_PLAY) stores.reverse()
  return (
    <div className="trip__message">
      <h1 className="display">{w.endedTitle}</h1>
      <p>{w.endedText}</p>
      {stores.map(([href, label]) => <a key={label} className="ds-btn ds-btn--primary" href={href} target="_blank" rel="noopener noreferrer">{label}</a>)}
    </div>
  )
}

function Failed({ retry }) {
  const { w } = useWords()
  return (
    <div className="trip__message" role="alert">
      <h1 className="display">{w.errorTitle}</h1>
      <p>{w.errorText}</p>
      <button type="button" className="ds-btn ds-btn--primary" onClick={retry}>{w.retry}</button>
    </div>
  )
}

function Trip({ code }) {
  const { w } = useWords()
  const { status, trip, retry } = useSharedTrip(code)
  if (status === 'ended') return <Ended />
  if (trip) return <Journey trip={trip} offline={status === 'error'} />
  if (status === 'error') return <Failed retry={retry} />
  return <p className="trip__loading" role="status">{w.loading}</p>
}

export default function TripPage() {
  const { t, to } = useLanguage()
  const code = useTripCode()
  return (
    <div className="trip">
      <header className="trip__bar">
        <Link to={to('/')} className="nav__logo"><img src="/img/logo-128.webp" alt="" width="32" height="32" /><span>BulTrain</span></Link>
        <LangSwitch />
      </header>
      <main id="main" className="trip__main" tabIndex={-1}><Trip key={code} code={code} /></main>
      <footer className="trip__foot"><Link to={to('/privacy')}>{t.trip.privacy}</Link></footer>
    </div>
  )
}
