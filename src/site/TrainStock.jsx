import { DRAWING_HEIGHT, DRAWING_WIDTH, TRAINSET_NAME } from '../data/train-drawings'
import { stationName } from '../data/live'
import { fill, lastSeen } from './useTrainPicker'
import './train-stock.css'

// Additions shared by the desktop radar and the phone map: what the chosen train is made of, the last station it was
// reported at, and the sign on the dot of a train that is drawn at that station. Both fields are optional in the feed: without them nothing is drawn.
// Spans only, because on the phone they sit inside a button.

/** '44061' → '44 061', the way it is painted on the locomotive. */
const locoNumber = (n) => `${n.slice(0, 2)} ${n.slice(2)}`
const dayMonth = (ymd) => ymd.split('-').slice(1).reverse().join('.')

/** The vehicles side by side, first one on the left. */
function TrainPicture({ vehicles }) {
  const starts = vehicles.map((_, i) => vehicles.slice(0, i).reduce((sum, id) => sum + DRAWING_WIDTH[id], 0))
  const total = vehicles.reduce((sum, id) => sum + DRAWING_WIDTH[id], 0)
  return (
    <svg className="stock__train" viewBox={`0 0 ${total} ${DRAWING_HEIGHT}`} preserveAspectRatio="xMinYMax meet" aria-hidden="true">
      {/* the gangways between the vehicles, behind them */}
      {starts.slice(1).map((x) => <rect key={x} x={x - 6} y="30" width="12" height="44" fill="#39434F" />)}
      {vehicles.map((id, i) => <image key={`${i}-${id}`} href={`/img/trains/${id}.svg`} x={starts[i]} width={DRAWING_WIDTH[id]} height={DRAWING_HEIGHT} />)}
    </svg>
  )
}

/** The train's picture, how many wagons (always the reported count) and which locomotive or trainset. */
export function TrainStock({ stock, r }) {
  if (!stock) return null
  const { kind, series, loco, wagons, vehicles, seenOn, current } = stock
  const drawn = vehicles.length > 0 && vehicles.every((id) => id in DRAWING_WIDTH)
  const number = loco ? locoNumber(loco) : null
  const trainset = kind === 'trainset'
  let name = null
  if (!current) name = fill(r.stockOn, { date: dayMonth(seenOn) }) // how it last ran, not what is running now
  else if (trainset) name = [TRAINSET_NAME[series], number].filter(Boolean).join(' ')
  else if (number) name = fill(r.loco, { n: number })
  return (
    <span className="stock">
      {drawn && <TrainPicture vehicles={vehicles} />}
      <span className="stock__line tnum">
        <b>{wagons ? fill(wagons === 1 ? r.wagon : r.wagons, { n: wagons }) : drawn ? '' : fill(r.series, { n: series })}</b>
        {name && <span>{name}</span>}
      </span>
    </span>
  )
}

/** Where the train was last reported and when (stopped or passed), and the station after it. */
export function LastStation({ last, r, lang }) {
  if (!last?.station) return null
  const at = lastSeen(last)
  return (
    <span className="laststn">
      <span>
        <small>{r.lastStation}</small>
        <b>{stationName(last.station, lang)}</b>{at && <span className="tnum"> {at}</span>}
      </span>
      {last.nextStation && (
        <span>
          <small>{r.nextStation}</small>
          <b>{stationName(last.nextStation, lang)}</b>
        </span>
      )}
    </span>
  )
}

/** On the dot of a train drawn at its last station: an arrow if it passed, a hole if it was standing there. `r` = the dot's radius. */
export function StationSign({ train, r }) {
  if (!train.atStation) return null
  const { event, bearing } = train.lastStation
  const s = r / 10
  return event === 'passed'
    ? <path className="stnsign" d="M0 -6.2L4.8 4.8L0 2.4L-4.8 4.8Z" transform={`rotate(${bearing ?? 0}) scale(${s})`} />
    : <path className="stnsign" d="M-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0Z" transform={`scale(${s})`} />
}

/** The legend entry for those dots, shown only while there are such trains. */
export function StationLegend({ r }) {
  return <li><svg className="stnlegend" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="10" /><path className="stnsign" d="M0 -6.2L4.8 4.8L0 2.4L-4.8 4.8Z" transform="rotate(90)" /></svg>{r.legendStation}</li>
}
