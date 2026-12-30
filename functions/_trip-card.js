// A shared trip's link: bultrain.eu/trip/<from>-<to>#<code>, the ids of its first and last station.
// Messengers read <head> to draw the card under the link, and never see what stands after "#". So the page is the
// prerendered /trip as it is, with the two stations as its title. Runs on Cloudflare; our own server is not asked.
//
// Only ids are accepted, never names: otherwise anybody could write a title of their own on a bultrain.eu link.
import names from './_station-names.json'

const LANGS = ['bg', 'en']

/** "2-6" -> "София → Варна"; null for anything that is not two stations we know. */
export function tripTitle(stations, lang) {
  const ids = /^(\d{1,6})-(\d{1,6})$/.exec(stations)
  const [from, to] = [names[ids?.[1]], names[ids?.[2]]].map((name) => name?.[LANGS.indexOf(lang)])
  return from && to ? `${from} → ${to}` : null
}

export async function tripPage({ request, env, params }, lang) {
  const page = await env.ASSETS.fetch(new URL(lang === 'en' ? '/en/trip' : '/trip', request.url))
  const title = tripTitle(params.stations, lang)
  if (!page.ok || !title) return page
  return new HTMLRewriter()
    .on('title', { element: (el) => { el.setInnerContent(`${title} · BulTrain`) } })
    .on('meta[property="og:title"]', { element: (el) => { el.setAttribute('content', title) } })
    .transform(page)
}
