import { afterEach, describe, expect, it, vi } from 'vitest'

import { generateStaticParams, GET } from '../api/sf-crash-map/[period]/route'

const crash = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [-122.42, 37.77] },
  properties: {
    unique_id: '1',
    accident_year: '2026',
    collision_date: '2026-05-01T00:00:00.000',
    collision_severity: 'Injury (Other Visible)',
    dph_col_grp_description: 'Vehicle(s) Only Involved',
    party1_type: 'Driver',
    party2_type: 'Bicyclist',
    analysis_neighborhood: 'Mission',
    supervisor_district: '9',
    data_loaded_at: '2026-05-02T00:00:00.000',
  },
}

function mockDataSf(features: unknown[], status = 200) {
  const fetchMock = vi.fn(async () => Response.json({ features }, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function get(period: string) {
  return GET(new Request('https://example.com'), { params: Promise.resolve({ period }) })
}

describe('SF Crash Map API', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('counts by party type but sends only the fields the map reads', async () => {
    mockDataSf([crash])

    const { activePeriod, atlas } = await (await get('last12')).json()

    expect(activePeriod).toBe('last12')
    expect(atlas.stats.pedBikeCrashCount).toBe(1)
    expect(atlas.crashes.features).toEqual([
      {
        type: 'Feature',
        geometry: crash.geometry,
        properties: {
          unique_id: '1',
          collision_date: '2026-05-01T00:00:00.000',
          collision_severity: 'Injury (Other Visible)',
          dph_col_grp_description: 'Vehicle(s) Only Involved',
          crashKind: 'ped-bike',
          isPedBike: true,
          neighborhoodId: 'mission',
          neighborhoodName: 'Mission',
        },
      },
    ])
  })

  it('rejects unknown periods without calling DataSF', async () => {
    const fetchMock = mockDataSf([crash])

    expect((await get('last99')).status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['an error', [], 503],
    ['no records', [], 200],
  ])('throws when DataSF returns %s, so the cached copy is kept', async (_, features, status) => {
    mockDataSf(features, status)

    await expect(get('last3')).rejects.toThrow('DataSF')
  })

  it('does not fail the build when DataSF is down', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-build')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockDataSf([], 503)

    expect((await get('last3')).status).toBe(502)
  })

  it('prerenders every period only when DataSF is up', async () => {
    mockDataSf([crash])
    expect(await generateStaticParams()).toEqual([
      { period: 'last12' },
      { period: 'last3' },
      { period: 'since2020' },
    ])

    vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockDataSf([], 503)
    expect(await generateStaticParams()).toEqual([])
  })
})
