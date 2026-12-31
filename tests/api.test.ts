/// <reference types="@cloudflare/workers-types" />
/**
 * 報告API（Functions側）の堅牢化テスト（Issue #33）
 * - questionId 正規表現と実コンテンツ全IDの一致
 * - rateLimit の境界（回数・窓・バケツ上限退避）
 * - safeEqual / isAuthorizedAdmin
 * - POST の検証分岐（不正questionId/category/message長/非JSON/巨大body/CAPTCHA失敗/正常系）
 * Workers の ctx（request/env/DB）はモックする。環境は vitest node（vitest.config.ts）
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buckets,
  isAuthorizedAdmin,
  MAX_BUCKETS,
  rateLimit,
  safeEqual,
  verifyCaptcha,
  type Env,
} from '../functions/api/_lib'
import { MAX_REPORT_BODY_BYTES, onRequestPost, QUESTION_ID_PATTERN } from '../functions/api/reports'
import { onRequestPatch } from '../functions/api/reports/[id]'
import { questions } from '../src/content/questions'

/* ---------- questionId 正規表現 ---------- */

describe('QUESTION_ID_PATTERN（保存する問題IDの形式）', () => {
  it('実コンテンツの全問題IDがパターンに一致する', () => {
    expect(questions.length).toBeGreaterThan(0)
    for (const q of questions) {
      expect(QUESTION_ID_PATTERN.test(q.id), q.id).toBe(true)
    }
  })

  it('正しい形式を受け付ける', () => {
    expect(QUESTION_ID_PATTERN.test('q-soc-1')).toBe(true)
    expect(QUESTION_ID_PATTERN.test('q-net-12')).toBe(true)
    expect(QUESTION_ID_PATTERN.test('q-pro-123')).toBe(true)
    expect(QUESTION_ID_PATTERN.test('q-dat-72')).toBe(true)
  })

  it('不正なIDは拒否される', () => {
    const bad = ['q-xxx-1', 'q-soc-', 'q-soc-1234', 'Q-soc-1', ' q-soc-1', 'q-soc-1 ', 'q-soc-1\n', 'q-soc--1', 'q-soc-01x', '']
    for (const value of bad) {
      expect(QUESTION_ID_PATTERN.test(value), JSON.stringify(value)).toBe(false)
    }
  })
})

/* ---------- rateLimit ---------- */

describe('rateLimit（簡易バケツ）', () => {
  beforeEach(() => {
    buckets.clear()
  })

  it('上限までは ok、超過すると retryAfter つきで拒否される（既存の制限挙動）', () => {
    const key = `t-${crypto.randomUUID()}`
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000).ok).toBe(true)
    const over = rateLimit(key, 3, 60_000)
    expect(over.ok).toBe(false)
    if (!over.ok) {
      expect(over.retryAfter).toBeGreaterThanOrEqual(1)
      expect(over.retryAfter).toBeLessThanOrEqual(60)
    }
  })

  it('窓の期限が切れると再び ok になる', async () => {
    const key = `t-${crypto.randomUUID()}`
    expect(rateLimit(key, 1, 50).ok).toBe(true)
    expect(rateLimit(key, 1, 50).ok).toBe(false)
    await new Promise((r) => setTimeout(r, 70))
    expect(rateLimit(key, 1, 50).ok).toBe(true)
  })

  it('バケツ上限では期限切れでなくても古い順に退避し、サイズが上限を超えない', () => {
    buckets.clear()
    const windowMs = 3_600_000
    for (let i = 0; i < MAX_BUCKETS + 50; i++) {
      expect(rateLimit(`evict-${i}`, 10, windowMs).ok).toBe(true)
    }
    expect(buckets.size).toBeLessThanOrEqual(MAX_BUCKETS)
    // 退避後も新しいキーは受け付ける（無制限に膨らまない）
    expect(rateLimit('evict-new', 10, windowMs).ok).toBe(true)
    expect(buckets.size).toBeLessThanOrEqual(MAX_BUCKETS)
    // 最も古いバケツは退避済みなので、同じキーでも新規バケツとして ok になる
    expect(rateLimit('evict-0', 10, windowMs).ok).toBe(true)
  })
})

/* ---------- safeEqual / isAuthorizedAdmin ---------- */

describe('safeEqual', () => {
  it('一致する文字列だけ true', () => {
    expect(safeEqual('abc', 'abc')).toBe(true)
    expect(safeEqual('', '')).toBe(true)
    expect(safeEqual('トークン', 'トークン')).toBe(true)
    expect(safeEqual('abc', 'abd')).toBe(false)
    expect(safeEqual('トークン', 'トークソ')).toBe(false)
  })

  it('長さが異なれば false', () => {
    expect(safeEqual('abc', 'abcd')).toBe(false)
    expect(safeEqual('abcd', 'abc')).toBe(false)
    expect(safeEqual('', 'a')).toBe(false)
  })
})

describe('isAuthorizedAdmin（Bearer ADMIN_TOKEN 照合）', () => {
  const env = { ADMIN_TOKEN: 'admin-secret' } as unknown as Env

  it('一致するトークンのみ true', () => {
    expect(isAuthorizedAdmin(new Headers({ Authorization: 'Bearer admin-secret' }), env)).toBe(true)
    expect(isAuthorizedAdmin(new Headers({ Authorization: 'Bearer wrong' }), env)).toBe(false)
    // 接頭辞だけ一致・長さが違うケースも false
    expect(isAuthorizedAdmin(new Headers({ Authorization: 'Bearer admin-secret-x' }), env)).toBe(false)
    expect(isAuthorizedAdmin(new Headers({ Authorization: 'Bearer admin' }), env)).toBe(false)
  })

  it('ヘッダが無い・Bearer でない・ADMIN_TOKEN 未設定なら false', () => {
    expect(isAuthorizedAdmin(new Headers(), env)).toBe(false)
    expect(isAuthorizedAdmin(new Headers({ Authorization: 'Basic admin-secret' }), env)).toBe(false)
    expect(isAuthorizedAdmin(new Headers({ Authorization: 'Bearer admin-secret' }), {} as unknown as Env)).toBe(false)
  })
})

/* ---------- verifyCaptcha ---------- */

describe('verifyCaptcha（hCaptcha siteverify）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const stubSiteverify = (payload: unknown, status = 200) => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(payload), { status }))
  }

  it('success:true なら true', async () => {
    stubSiteverify({ success: true })
    expect(await verifyCaptcha('token', 'secret')).toBe(true)
  })

  it('success:false や HTTPエラーなら false（保存しない）', async () => {
    stubSiteverify({ success: false })
    expect(await verifyCaptcha('token', 'secret')).toBe(false)
    stubSiteverify({ error: 'server' }, 500)
    expect(await verifyCaptcha('token', 'secret')).toBe(false)
  })

  it('expectedHostname がある場合、許可リスト外の hostname は false', async () => {
    stubSiteverify({ success: true, hostname: 'other.example' })
    expect(await verifyCaptcha('token', 'secret', null, 'jouhou.branchead.com')).toBe(false)
    expect(await verifyCaptcha('token', 'secret', null, 'other.example, jouhou.branchead.com')).toBe(true)
  })

  it('fetch にはタイムアウト用の AbortSignal が渡される', async () => {
    let seen: RequestInit | undefined
    vi.stubGlobal('fetch', async (_url: unknown, init?: RequestInit) => {
      seen = init
      return new Response(JSON.stringify({ success: true }), { status: 200 })
    })
    expect(await verifyCaptcha('token', 'secret')).toBe(true)
    expect(seen?.signal).toBeInstanceOf(AbortSignal)
  })

  it('タイムアウトしたら検証失敗として false を返す', async () => {
    vi.stubGlobal(
      'fetch',
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason ?? new Error('aborted')))
        }),
    )
    // 既定は 5000ms。テストでは短いタイムアウトで検証する
    await expect(verifyCaptcha('token', 'secret', null, undefined, 50)).resolves.toBe(false)
  })
})

/* ---------- POST /api/reports の検証分岐（ctx はモック） ---------- */

describe('onRequestPost（報告API POST）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  type BoundCall = { sql: string; values: unknown[] }

  function mockDb() {
    const calls: BoundCall[] = []
    const db = {
      prepare(sql: string) {
        return {
          bind(...values: unknown[]) {
            return {
              run: async () => {
                calls.push({ sql, values })
                return { meta: { changes: 1 } }
              },
            }
          },
        }
      },
    }
    return { db: db as unknown as Env['DB'], calls }
  }

  const stubCaptchaOk = () => {
    // makeEnv の HCAPTCHA_HOSTNAME と一致する hostname を返す
    vi.stubGlobal(
      'fetch',
      async () => new Response(JSON.stringify({ success: true, hostname: 'jouhou.branchead.com' }), { status: 200 }),
    )
  }

  let ipSeq = 0
  function postRequest(body: string, extraHeaders: Record<string, string> = {}): Request {
    ipSeq += 1
    // レート制限（10分10件）にかからないよう、テストごとに別IPを使う
    return new Request('https://jouhou.branchead.com/api/reports', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'CF-Connecting-IP': `10.0.0.${ipSeq}`, ...extraHeaders },
      body,
    })
  }

  function makeCtx(request: Request, env: Env) {
    return { request, env } as unknown as Parameters<typeof onRequestPost>[0]
  }

  const validBody = JSON.stringify({ questionId: 'q-soc-1', category: 'typo', message: 'テスト報告です', captchaToken: 'tok' })

  function makeEnv(db: Env['DB']): Env {
    return { DB: db, HCAPTCHA_SECRET: 'secret', HCAPTCHA_HOSTNAME: 'jouhou.branchead.com' } as unknown as Env
  }

  it('正常系: CAPTCHA検証に成功したら 201 で D1 に1件保存する', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const res = await onRequestPost(makeCtx(postRequest(validBody), makeEnv(db)))
    expect(res.status).toBe(201)
    const data = (await res.json()) as { id?: unknown; createdAt?: unknown }
    expect(typeof data.id).toBe('string')
    expect(typeof data.createdAt).toBe('string')
    expect(calls.length).toBe(1)
    expect(calls[0].values[1]).toBe('q-soc-1')
    expect(calls[0].values[2]).toBe('typo')
  })

  it('不正な questionId は 400（保存しない）', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const body = JSON.stringify({ questionId: 'q-xxx-1', category: 'typo', message: 'm', captchaToken: 'tok' })
    const res = await onRequestPost(makeCtx(postRequest(body), makeEnv(db)))
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('問題IDが正しくありません。')
    expect(calls.length).toBe(0)
  })

  it('不正な category は 400', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const body = JSON.stringify({ questionId: 'q-soc-1', category: '誤字・脱字', message: 'm', captchaToken: 'tok' })
    const res = await onRequestPost(makeCtx(postRequest(body), makeEnv(db)))
    expect(res.status).toBe(400)
    expect(calls.length).toBe(0)
  })

  it('message が空または2000文字超は 400、2000文字ちょうどは受理される', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = makeEnv(db)
    const empty = await onRequestPost(
      makeCtx(postRequest(JSON.stringify({ questionId: 'q-soc-1', category: 'other', message: '   ', captchaToken: 't' })), env),
    )
    expect(empty.status).toBe(400)
    const tooLong = await onRequestPost(
      makeCtx(postRequest(JSON.stringify({ questionId: 'q-soc-1', category: 'other', message: 'あ'.repeat(2001), captchaToken: 't' })), env),
    )
    expect(tooLong.status).toBe(400)
    const justOk = await onRequestPost(
      makeCtx(postRequest(JSON.stringify({ questionId: 'q-soc-1', category: 'other', message: 'あ'.repeat(2000), captchaToken: 't' })), env),
    )
    expect(justOk.status).toBe(201)
    expect(calls.length).toBe(1)
  })

  it('JSONでない body は 400', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const res = await onRequestPost(makeCtx(postRequest('this is not json{'), makeEnv(db)))
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('リクエストの形式が正しくありません。')
    expect(calls.length).toBe(0)
  })

  it('Content-Length が上限超過なら body を読まず 413', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    // body はわざと不正なJSONにする（読まれていれば 400 になるはずなので 413 なら読んでいない証拠）
    const res = await onRequestPost(
      makeCtx(postRequest('not-json{', { 'content-length': String(MAX_REPORT_BODY_BYTES + 1) }), makeEnv(db)),
    )
    expect(res.status).toBe(413)
    expect(calls.length).toBe(0)
  })

  it('Content-Length が上限ちょうどならサイズガードは通過する（境界）', async () => {
    stubCaptchaOk()
    const { db } = mockDb()
    const body = JSON.stringify({ questionId: 'bad-id', category: 'typo', message: 'm', captchaToken: 't' })
    const res = await onRequestPost(
      makeCtx(postRequest(body, { 'content-length': String(MAX_REPORT_BODY_BYTES) }), makeEnv(db)),
    )
    // サイズではなく questionId で 400 になることを確認
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('問題IDが正しくありません。')
  })

  it('CAPTCHA検証失敗時は 403 で保存しない', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ success: false }), { status: 200 }))
    const { db, calls } = mockDb()
    const res = await onRequestPost(makeCtx(postRequest(validBody), makeEnv(db)))
    expect(res.status).toBe(403)
    expect(calls.length).toBe(0)
  })
})

/* ---------- PATCH /api/reports/:id の検証分岐（ctx はモック） ---------- */

describe('onRequestPatch（報告API PATCH）', () => {
  beforeEach(() => {
    buckets.clear()
  })

  function mockDb(changes = 1) {
    const calls: { sql: string; values: unknown[] }[] = []
    const db = {
      prepare(sql: string) {
        return {
          bind(...values: unknown[]) {
            return {
              run: async () => {
                calls.push({ sql, values })
                return { meta: { changes } }
              },
            }
          },
        }
      },
    }
    return { db: db as unknown as Env['DB'], calls }
  }

  let ipSeq = 0
  function patchRequest(body: string, extraHeaders: Record<string, string> = {}): Request {
    ipSeq += 1
    // レート制限（1分30件）にかからないよう、テストごとに別IPを使う
    return new Request('https://jouhou.branchead.com/api/reports/abc', {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        'CF-Connecting-IP': `10.1.0.${ipSeq}`,
        Authorization: 'Bearer admin-secret',
        ...extraHeaders,
      },
      body,
    })
  }

  function makeCtx(request: Request, env: Env) {
    return { request, env, params: { id: 'abc' } } as unknown as Parameters<typeof onRequestPatch>[0]
  }

  const baseEnv = { ADMIN_TOKEN: 'admin-secret' } as unknown as Env

  it('Content-Length が上限を超える場合は body を読まず 413', async () => {
    const { db, calls } = mockDb()
    // body はわざと不正なJSONにする（読まれていれば 400 になるはずなので 413 なら読んでいない証拠）
    const res = await onRequestPatch(
      makeCtx(patchRequest('not-json{', { 'content-length': String(MAX_REPORT_BODY_BYTES + 1) }), { ...baseEnv, DB: db }),
    )
    expect(res.status).toBe(413)
    expect(calls.length).toBe(0)
  })

  it('管理トークンが一致しなければ 401 で更新しない', async () => {
    const { db, calls } = mockDb()
    const req = patchRequest(JSON.stringify({ status: 'resolved' }), { Authorization: 'Bearer wrong' })
    const res = await onRequestPatch(makeCtx(req, { ...baseEnv, DB: db }))
    expect(res.status).toBe(401)
    expect(calls.length).toBe(0)
  })

  it('ADMIN_TOKEN 未設定なら fail-closed で 401', async () => {
    const { db, calls } = mockDb()
    const res = await onRequestPatch(makeCtx(patchRequest(JSON.stringify({ status: 'resolved' })), { DB: db } as unknown as Env))
    expect(res.status).toBe(401)
    expect(calls.length).toBe(0)
  })

  it('status が不正なら 400 で更新しない', async () => {
    const { db, calls } = mockDb()
    const res = await onRequestPatch(makeCtx(patchRequest(JSON.stringify({ status: 'x' })), { ...baseEnv, DB: db }))
    expect(res.status).toBe(400)
    expect(calls.length).toBe(0)
  })

  it('正常系: 200 で status を更新する', async () => {
    const { db, calls } = mockDb(1)
    const res = await onRequestPatch(
      makeCtx(patchRequest(JSON.stringify({ status: 'resolved' })), { ...baseEnv, DB: db }),
    )
    expect(res.status).toBe(200)
    expect(calls.length).toBe(1)
    expect(calls[0].values).toEqual(['resolved', 'abc'])
  })

  it('対象が存在しない場合は 404', async () => {
    const { db } = mockDb(0)
    const res = await onRequestPatch(
      makeCtx(patchRequest(JSON.stringify({ status: 'open' })), { ...baseEnv, DB: db }),
    )
    expect(res.status).toBe(404)
  })
})

/* ---------- body 読込の上限（Content-Length が無い/実際と異なる場合の回帰テスト） ---------- */

describe('readJsonBody による上限つき body 読込（POST/PATCH 共通）', () => {
  beforeEach(() => {
    buckets.clear()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  let ipSeq = 0
  function streamRequest(url: string, method: string, bodyText: string, extraHeaders: Record<string, string> = {}): Request {
    ipSeq += 1
    // ストリーム body にすると content-length ヘッダが付かない（チャンク転送相当）
    const bytes = new TextEncoder().encode(bodyText)
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes)
        controller.close()
      },
    })
    return new Request(url, {
      method,
      headers: { 'content-type': 'application/json', 'CF-Connecting-IP': `10.9.0.${ipSeq}`, ...extraHeaders },
      body: stream,
      duplex: 'half',
    } as RequestInit)
  }

  function mockDb() {
    const calls: { sql: string; values: unknown[] }[] = []
    const db = {
      prepare(sql: string) {
        return {
          bind(...values: unknown[]) {
            return {
              run: async () => {
                calls.push({ sql, values })
                return { meta: { changes: 1 } }
              },
            }
          },
        }
      },
    }
    return { db: db as unknown as Env['DB'], calls }
  }

  const postEnv = (db: Env['DB']) =>
    ({ DB: db, HCAPTCHA_SECRET: 'secret', HCAPTCHA_HOSTNAME: 'jouhou.branchead.com' }) as unknown as Env
  const patchEnv = (db: Env['DB']) => ({ DB: db, ADMIN_TOKEN: 'admin-secret' }) as unknown as Env

  it('POST: content-length 無しで上限超の body は 413（保存しない）', async () => {
    const { db, calls } = mockDb()
    const big = 'x'.repeat(MAX_REPORT_BODY_BYTES + 1)
    const req = streamRequest('https://jouhou.branchead.com/api/reports', 'POST', big)
    const res = await onRequestPost({ request: req, env: postEnv(db) } as unknown as Parameters<typeof onRequestPost>[0])
    expect(res.status).toBe(413)
    expect(calls.length).toBe(0)
  })

  it('POST: content-length 無しでも上限以内の正常 JSON は従来どおり処理される（不正IDで 400）', async () => {
    const { db, calls } = mockDb()
    const body = JSON.stringify({ questionId: 'bad-id', category: 'typo', message: 'm', captchaToken: 't' })
    const req = streamRequest('https://jouhou.branchead.com/api/reports', 'POST', body)
    const res = await onRequestPost({ request: req, env: postEnv(db) } as unknown as Parameters<typeof onRequestPost>[0])
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('問題IDが正しくありません。')
    expect(calls.length).toBe(0)
  })

  it('PATCH: content-length が実際より小さくても上限超の body は 413（更新しない）', async () => {
    const { db, calls } = mockDb()
    const big = 'y'.repeat(MAX_REPORT_BODY_BYTES + 1)
    const req = streamRequest('https://jouhou.branchead.com/api/reports/abc', 'PATCH', big, {
      'content-length': '10',
      Authorization: 'Bearer admin-secret',
    })
    const res = await onRequestPatch({
      request: req,
      env: patchEnv(db),
      params: { id: 'abc' },
    } as unknown as Parameters<typeof onRequestPatch>[0])
    expect(res.status).toBe(413)
    expect(calls.length).toBe(0)
  })

  it('PATCH: 上限以内の非 JSON body は従来どおり 400', async () => {
    const { db, calls } = mockDb()
    const req = streamRequest('https://jouhou.branchead.com/api/reports/abc', 'PATCH', 'not-json{', {
      Authorization: 'Bearer admin-secret',
    })
    const res = await onRequestPatch({
      request: req,
      env: patchEnv(db),
      params: { id: 'abc' },
    } as unknown as Parameters<typeof onRequestPatch>[0])
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('リクエストの形式が正しくありません。')
    expect(calls.length).toBe(0)
  })
})
