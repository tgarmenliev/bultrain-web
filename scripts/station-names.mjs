// The names of the stations by id, for the title of a shared trip's link (functions/_trip-card.js).
// Taken from the backend's own list. Run when stations are added there: npm run stations
// A station missing here is not an error: its link gets the general title.
import { writeFileSync } from 'node:fs'

const LIST = 'https://raw.githubusercontent.com/tgarmenliev/bultrain-backend/main/stations.json'
const res = await fetch(LIST)
if (!res.ok) throw new Error(`stations: HTTP ${res.status}`)
const stations = (await res.json()).sort((a, b) => a.id - b.id)
const rows = stations.map((s) => `  ${JSON.stringify(String(s.id))}: ${JSON.stringify([s.name, s.englishName])}`)
writeFileSync('functions/_station-names.json', `{\n${rows.join(',\n')}\n}\n`)
console.log(`stations: ${rows.length} names`)
