import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createApiServer } from './index.js'

const server = createApiServer({ writeToken: 'test-write-token' })
let baseUrl

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
})

test('accepts a valid device reading and returns it in the snapshot', async () => {
  const payload = {
    deviceId: 'tomato-bed-01',
    soilMoisture: 63.5,
    temperature: 24.2,
    humidity: 72,
    soilPH: 6.7,
    nitrogen: 80,
    phosphorus: 55,
    potassium: 67,
    rainProbability: 12,
  }
  const postResponse = await fetch(`${baseUrl}/api/readings`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer test-write-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  assert.equal(postResponse.status, 201)
  const posted = await postResponse.json()
  assert.equal(posted.deviceId, payload.deviceId)
  assert.ok(Number.isFinite(Date.parse(posted.timestamp)))

  const getResponse = await fetch(`${baseUrl}/api/readings?limit=1`)
  assert.equal(getResponse.status, 200)
  const snapshot = await getResponse.json()
  assert.deepEqual(snapshot.latest, posted)
  assert.deepEqual(snapshot.readings, [posted])
})

test('samples a long history while retaining the latest reading', async () => {
  const before = await fetch(`${baseUrl}/api/readings?limit=10`).then((response) => response.json())
  for (const index of [1, 2, 3]) {
    const response = await fetch(`${baseUrl}/api/readings`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-write-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deviceId: `sample-${index}`,
        soilMoisture: 60 + index,
        temperature: 22,
        humidity: 70,
        soilPH: 6.7,
        nitrogen: 80,
        phosphorus: 55,
        potassium: 67,
        rainProbability: 12,
      }),
    })
    assert.equal(response.status, 201)
  }

  const response = await fetch(`${baseUrl}/api/readings?limit=2&rangeHours=24`)
  const snapshot = await response.json()
  assert.equal(snapshot.readings.length, 2)
  assert.equal(snapshot.readings[0].deviceId, before.readings[0].deviceId)
  assert.equal(snapshot.readings[1].deviceId, 'sample-3')
  assert.equal(snapshot.latest.deviceId, 'sample-3')
})

test('rejects invalid sensor values with a useful error', async () => {
  const response = await fetch(`${baseUrl}/api/readings`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer test-write-token',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      deviceId: 'tomato-bed-01',
      soilMoisture: 140,
      temperature: 24,
      humidity: 72,
      soilPH: 6.7,
      nitrogen: 80,
      phosphorus: 55,
      potassium: 67,
      rainProbability: 12,
    }),
  })
  assert.equal(response.status, 400)
  assert.match((await response.json()).error, /soilMoisture/)
})

test('rejects device writes without the bearer token', async () => {
  const response = await fetch(`${baseUrl}/api/readings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
  assert.equal(response.status, 401)
  assert.match((await response.json()).error, /bearer token/)
})

test('accepts irrigation start and stop requests and exposes state to the device', async () => {
  const startResponse = await fetch(`${baseUrl}/api/irrigation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ running: true }),
  })
  assert.equal(startResponse.status, 202)
  assert.deepEqual(await startResponse.json(), { running: true })

  const unauthorizedPoll = await fetch(`${baseUrl}/api/irrigation?device=1`)
  assert.equal(unauthorizedPoll.status, 401)

  const devicePoll = await fetch(`${baseUrl}/api/irrigation?device=1`, {
    headers: { Authorization: 'Bearer test-write-token' },
  })
  assert.deepEqual(await devicePoll.json(), { running: true })

  const stopResponse = await fetch(`${baseUrl}/api/irrigation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ running: false }),
  })
  assert.equal(stopResponse.status, 202)
  assert.deepEqual(await stopResponse.json(), { running: false })
})

test('rejects irrigation requests without a boolean running state', async () => {
  const response = await fetch(`${baseUrl}/api/irrigation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ running: 'yes' }),
  })
  assert.equal(response.status, 400)
  assert.match((await response.json()).error, /boolean/)
})

test('reports API health and returns a clear error for unknown routes', async () => {
  const healthResponse = await fetch(`${baseUrl}/api/health`)
  assert.equal(healthResponse.status, 200)
  assert.equal((await healthResponse.json()).status, 'ok')

  const missingResponse = await fetch(`${baseUrl}/api/missing`)
  assert.equal(missingResponse.status, 404)
})
