import { mkdir, writeFile } from 'node:fs/promises'

const apiUrl = 'https://rickandmortyapi.com/api/character'
const minRequestInterval = 2500
const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
let lastRequestAt = 0

async function fetchPage(page) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const wait = minRequestInterval - (Date.now() - lastRequestAt)
    if (wait > 0) {
      await delay(wait)
    }

    const response = await fetch(`${apiUrl}?page=${page}`)
    lastRequestAt = Date.now()

    if (response.status === 429 && attempt < 3) {
      const retryAfter = Number(response.headers.get('retry-after'))
      await delay(Number.isFinite(retryAfter) && retryAfter > 0
        ? retryAfter * 1000
        : 10000 * (attempt + 1))
      continue
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch character page ${page}: HTTP ${response.status}`)
    }

    const data = await response.json()
    if (!Array.isArray(data.results)) {
      throw new Error(`Character page ${page} returned an invalid response`)
    }

    return data
  }

  throw new Error(`Failed to fetch character page ${page}: rate limit retries exhausted`)
}

const firstPage = await fetchPage(1)
if (!Number.isInteger(firstPage.info?.pages) || firstPage.info.pages < 1) {
  throw new Error('The character API returned an invalid page count')
}

const pages = Array.from({ length: firstPage.info.pages - 1 }, (_, index) => index + 2)
const characters = [...firstPage.results]

for (const page of pages) {
  const response = await fetchPage(page)
  characters.push(...response.results)
}

await mkdir(new URL('../public/', import.meta.url), { recursive: true })
await writeFile(
  new URL('../public/characters.json', import.meta.url),
  JSON.stringify(characters)
)

console.log(`Saved ${characters.length} characters to public/characters.json`)
