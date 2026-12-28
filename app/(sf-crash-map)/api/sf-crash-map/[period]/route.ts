import { PHASE_PRODUCTION_BUILD } from 'next/constants'

import {
  buildSfCrashMapPeriod,
  type DataSfCrashProperties,
  type SfCrashMapFeatureCollection,
  type SfCrashMapPeriodKey,
} from '../../../_lib/data'

// The DataSF download is far over the 2 MB fetch cache limit, so cache each finished response
// instead: built at deploy time, then refreshed in the background once a day.
export const dynamic = 'force-static'
export const revalidate = 86400

const DATA_SF_DOMAIN = 'https://data.sf.gov'
const CRASH_DATASET_ID = 'ubvf-ztfx'
const DATA_SF_TIMEOUT_MS = 45_000
const periodKeys: SfCrashMapPeriodKey[] = ['last12', 'last3', 'since2020']

const crashQuery = {
  $select:
    'unique_id,primary_rd,secondary_rd,collision_severity,dph_col_grp_description,party1_type,party2_type,accident_year,collision_date,analysis_neighborhood,supervisor_district,data_loaded_at,point',
  $where: "accident_year >= '2020'",
  $limit: '50000',
}

export async function generateStaticParams() {
  try {
    await fetchGeoJson(CRASH_DATASET_ID, { ...crashQuery, $limit: '1' })
    return periodKeys.map((period) => ({ period }))
  } catch (error) {
    // An empty list keeps the route cacheable, so each period is stored on its first request.
    // Prerendering an error response instead would turn caching off until the next deploy.
    console.warn('SF Crash Map skipped prerendering because DataSF is unavailable.', error)
    return []
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ period: string }> }) {
  const { period } = await params
  const periodKey = periodKeys.find((key) => key === period)
  if (!periodKey) {
    return Response.json({ error: 'Unknown SF Crash Map period.' }, { status: 404 })
  }

  try {
    const crashes = await fetchGeoJson<DataSfCrashProperties>(CRASH_DATASET_ID, crashQuery)
    return Response.json(buildSfCrashMapPeriod({ crashes, periodKey }))
  } catch (error) {
    // Throwing keeps the last good response in the cache. During a build it would fail the
    // deploy, so return an error instead.
    if (process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD) throw error

    console.warn(`SF Crash Map skipped prerendering ${periodKey}.`, error)
    return Response.json({ error: 'Failed to load SF Crash Map data.' }, { status: 502 })
  }
}

async function fetchGeoJson<TProperties extends Record<string, unknown>>(
  datasetId: string,
  query: Record<string, string>
): Promise<SfCrashMapFeatureCollection<TProperties>> {
  const url = new URL(`/resource/${datasetId}.geojson`, DATA_SF_DOMAIN)
  Object.entries(query).forEach(([key, value]) => {
    url.searchParams.set(key, value)
  })

  const headers: Record<string, string> = {
    Accept: 'application/geo+json, application/json',
  }
  const appToken = process.env.SOCRATA_APP_TOKEN
  if (appToken) {
    headers['X-App-Token'] = appToken
  }

  const response = await fetch(url, {
    headers,
    cache: 'no-store',
    signal: AbortSignal.timeout(DATA_SF_TIMEOUT_MS),
  })

  if (!response.ok) {
    throw new Error(`DataSF ${datasetId} returned ${response.status}`)
  }

  const payload = (await response.json()) as SfCrashMapFeatureCollection<TProperties>
  if (!Array.isArray(payload.features) || payload.features.length === 0) {
    throw new Error(`DataSF ${datasetId} returned no records`)
  }

  return { type: 'FeatureCollection', features: payload.features }
}
