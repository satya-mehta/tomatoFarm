import { createServer } from 'node:http'
import { timingSafeEqual } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { createReadingRecord, MAX_HISTORY_SIZE, validateReading } from './sensorData.js'

const port = Number(process.env.PORT ?? 3001)
const host = process.env.HOST ?? '0.0.0.0'
const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const history = []
let irrigationRunning = false

function sendJson(response, statusCode, payload, origin) {
  if (origin && allowedOrigins.includes(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.setHeader('Vary', 'Origin')
  }
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(payload))
}

function hasWriteAccess(request, writeToken) {
  if (!writeToken) return true

  const provided = Buffer.from(request.headers.authorization ?? '')
  const expected = Buffer.from(`Bearer ${writeToken}`)
  return provided.length === expected.length && timingSafeEqual(provided, expected)
}

async function readJsonBody(request) {
  const chunks = []
  let length = 0

  for await (const chunk of request) {
    length += chunk.length
    if (length > 8_192) {
      throw new Error('Request body exceeds the 8 KB limit.')
    }
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new Error('Request body must contain valid JSON.')
  }
}

export function createApiServer({ writeToken = process.env.API_WRITE_TOKEN } = {}) {
  if (process.env.NODE_ENV === 'production' && !writeToken) {
    throw new Error('API_WRITE_TOKEN must be configured in production.')
  }

  return createServer(async (request, response) => {
    const origin = request.headers.origin
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)

    if (request.method === 'OPTIONS') {
      if (origin && allowedOrigins.includes(origin)) {
        response.setHeader('Access-Control-Allow-Origin', origin)
        response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        response.setHeader('Access-Control-Max-Age', '600')
        response.setHeader('Vary', 'Origin')
      }
      response.writeHead(204)
      response.end()
      return
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      sendJson(response, 200, { status: 'ok', latestAt: history.at(-1)?.timestamp ?? null }, origin)
      return
    }

    if (url.pathname === '/api/irrigation' && request.method === 'GET') {
      if (url.searchParams.get('device') === '1' && !hasWriteAccess(request, writeToken)) {
        sendJson(response, 401, { error: 'A valid bearer token is required to read device commands.' }, origin)
        return
      }
      sendJson(response, 200, { running: irrigationRunning }, origin)
      return
    }

    if (url.pathname === '/api/irrigation' && request.method === 'POST') {
      if (process.env.NODE_ENV === 'production' && (!origin || !allowedOrigins.includes(origin))) {
        sendJson(response, 403, { error: 'Irrigation control is only available to the configured dashboard origin.' }, origin)
        return
      }

      let payload
      try {
        payload = await readJsonBody(request)
      } catch (error) {
        sendJson(response, 400, { error: error.message }, origin)
        return
      }

      if (typeof payload?.running !== 'boolean') {
        sendJson(response, 400, { error: 'running must be a boolean.' }, origin)
        return
      }

      irrigationRunning = payload.running
      sendJson(response, 202, { running: irrigationRunning }, origin)
      return
    }

    if (url.pathname === '/api/readings' && request.method === 'GET') {
      const requestedLimit = Number(url.searchParams.get('limit') ?? 500)
      const rangeHours = Number(url.searchParams.get('rangeHours') ?? 24)
      if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > MAX_HISTORY_SIZE) {
        sendJson(response, 400, { error: `limit must be an integer from 1 to ${MAX_HISTORY_SIZE}.` }, origin)
        return
      }
      if (!Number.isInteger(rangeHours) || rangeHours < 1 || rangeHours > 168) {
        sendJson(response, 400, { error: 'rangeHours must be an integer from 1 to 168.' }, origin)
        return
      }

      const rangeStart = Date.now() - rangeHours * 60 * 60 * 1000
      const rangeReadings = history.filter(
        (reading) => Date.parse(reading.timestamp) >= rangeStart,
      )
      const readings = rangeReadings.length <= requestedLimit
        ? rangeReadings
        : requestedLimit === 1
          ? [rangeReadings.at(-1)]
          : Array.from({ length: requestedLimit }, (_, index) =>
              rangeReadings[
                Math.round((index * (rangeReadings.length - 1)) / (requestedLimit - 1))
              ],
            )

      sendJson(response, 200, {
        latest: history.at(-1) ?? null,
        readings,
      }, origin)
      return
    }

    if (url.pathname === '/api/readings' && request.method === 'POST') {
      if (!hasWriteAccess(request, writeToken)) {
        sendJson(response, 401, { error: 'A valid bearer token is required to submit readings.' }, origin)
        return
      }

      let payload
      try {
        payload = await readJsonBody(request)
      } catch (error) {
        sendJson(response, 400, { error: error.message }, origin)
        return
      }

      const validationError = validateReading(payload)
      if (validationError) {
        sendJson(response, 400, { error: validationError }, origin)
        return
      }

      const record = createReadingRecord(payload)
      history.push(record)
      if (history.length > MAX_HISTORY_SIZE) history.shift()
      sendJson(response, 201, record, origin)
      return
    }

    sendJson(response, 404, { error: 'Route not found.' }, origin)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApiServer().listen(port, host, () => {
    console.log(`Sensor API listening on http://${host}:${port}`)
  })
}
