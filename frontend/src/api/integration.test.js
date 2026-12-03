import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { spawn } from 'child_process'
import { resolve } from 'path'

const API_BASE = process.env.VITE_API_BASE || 'http://localhost:8000'
let backendProcess = null
let auth = {}

// /jobs needs a JWT since the auth system landed: register a throwaway user and log in.
// plumber boxes scalars, so the token arrives as ["..."].
async function login() {
  const email = `integration-${Date.now()}@example.com`
  const password = 'Integration-test-1'
  const json = { 'Content-Type': 'application/json' }
  const reg = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST', headers: json,
    body: JSON.stringify({ email, password, name: 'Integration test', organization: '' }),
  })
  if (!reg.ok) throw new Error(`register failed: HTTP ${reg.status}`)
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST', headers: json, body: JSON.stringify({ email, password }),
  })
  if (!res.ok) throw new Error(`login failed: HTTP ${res.status}`)
  const { token } = await res.json()
  return { Authorization: `Bearer ${[].concat(token)[0]}` }
}

async function isBackendUp() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

async function waitForBackend(maxWaitMs = 30000) {
  const start = Date.now()
  while (Date.now() - start < maxWaitMs) {
    if (await isBackendUp()) return true
    await new Promise(r => setTimeout(r, 500))
  }
  return false
}

beforeAll(async () => {
  if (!(await isBackendUp())) await startBackend()
  auth = await login()
}, 35000)

async function startBackend() {
  const backendDir = resolve(import.meta.dirname, '../../../backend')
  // Keep auto-started backend on the same port as API_BASE (default 8000)
  const port = new URL(API_BASE).port || '8000'
  backendProcess = spawn('Rscript', ['run.R'], {
    cwd: backendDir,
    stdio: 'ignore',
    detached: false,
    env: { ...process.env, PORT: port },
  })
  backendProcess.on('error', () => { backendProcess = null })

  const ready = await waitForBackend()
  if (!ready && backendProcess) {
    backendProcess.kill()
    backendProcess = null
    throw new Error('Backend failed to start within 30s')
  }
}

afterAll(() => {
  if (backendProcess) {
    backendProcess.kill()
    backendProcess = null
  }
})

describe('Backend API integration', () => {
  it('GET /health returns ok', async () => {
    const res = await fetch(`${API_BASE}/health`)
    expect(res.ok).toBe(true)
    const data = await res.json()
    expect(data).toHaveProperty('status')
  })

  it('GET /jobs returns jobs array', async () => {
    const res = await fetch(`${API_BASE}/jobs`, { headers: auth })
    expect(res.ok).toBe(true)
    const data = await res.json()
    expect(data).toHaveProperty('jobs')
    expect(Array.isArray(data.jobs)).toBe(true)
  })

  it('POST /jobs/demo creates a job', async () => {
    const params = new URLSearchParams({
      job_type: 'vacalibration',
      algorithm: 'InterVA',
      age_group: 'neonate',
      country: 'Mozambique',
      calib_model_type: 'Mmatprior',
      ensemble: 'false',
      n_mcmc: '2000',
      n_burn: '1000',
      n_thin: '1',
    })
    const res = await fetch(`${API_BASE}/jobs/demo?${params}`, { method: 'POST', headers: auth })
    expect(res.ok).toBe(true)
    const data = await res.json()
    expect(data).toHaveProperty('job_id')
  })
})
