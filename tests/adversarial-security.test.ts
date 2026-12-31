/// <reference types="@cloudflare/workers-types" />
/**
 * 敵対的セキュリティテスト（2026-12-31 セキュリティテスト担当）
 * 報告API（functions/api）とクライアント側データの防御が機能していることを、
 *観点別（認可 / 入力検証 / 認証・トークン / レート制限・コスト / 境界値 /その他）に回帰テストする。
 * テストはすべて「通常の入力値による防御確認」であり、 Findings の詳細はここに書かない。
 * Workers の ctx（request/env/DB）はモックする。環境は vitest node（vitest.config.ts）
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import {
  buckets,
  isAuthorizedAdmin,
  MAX_BUCKETS,
  rateLimit,
  safeEqual,
  type Env,
} from '../functions/api/_lib'
import * as reportsApi from '../functions/api/reports'
import { MAX_REPORT_BODY_BYTES, onRequestPost } from '../functions/api/reports'
import * as reportIdApi from '../functions/api/reports/[id]'
import { onRequestPatch } from '../functions/api/reports/[id]'
import { onRequestGet } from '../functions/api/reports'
import { loadAdminToken, saveAdminToken } from '../src/lib/report'
import { emptyStore, loadFromStorage, storeSchema, settingsSchema, CORRUPT_KEY_SUFFIX } from '../src/lib/store'

const HOST = 'jouhou.branchead.com'
const ADMIN = 'admin-secret-0123456789'

/* ---------- 共通モック ---------- */

type BoundCall = { sql: string; values: unknown[]; method: 'run' | 'all' }

function mockDb(changes = 1) {
  const calls: BoundCall[] = []
  const db = {
    prepare(sql: string) {
      return {
        bind(...values: unknown[]) {
          return {
            run: async () => {
              calls.push({ sql, values, method: 'run' })
              return { meta: { changes } }
            },
            all: async () => {
              calls.push({ sql, values, method: 'all' })
              return { results: [] }
            },
          }
        },
        all: async () => {
          calls.push({ sql, values: [], method: 'all' })
          return { results: [] }
        },
      }
    },
  }
  return { db: db as unknown as Env['DB'], calls }
}

let fetchCount = 0
function stubCaptchaOk() {
  fetchCount = 0
  vi.stubGlobal(
    'fetch',
    async () => {
      fetchCount += 1
      return new Response(JSON.stringify({ success: true, hostname: HOST }), { status: 200 })
    },
  )
}

let ipSeq = 0
function req(
  url: string,
  method: string,
  body?: string,
  headers: Record<string, string> = {},
  ip?: string,
): Request {
  ipSeq += 1
  return new Request(url, {
    method,
    headers: {
      'content-type': 'application/json',
      'CF-Connecting-IP': ip ?? `10.20.0.${ipSeq % 250}`,
      ...headers,
    },
    body,
  })
}

const postCtx = (request: Request, env: Env) =>
  ({ request, env }) as unknown as Parameters<typeof onRequestPost>[0]
const getCtx = (request: Request, env: Env) =>
  ({ request, env }) as unknown as Parameters<typeof onRequestGet>[0]
const patchCtx = (request: Request, env: Env, id: string) =>
  ({ request, env, params: { id } }) as unknown as Parameters<typeof onRequestPatch>[0]

const postEnv = (db: Env['DB']): Env =>
  ({ DB: db, HCAPTCHA_SECRET: 'hc-secret', HCAPTCHA_HOSTNAME: HOST }) as unknown as Env
const adminEnv = (db: Env['DB']): Env => ({ DB: db, ADMIN_TOKEN: ADMIN }) as unknown as Env

const validBody = JSON.stringify({
  questionId: 'q-soc-1',
  category: 'typo',
  message: 'テスト報告です',
  captchaToken: 'tok',
})

beforeEach(() => {
  buckets.clear()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

/* ---------- 観点1: 認可・IDOR/BOLA（管理系API） ---------- */

describe('観点1: 管理系APIの認可', () => {
  it('GET: 認証ヘッダなし・誤トークン・別スキーム・空・接尾辞付きはすべて同一の 401（判別不可）', async () => {
    const { db } = mockDb()
    const env = adminEnv(db)
    const variants: (Record<string, string> | undefined)[] = [
      undefined,
      { Authorization: 'Bearer wrong-token' },
      { Authorization: `Basic ${ADMIN}` },
      { Authorization: 'Bearer ' },
      { Authorization: 'bearer ' + ADMIN },
      { Authorization: `Bearer ${ADMIN} extra` },
      { Authorization: `Bearer ${ADMIN.slice(0, -1)}` },
    ]
    const texts: string[] = []
    for (const v of variants) {
      const res = await onRequestGet(getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, v ?? {}), env))
      expect(res.status).toBe(401)
      texts.push(await res.text())
    }
    // すべて同一の応答本体（エラーメッセージ差によるトークン推測の余地なし）
    expect(new Set(texts).size).toBe(1)
  })

  it('GET: 正しいトークンで 200・報告一覧を返す', async () => {
    const { db, calls } = mockDb()
    const res = await onRequestGet(
      getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }), adminEnv(db)),
    )
    expect(res.status).toBe(200)
    const data = (await res.json()) as { reports?: unknown }
    expect(Array.isArray(data.reports)).toBe(true)
    expect(calls.filter((c) => c.method === 'all').length).toBe(1)
  })

  it('GET: ADMIN_TOKEN 未設定でも fail-closed で 401（素通ししない）', async () => {
    const { db, calls } = mockDb()
    const res = await onRequestGet(
      getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }), { DB: db } as unknown as Env),
    )
    expect(res.status).toBe(401)
    expect(calls.length).toBe(0)
  })

  it('PATCH: 認証なし・誤トークンは 401 で更新せず、ADMIN_TOKEN 未設定でも 401', async () => {
    const { db, calls } = mockDb()
    const noAuth = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/abc`, 'PATCH', JSON.stringify({ status: 'resolved' })), adminEnv(db), 'abc'),
    )
    expect(noAuth.status).toBe(401)
    const wrong = await onRequestPatch(
      patchCtx(
        req(`https://${HOST}/api/reports/abc`, 'PATCH', JSON.stringify({ status: 'resolved' }), { Authorization: 'Bearer nope' }),
        adminEnv(db),
        'abc',
      ),
    )
    expect(wrong.status).toBe(401)
    const noEnv = await onRequestPatch(
      patchCtx(
        req(`https://${HOST}/api/reports/abc`, 'PATCH', JSON.stringify({ status: 'resolved' }), { Authorization: `Bearer ${ADMIN}` }),
        { DB: db } as unknown as Env,
        'abc',
      ),
    )
    expect(noEnv.status).toBe(401)
    expect(calls.length).toBe(0)
  })

  it('PATCH: id の境界（空は 400、64文字は処理へ進む、65文字は 400）', async () => {
    const { db, calls } = mockDb(1)
    const env = adminEnv(db)
    const body = JSON.stringify({ status: 'open' })
    const empty = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/`, 'PATCH', body, { Authorization: `Bearer ${ADMIN}` }), env, ''),
    )
    expect(empty.status).toBe(400)
    const ok64 = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/${'a'.repeat(64)}`, 'PATCH', body, { Authorization: `Bearer ${ADMIN}` }), env, 'a'.repeat(64)),
    )
    expect(ok64.status).toBe(200)
    const over = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/x`, 'PATCH', body, { Authorization: `Bearer ${ADMIN}` }), env, 'a'.repeat(65)),
    )
    expect(over.status).toBe(400)
    expect(calls.length).toBe(1)
  })

  it('メソッド分離: reports は POST/GET のみ、reports/[id] は PATCH のみを export する', () => {
    const r = reportsApi as unknown as Record<string, unknown>
    const i = reportIdApi as unknown as Record<string, unknown>
    expect(typeof r.onRequestPost).toBe('function')
    expect(typeof r.onRequestGet).toBe('function')
    expect(r.onRequestPatch).toBeUndefined()
    expect(r.onRequest).toBeUndefined()
    expect(typeof i.onRequestPatch).toBe('function')
    expect(i.onRequestGet).toBeUndefined()
    expect(i.onRequestPost).toBeUndefined()
    expect(i.onRequest).toBeUndefined()
  })
})

/* ---------- 観点2: 入力検証・XSS・SQLインジェクション ---------- */

describe('観点2: 入力検証（型混乱・汚染・保存データ）', () => {
  it('POST: questionId が形式外（記号混入含む）なら 400 で保存しない', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const badIds = ['q-soc-1" OR "1"="1', "q-soc-1'; DROP TABLE reports;--", 'q-soc-1/../..', 'q-soc-1000', 'q-abc-1']
    for (const id of badIds) {
      const body = JSON.stringify({ questionId: id, category: 'typo', message: 'm', captchaToken: 't' })
      const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', body), postEnv(db)))
      expect(res.status, JSON.stringify(id)).toBe(400)
    }
    expect(calls.length).toBe(0)
    expect(fetchCount).toBe(0) // 形式不正では外部検証も呼ばない
  })

  it('POST: body が配列・文字列・数値・null・真偽値なら 400 で保存しない（型混乱）', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    for (const raw of ['[]', '"text"', '123', 'true', 'null', '[{"questionId":"q-soc-1"}]']) {
      const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', raw), postEnv(db)))
      expect(res.status, raw).toBe(400)
    }
    expect(calls.length).toBe(0)
  })

  it('POST: 特殊キー（__proto__ / constructor）を含む body でもプロトタイプは汚染されず、検証は通常どおり機能する', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const body = JSON.stringify({
      questionId: 'q-soc-1',
      category: 'typo',
      message: 'm',
      captchaToken: 't',
      __proto__: { polluted: true },
      constructor: { prototype: { polluted: true } },
    })
    const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', body), postEnv(db)))
    expect(res.status).toBe(201)
    expect((Object.prototype as Record<string, unknown>).polluted).toBeUndefined()
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(calls.length).toBe(1)
  })

  it('POST: HTML風・制御文字を含む message は加工されずバインド値として保存される（描画は React のテキストとして行われる）', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const message = '<b>見出し</b> & "quote" \u0000\u007F\u{1F600}_END'
    const body = JSON.stringify({ questionId: 'q-net-2', category: 'other', message, captchaToken: 't' })
    const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', body), postEnv(db)))
    expect(res.status).toBe(201)
    expect(calls[0].values[3]).toBe(message)
  })

  it('PATCH: id に SQL 文字列を含めても SQL 文は不変のままバインドされる', async () => {
    const { db, calls } = mockDb(1)
    const evilId = `x' OR '1'='1`
    const res = await onRequestPatch(
      patchCtx(
        req(`https://${HOST}/api/reports/x`, 'PATCH', JSON.stringify({ status: 'resolved' }), { Authorization: `Bearer ${ADMIN}` }),
        adminEnv(db),
        evilId,
      ),
    )
    expect(res.status).toBe(200)
    expect(calls[0].sql).toBe('UPDATE reports SET status = ? WHERE id = ?')
    expect(calls[0].values).toEqual(['resolved', evilId])
  })

  it('静的: src/ に生HTML挿入・innerHTML代入・eval 実行の sink がない', () => {
    const root = fileURLToPath(new URL('../src', import.meta.url))
    const files: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.(ts|tsx)$/.test(name)) files.push(p)
      }
    }
    walk(root)
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) {
      const text = readFileSync(f, 'utf8')
      expect(text, f).not.toMatch(/dangerouslySetInnerHTML\s*[={]/)
      expect(text, f).not.toMatch(/\.innerHTML\s*=/)
      expect(text, f).not.toMatch(/(?<!\w)eval\s*\(/)
      expect(text, f).not.toMatch(/javascript:/i)
    }
  })

  it('静的: _routes.json は Functions を /api/* にのみ限定する', () => {
    const routes = JSON.parse(readFileSync(fileURLToPath(new URL('../public/_routes.json', import.meta.url)), 'utf8')) as {
      include: string[]
      exclude: string[]
    }
    expect(routes.include).toEqual(['/api/*'])
  })
})

/* ---------- 観点3: 認証・トークン（比較・漏洩・fail-closed） ---------- */

describe('観点3: トークン比較と fail-closed', () => {
  it('safeEqual: 大文字小文字・長さ・先頭一致のみの差をすべて false にする', () => {
    expect(safeEqual('AdMiN-Secret-01', 'admin-secret-01')).toBe(false)
    expect(safeEqual(ADMIN, ADMIN + 'x')).toBe(false)
    expect(safeEqual(ADMIN, ADMIN.slice(1))).toBe(false)
    expect(safeEqual(ADMIN, ADMIN)).toBe(true)
  })

  it('isAuthorizedAdmin: 大文字小文字違いのスキーム・余分な空白のみの差は拒否する', () => {
    const env = { ADMIN_TOKEN: ADMIN } as unknown as Env
    expect(isAuthorizedAdmin(new Headers({ Authorization: `bearer ${ADMIN}` }), env)).toBe(false)
    expect(isAuthorizedAdmin(new Headers({ Authorization: `Bearer ${ADMIN}` }), env)).toBe(true)
    expect(isAuthorizedAdmin(new Headers({ Authorization: `Bearer ${ADMIN}\n` }), env)).toBe(true) // trim は認める
    expect(isAuthorizedAdmin(new Headers(), env)).toBe(false)
  })

  it('応答本文にトークン・シークレットが漏洩しない（401/400/403/500/429/413/201/200）', async () => {
    stubCaptchaOk()
    const { db } = mockDb()
    const responses: Response[] = []
    responses.push(await onRequestGet(getCtx(req(`https://${HOST}/api/reports`, 'GET'), adminEnv(db)))) // 401
    responses.push(await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', 'not-json{'), postEnv(db)))) // 400
    responses.push(
      await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), postEnv(db))), // 201
    )
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ success: false }), { status: 200 }))
    responses.push(await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), postEnv(db)))) // 403
    responses.push(
      await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', 'x'.repeat(MAX_REPORT_BODY_BYTES + 1)), postEnv(db))),
    ) // 413
    responses.push(await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST'), { DB: db } as unknown as Env))) // 500
    for (const r of responses) {
      const text = await r.text()
      expect(text).not.toContain(ADMIN)
      expect(text).not.toContain('hc-secret')
    }
  })

  it('POST: D1 未バインドまたは hCaptcha シークレット未設定なら 500 で保存せず外部呼び出しもしない（fail-closed）', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const noDb = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), { HCAPTCHA_SECRET: 's' } as unknown as Env))
    expect(noDb.status).toBe(500)
    const noSecret = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), { DB: db } as unknown as Env))
    expect(noSecret.status).toBe(500)
    expect(calls.length).toBe(0)
    expect(fetchCount).toBe(0)
  })

  it('エラーメッセージは固定文（入力値を織り込まない）', async () => {
    stubCaptchaOk()
    const { db } = mockDb()
    const weird = 'q-???-<>"'
    const body = JSON.stringify({ questionId: weird, category: 'typo', message: 'm', captchaToken: 't' })
    const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', body), postEnv(db)))
    const data = (await res.json()) as { error: string }
    expect(res.status).toBe(400)
    expect(data.error).toBe('問題IDが正しくありません。')
    expect(data.error).not.toContain(weird)
  })
})

/* ---------- 観点4: レート制限・コスト増幅・CAPTCHA ---------- */

describe('観点4: レート制限と1リクエストあたりのコスト', () => {
  it('POST: 同一IPで 11件目は 429（retry-after 付き）。D1書き込み・外部検証はともに超過分では発生しない', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const ip = '10.30.0.1'
    let last: Response | null = null
    for (let i = 0; i < 11; i++) {
      last = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody, {}, ip), env))
    }
    expect(last!.status).toBe(429)
    expect(last!.headers.get('retry-after')).not.toBeNull()
    expect(calls.filter((c) => c.method === 'run').length).toBe(10)
    expect(fetchCount).toBe(10) // siteverify は受理分のみ
  })

  it('POST: 形式不正の body でもレート枠は消費するが、外部検証・D1書き込みは発生しない', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const ip = '10.30.0.2'
    for (let i = 0; i < 11; i++) {
      await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', JSON.stringify({ questionId: 'bad' }), {}, ip), env))
    }
    expect(calls.length).toBe(0)
    expect(fetchCount).toBe(0)
  })

  it('GET: 同一IPで 31回目は 429。拒否分では D1 にアクセスしない', async () => {
    const { db, calls } = mockDb()
    const env = adminEnv(db)
    const ip = '10.30.0.3'
    let last: Response | null = null
    for (let i = 0; i < 31; i++) {
      last = await onRequestGet(getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }, ip), env))
    }
    expect(last!.status).toBe(429)
    expect(calls.length).toBe(30)
  })

  it('PATCH: 同一IPで 31回目は 429。拒否分では D1 を更新しない', async () => {
    const { db, calls } = mockDb(1)
    const env = adminEnv(db)
    const ip = '10.30.0.4'
    const body = JSON.stringify({ status: 'resolved' })
    let last: Response | null = null
    for (let i = 0; i < 31; i++) {
      last = await onRequestPatch(patchCtx(req(`https://${HOST}/api/reports/abc`, 'PATCH', body, { Authorization: `Bearer ${ADMIN}` }, ip), env, 'abc'))
    }
    expect(last!.status).toBe(429)
    expect(calls.length).toBe(30)
  })

  it('POST: 空の captchaToken は 400 で、外部検証（siteverify）を呼ばない', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const body = JSON.stringify({ questionId: 'q-soc-1', category: 'typo', message: 'm', captchaToken: '' })
    const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', body), postEnv(db)))
    expect(res.status).toBe(400)
    expect(fetchCount).toBe(0)
    expect(calls.length).toBe(0)
  })

  it('POST: 正常系では siteverify をちょうど1回・D1書き込みをちょうど1回だけ行う', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), postEnv(db)))
    expect(res.status).toBe(201)
    expect(fetchCount).toBe(1)
    expect(calls.length).toBe(1)
  })

  it('POST: content-length が数値でない場合はサイズ超過扱いにせず、body のパース結果で応答する', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const res = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', 'not-json{', { 'content-length': 'not-a-number' }), postEnv(db)),
    )
    expect(res.status).toBe(400)
    expect(calls.length).toBe(0)
  })

  it('rateLimit: スコープが異なれば別バケツ（POST用とGET用は独立）', () => {
    const ip = '10.30.9.9'
    expect(rateLimit(`reports:create:${ip}`, 1, 60_000).ok).toBe(true)
    expect(rateLimit(`reports:create:${ip}`, 1, 60_000).ok).toBe(false)
    expect(rateLimit(`reports:list:${ip}`, 1, 60_000).ok).toBe(true)
  })
})

/* ---------- 観点5: 境界・不正入力 ---------- */

describe('観点5: 境界値と不正入力', () => {
  it('POST: message は 1文字で受理、非文字列（数値/配列/オブジェクト/null）は 400', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const one = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', JSON.stringify({ questionId: 'q-soc-1', category: 'other', message: 'あ', captchaToken: 't' })), env),
    )
    expect(one.status).toBe(201)
    for (const m of [123, ['m'], { t: 'm' }, null]) {
      const res = await onRequestPost(
        postCtx(req(`https://${HOST}/api/reports`, 'POST', JSON.stringify({ questionId: 'q-soc-1', category: 'other', message: m, captchaToken: 't' })), env),
      )
      expect(res.status).toBe(400)
    }
    expect(calls.length).toBe(1)
  })

  it('POST: message 2000文字は受理、2001文字は 400（境界）', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const at2000 = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', JSON.stringify({ questionId: 'q-dat-1', category: 'layout', message: 'あ'.repeat(2000), captchaToken: 't' })), env),
    )
    expect(at2000.status).toBe(201)
    const over = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', JSON.stringify({ questionId: 'q-dat-1', category: 'layout', message: 'あ'.repeat(2001), captchaToken: 't' })), env),
    )
    expect(over.status).toBe(400)
    expect(calls.length).toBe(1)
  })

  it('POST: category・captchaToken が非文字列または欠落なら 400', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const bodies = [
      JSON.stringify({ questionId: 'q-soc-1', category: 1, message: 'm', captchaToken: 't' }),
      JSON.stringify({ questionId: 'q-soc-1', message: 'm', captchaToken: 't' }),
      JSON.stringify({ questionId: 'q-soc-1', category: 'typo', message: 'm', captchaToken: 42 }),
      JSON.stringify({ questionId: 'q-soc-1', category: 'typo', message: 'm' }),
      JSON.stringify({ category: 'typo', message: 'm', captchaToken: 't' }),
    ]
    for (const b of bodies) {
      const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', b), env))
      expect(res.status).toBe(400)
    }
    expect(calls.length).toBe(0)
    expect(fetchCount).toBe(0)
  })

  it('POST: questionId は形式内の最大番号までは受理し、4桁は 400', async () => {
    stubCaptchaOk()
    const { db } = mockDb()
    const env = postEnv(db)
    const ok999 = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', JSON.stringify({ questionId: 'q-soc-999', category: 'typo', message: 'm', captchaToken: 't' })), env),
    )
    expect(ok999.status).toBe(201)
    const over = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', JSON.stringify({ questionId: 'q-soc-1000', category: 'typo', message: 'm', captchaToken: 't' })), env),
    )
    expect(over.status).toBe(400)
  })

  it('POST: content-type が text/plain でも JSON として処理され、CAPTCHA検証は省略されない', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const res = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody, { 'content-type': 'text/plain' }), postEnv(db)),
    )
    expect(res.status).toBe(201)
    expect(fetchCount).toBe(1)
    expect(calls.length).toBe(1)
  })

  it('POST: 不正JSON・末尾に余分があるJSONは 400', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    for (const raw of ['{', '{"a":1} extra', 'undefined', 'NaN']) {
      const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', raw), postEnv(db)))
      expect(res.status, raw).toBe(400)
    }
    expect(calls.length).toBe(0)
  })

  it('PATCH: status が配列・オブジェクト・大文字小文字違いなら 400、body が null なら 400', async () => {
    const { db, calls } = mockDb()
    const env = adminEnv(db)
    for (const raw of ['{"status":["open"]}', '{"status":{"x":1}}', '{"status":"OPEN"}', 'null', '{}']) {
      const res = await onRequestPatch(
        patchCtx(req(`https://${HOST}/api/reports/abc`, 'PATCH', raw, { Authorization: `Bearer ${ADMIN}` }), env, 'abc'),
      )
      expect(res.status, raw).toBe(400)
    }
    expect(calls.length).toBe(0)
  })

  it('PATCH: 重複キーの JSON は最後の値で一貫して処理される（クラッシュしない）', async () => {
    const { db, calls } = mockDb(1)
    const res = await onRequestPatch(
      patchCtx(
        req(`https://${HOST}/api/reports/abc`, 'PATCH', '{"status":"open","status":"resolved"}', { Authorization: `Bearer ${ADMIN}` }),
        adminEnv(db),
        'abc',
      ),
    )
    expect(res.status).toBe(200)
    expect(calls[0].values).toEqual(['resolved', 'abc'])
  })
})

/* ---------- 観点6: CORS・ヘッダ・情報漏洩・クライアント側保存データ ---------- */

describe('観点6: CORS・セキュリティヘッダ・クライアント側データ', () => {
  it('すべてのAPI応答（成功・各エラー）に CORS許可ヘッダが無く、no-store と nosniff が付く', async () => {
    stubCaptchaOk()
    const { db } = mockDb()
    const responses: Response[] = [
      await onRequestGet(getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }), adminEnv(db))), // 200
      await onRequestGet(getCtx(req(`https://${HOST}/api/reports`, 'GET'), adminEnv(db))), // 401
      await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', 'bad{'), postEnv(db))), // 400
      await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', 'x'.repeat(MAX_REPORT_BODY_BYTES + 1)), postEnv(db))), // 413
    ]
    // 429 はレート制限到達後の応答で確認
    const ip = '10.40.0.1'
    let r429: Response | null = null
    for (let i = 0; i < 11; i++) r429 = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', 'bad{', {}, ip), postEnv(db)))
    responses.push(r429!)
    for (const res of responses) {
      expect(res.headers.get('access-control-allow-origin')).toBeNull()
      expect(res.headers.get('cache-control')).toBe('no-store')
      expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    }
  })

  it('静的: public/_headers に必須セキュリティヘッダと厳格な CSP（frame-ancestors/object-src none 等）がある', () => {
    const headersRaw = readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8')
    // コメント行を除いてからディレクティブを検査する
    const headers = headersRaw
      .split('\n')
      .filter((l) => !l.trimStart().startsWith('#'))
      .join('\n')
    for (const h of [
      'X-Content-Type-Options: nosniff',
      'X-Frame-Options: DENY',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'Strict-Transport-Security:',
      'Cross-Origin-Opener-Policy: same-origin',
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ]) {
      expect(headers).toContain(h)
    }
    // CSP に広すぎる許可（unsafe-eval・script-src の全許可）がないこと
    expect(headers).not.toContain('unsafe-eval')
    expect(headers).not.toMatch(/script-src[^;]*\s\*;/) // script-src * は不可
    expect(headers).not.toMatch(/script-src[^;]*\shttps:;/) // script-src https: は不可
  })

  it('クライアント: 改竄された localStorage データはスキーマで拒否され fallback（元データは .corrupt に退避）、例外を投げない', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    }
    const tampered = [
      'not json{',
      JSON.stringify({ schemaVersion: 2, sessions: [], attempts: [], termReviews: {} }),
      JSON.stringify({ schemaVersion: 1, sessions: [{ date: '2026-12-31', fieldId: 'society', correct: -1, total: 0 }], attempts: [], termReviews: {} }),
      JSON.stringify({ schemaVersion: 1, sessions: [], attempts: [{ questionId: 'q-soc-1', correct: 'yes', at: 'x', choice: 9 }], termReviews: {} }),
      '{"schemaVersion":1,"sessions":[],"attempts":[],"termReviews":{"__proto__":{"polluted":true}}}',
    ]
    for (const raw of tampered) {
      store.clear()
      store.set('jouhou.store.v1', raw)
      const loaded = loadFromStorage(storage, 'jouhou.store.v1', storeSchema, emptyStore())
      expect(loaded).toEqual(emptyStore())
      expect(store.get('jouhou.store.v1' + CORRUPT_KEY_SUFFIX)).toBe(raw)
      expect((Object.prototype as Record<string, unknown>).polluted).toBeUndefined()
    }
  })

  it('クライアント: 改竄された設定データも fallback し、プロトタイプを汚染しない', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    }
    const fallback = settingsSchema.parse({ theme: 'system' })
    store.set('jouhou.settings.v1', JSON.stringify({ theme: 'evil', __proto__: { polluted: true } }))
    expect(loadFromStorage(storage, 'jouhou.settings.v1', settingsSchema, fallback)).toEqual(fallback)
    expect((Object.prototype as Record<string, unknown>).polluted).toBeUndefined()
  })

  it('クライアント: 管理トークンは sessionStorage にのみ保存され、旧 localStorage の残存トークンは読み込み時に除去される', () => {
    const ss = new Map<string, string>()
    const ls = new Map<string, string>()
    const g = globalThis as Record<string, unknown>
    g.sessionStorage = {
      getItem: (k: string) => ss.get(k) ?? null,
      setItem: (k: string, v: string) => void ss.set(k, v),
      removeItem: (k: string) => void ss.delete(k),
    }
    g.localStorage = {
      getItem: (k: string) => ls.get(k) ?? null,
      setItem: (k: string, v: string) => void ls.set(k, v),
      removeItem: (k: string) => void ls.delete(k),
    }
    try {
      ls.set('jouhou.adminToken.v1', 'legacy-token')
      expect(loadAdminToken()).toBe('')
      expect(ls.has('jouhou.adminToken.v1')).toBe(false)
      saveAdminToken('tok-123')
      expect(ss.get('jouhou.adminToken.v1')).toBe('tok-123')
      expect(ls.has('jouhou.adminToken.v1')).toBe(false)
      expect(loadAdminToken()).toBe('tok-123')
    } finally {
      delete g.sessionStorage
      delete g.localStorage
    }
  })

  it('クライアント: storage が使えない環境でも loadAdminToken は例外を投げず空文字を返す', () => {
    expect(loadAdminToken()).toBe('')
  })
})

/* ---------- 第2パス観点1: レート制限（フォールバック・退避・分離・メモリ上限） ---------- */

describe('第2パス観点1: レート制限のフォールバックと退避', () => {
  it('IP識別ヘッダ欠落時は全員共有の "unknown" バケツで制限され、ヘッダ省略によるバイパスはできない', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    // CF-Connecting-IP を一切付けないリクエストを直接構築する
    const bare = () =>
      new Request(`https://${HOST}/api/reports`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: validBody,
      })
    let last: Response | null = null
    for (let i = 0; i < 11; i++) {
      last = await onRequestPost(postCtx(bare(), env))
    }
    expect(last!.status).toBe(429) // 共有バケツでも 11件目で止まる（fail-closed）
    expect(calls.filter((c) => c.method === 'run').length).toBe(10)
    // 共有バケツキーが "unknown" 由来であること
    expect(buckets.has('reports:create:unknown')).toBe(true)
  })

  it('制限到達後も継続リクエストすると自分のバケツはリセットされず 429 が継続する（退避で自分の制限を解除できない）', () => {
    const key = 'reports:create:10.60.0.1'
    expect(rateLimit(key, 2, 60_000).ok).toBe(true)
    expect(rateLimit(key, 2, 60_000).ok).toBe(true)
    const over1 = rateLimit(key, 2, 60_000)
    const over2 = rateLimit(key, 2, 60_000)
    expect(over1.ok).toBe(false)
    expect(over2.ok).toBe(false)
    if (!over1.ok && !over2.ok) {
      expect(over1.retryAfter).toBeGreaterThanOrEqual(1)
      expect(over2.retryAfter).toBeGreaterThanOrEqual(1)
    }
    // バケツは消えず、カウントは増え続ける（リセットされていない）
    expect(buckets.get(key)?.count).toBe(4)
  })

  it('バケツ数は MAX_BUCKETS を超えず（メモリ上限）、新規キー作成時に期限切れバケツが回収される', () => {
    buckets.clear()
    const future = Date.now() + 60_000
    for (let i = 0; i < MAX_BUCKETS + 500; i++) {
      rateLimit(`flood:${i}`, 1, 60_000)
    }
    expect(buckets.size).toBeLessThanOrEqual(MAX_BUCKETS)
    // 期限切れバケツの回収: 上限まで埋めた状態で期限切れを仕込み、新規キーを作る
    buckets.clear()
    for (let i = 0; i < MAX_BUCKETS - 1; i++) {
      buckets.set(`live:${i}`, { count: 1, resetAt: future })
    }
    buckets.set('expired:key', { count: 9, resetAt: Date.now() - 1000 })
    expect(rateLimit('brand:new', 1, 60_000).ok).toBe(true)
    expect(buckets.has('expired:key')).toBe(false)
    expect(buckets.size).toBeLessThanOrEqual(MAX_BUCKETS)
    expect(buckets.has('brand:new')).toBe(true)
  })

  it('バケツ分離: 公開系(create)を枯渇させても同一IPの管理系(list)は 200 のまま（逆も成り立つ）', async () => {
    stubCaptchaOk()
    const { db } = mockDb()
    const env = { ...postEnv(db), ADMIN_TOKEN: ADMIN } as unknown as Env
    const ip = '10.60.0.2'
    let last: Response | null = null
    for (let i = 0; i < 11; i++) {
      last = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', 'bad{', {}, ip), env))
    }
    expect(last!.status).toBe(429) // create は枯渇
    const getRes = await onRequestGet(
      getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }, ip), env),
    )
    expect(getRes.status).toBe(200) // list バケツは独立
    // list 側の枯渇が create に波及しないこと
    let lastGet: Response | null = null
    for (let i = 0; i < 31; i++) {
      lastGet = await onRequestGet(
        getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }, '10.60.0.3'), adminEnv(db)),
      )
    }
    expect(lastGet!.status).toBe(429)
    const post = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody, {}, '10.60.0.3'), env))
    expect(post.status).toBe(201)
  })
})

/* ---------- 第2パス観点2: CAPTCHA（検証先異常・hostname・再利用） ---------- */

describe('第2パス観点2: CAPTCHA 検証の fail-closed と hostname 検証', () => {
  it('siteverify が HTTP 500・ネットワーク例外・不正JSON・success非true ならすべて 403 で保存しない', async () => {
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const stubs: (() => void)[] = [
      () => vi.stubGlobal('fetch', async () => new Response('upstream error', { status: 500 })),
      () => vi.stubGlobal('fetch', async () => { throw new Error('aborted') }), // タイムアウト相当
      () => vi.stubGlobal('fetch', async () => new Response('this is not json', { status: 200 })),
      () => vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ success: 'yes' }), { status: 200 })),
      () => vi.stubGlobal('fetch', async () => new Response(JSON.stringify({}), { status: 200 })),
    ]
    for (const s of stubs) {
      s()
      const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))
      expect(res.status).toBe(403)
      vi.unstubAllGlobals()
    }
    expect(calls.length).toBe(0) // いずれも保存されていない
  })

  it('hostname 検証: HCAPTCHA_HOSTNAME 設定時は不一致・欠落で 403、一致（大小無視・カンマ区切りリスト）で 201', async () => {
    const { db, calls } = mockDb()
    const env = postEnv(db) // HCAPTCHA_HOSTNAME = HOST
    const withHost = (hostname?: string) =>
      vi.stubGlobal(
        'fetch',
        async () =>
          new Response(JSON.stringify({ success: true, ...(hostname !== undefined ? { hostname } : {}) }), { status: 200 }),
      )
    // 不一致 → 403
    withHost('evil.example.com')
    expect((await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))).status).toBe(403)
    // hostname 欠落 → 403
    withHost(undefined)
    expect((await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))).status).toBe(403)
    // 大文字小文字違いは許可
    withHost(HOST.toUpperCase())
    expect((await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))).status).toBe(201)
    // カンマ区切りリスト内なら許可
    const envMulti = { ...postEnv(db), HCAPTCHA_HOSTNAME: `other.example.com, ${HOST}` } as unknown as Env
    withHost(HOST)
    expect((await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), envMulti))).status).toBe(201)
    // HCAPTCHA_HOSTNAME 未設定時は hostname 検証をスキップ（仕様上の任意項目）
    const envNoHost = { DB: db, HCAPTCHA_SECRET: 'hc-secret' } as unknown as Env
    withHost(undefined)
    expect((await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), envNoHost))).status).toBe(201)
    expect(calls.filter((c) => c.method === 'run').length).toBe(3)
  })

  it('同一トークンの再送でも毎回 siteverify を呼ぶ（サーバー側でトークンを使い捨てキャッシュしない）', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const r1 = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))
    const r2 = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))
    expect(r1.status).toBe(201)
    expect(r2.status).toBe(201)
    expect(fetchCount).toBe(2) // 2回とも外部検証（replay 防止は hCaptcha 側に依存）
    expect(calls.filter((c) => c.method === 'run').length).toBe(2)
  })
})

/* ---------- 第2パス観点3: 全エラー経路のヘッダと入力反射 ---------- */

describe('第2パス観点3: エラー応答全経路のヘッダと反射', () => {
  it('403/404/500 応答にも no-store・nosniff が付き、access-control-* ヘッダは一切付かない', async () => {
    stubCaptchaOk()
    const { db } = mockDb(0)
    const env = adminEnv(db)
    const responses: Response[] = []
    // 403: CAPTCHA 失敗
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ success: false }), { status: 200 }))
    responses.push(await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), postEnv(db))))
    vi.unstubAllGlobals()
    stubCaptchaOk()
    // 404: PATCH で存在しないID（changes=0）
    responses.push(
      await onRequestPatch(
        patchCtx(req(`https://${HOST}/api/reports/zzz`, 'PATCH', JSON.stringify({ status: 'open' }), { Authorization: `Bearer ${ADMIN}` }), env, 'zzz'),
      ),
    )
    // 500: D1 未バインド
    responses.push(await onRequestGet(getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }), { ADMIN_TOKEN: ADMIN } as unknown as Env)))
    expect(responses.map((r) => r.status)).toEqual([403, 404, 500])
    for (const res of responses) {
      expect(res.headers.get('cache-control')).toBe('no-store')
      expect(res.headers.get('x-content-type-options')).toBe('nosniff')
      for (const name of res.headers.keys()) {
        expect(name.startsWith('access-control-')).toBe(false)
      }
    }
  })

  it('エラー本文に入力値・内部情報が反射されない（PATCHのid・POSTのトークン・500の設定値）', async () => {
    stubCaptchaOk()
    const { db } = mockDb(0)
    const env = adminEnv(db)
    const evilId = '<script>'.repeat(7) // 56文字（長さ制限内）で script タグ風の文字列
    // 400（id長超過）
    const tooLong = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/x`, 'PATCH', '{"status":"open"}', { Authorization: `Bearer ${ADMIN}` }), env, 'a'.repeat(65)),
    )
    expect(tooLong.status).toBe(400)
    expect(await tooLong.text()).not.toContain('a'.repeat(65))
    // 404（存在しないid）
    const notFound = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/${evilId}`, 'PATCH', '{"status":"open"}', { Authorization: `Bearer ${ADMIN}` }), env, evilId),
    )
    expect(notFound.status).toBe(404)
    const nfText = await notFound.text()
    expect(nfText).not.toContain(evilId)
    expect(nfText).not.toContain('<script>')
    // 403（CAPTCHA失敗）にトークンが混入しない
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ success: false }), { status: 200 }))
    const secretToken = 'captcha-token-value-123'
    const body = JSON.stringify({ questionId: 'q-soc-1', category: 'typo', message: 'm', captchaToken: secretToken })
    const denied = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', body), postEnv(db)))
    expect(denied.status).toBe(403)
    expect(await denied.text()).not.toContain(secretToken)
    // 500 に環境のシークレット値が混入しない
    vi.unstubAllGlobals()
    const noDb = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), { HCAPTCHA_SECRET: 'supersecret-value' } as unknown as Env))
    expect(noDb.status).toBe(500)
    expect(await noDb.text()).not.toContain('supersecret-value')
  })
})

/* ---------- 第2パス観点4: 管理GET/PATCHの有界性 ---------- */

describe('第2パス観点4: 管理系の読み取りコストと書き込み有界性', () => {
  it('GET: 単一クエリに LIMIT 200 が付き、件数・応答サイズが有界（D1 all は1回のみ）', async () => {
    const reports = Array.from({ length: 200 }, (_, i) => ({
      id: `id-${i}`,
      questionId: 'q-soc-1',
      category: 'typo',
      message: 'm'.repeat(2000), // 最大サイズの報告が200件でも応答は有限
      status: 'open',
      createdAt: '2026-12-31T00:00:00.000Z',
    }))
    const calls: BoundCall[] = []
    const db = {
      prepare(sql: string) {
        return {
          all: async () => {
            calls.push({ sql, values: [], method: 'all' })
            return { results: reports }
          },
        }
      },
    } as unknown as Env['DB']
    const res = await onRequestGet(
      getCtx(req(`https://${HOST}/api/reports`, 'GET', undefined, { Authorization: `Bearer ${ADMIN}` }), adminEnv(db)),
    )
    expect(res.status).toBe(200)
    expect(calls.length).toBe(1)
    expect(calls[0].sql).toContain('LIMIT 200')
    const data = (await res.json()) as { reports: unknown[] }
    expect(data.reports.length).toBe(200)
    const text = JSON.stringify(data)
    expect(text.length).toBeLessThan(1024 * 1024) // 高々約400KB台に収まる
  })

  it('PATCH: 存在しないIDは changes=0 で 404、書き込みは1回のみ・再試行でも追記されない', async () => {
    const { db, calls } = mockDb(0)
    const env = adminEnv(db)
    const res1 = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/none`, 'PATCH', JSON.stringify({ status: 'resolved' }), { Authorization: `Bearer ${ADMIN}` }), env, 'none'),
    )
    expect(res1.status).toBe(404)
    const res2 = await onRequestPatch(
      patchCtx(req(`https://${HOST}/api/reports/none`, 'PATCH', JSON.stringify({ status: 'open' }), { Authorization: `Bearer ${ADMIN}` }), env, 'none'),
    )
    expect(res2.status).toBe(404)
    expect(calls.length).toBe(2) // UPDATE 自体は各1回のみ（書き込み回数に上限あり）
    expect(calls.every((c) => c.method === 'run')).toBe(true)
  })
})

/* ---------- 第2パス観点5: 報告POST（連投・巨大境界・Unicode） ---------- */

describe('第2パス観点5: 報告POSTの連投・サイズ境界・Unicode', () => {
  it('同一内容の連投はレート制限内では重複して保存される（件数制御はレート制限に委譲）', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const r1 = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))
    const r2 = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', validBody), env))
    expect(r1.status).toBe(201)
    expect(r2.status).toBe(201)
    expect(calls.filter((c) => c.method === 'run').length).toBe(2) // 重複排除はせず、10件/10分のレート制限が上 bound
  })

  it('body がちょうど MAX_REPORT_BODY_BYTES なら 201、1バイト超過なら 413、content-length を実際より小さく偽っても実測で 413', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const env = postEnv(db)
    const prefix = '{"questionId":"q-soc-1","category":"typo","message":"m","captchaToken":"'
    const suffix = '"}'
    const pad = MAX_REPORT_BODY_BYTES - prefix.length - suffix.length
    const atLimit = prefix + 't'.repeat(pad) + suffix
    expect(new TextEncoder().encode(atLimit).length).toBe(MAX_REPORT_BODY_BYTES)
    const ok = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', atLimit), env))
    expect(ok.status).toBe(201)
    const over = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', atLimit + 'x'), env))
    expect(over.status).toBe(413)
    // content-length を実際より小さく申告しても、実体の読み取り上限で 413
    const lied = await onRequestPost(
      postCtx(req(`https://${HOST}/api/reports`, 'POST', atLimit + 'x', { 'content-length': '10' }), env),
    )
    expect(lied.status).toBe(413)
    expect(calls.filter((c) => c.method === 'run').length).toBe(1)
  })

  it('lone surrogate・絵文字・改行を含む message も壊れずにそのまま保存され、管理画面は React のテキストとして描画する', async () => {
    stubCaptchaOk()
    const { db, calls } = mockDb()
    const message = '単独サロゲート: \uD800 とペア: \uD83D\uDE00 と改行\nタブ\t終端'
    const body = JSON.stringify({ questionId: 'q-net-3', category: 'other', message, captchaToken: 't' })
    const res = await onRequestPost(postCtx(req(`https://${HOST}/api/reports`, 'POST', body), postEnv(db)))
    expect(res.status).toBe(201)
    expect(calls[0].values[3]).toBe(message)
    // 管理画面は message を JSX テキストとして描画（HTML挿入経路なし）
    const adminSrc = readFileSync(fileURLToPath(new URL('../src/pages/AdminPage.tsx', import.meta.url)), 'utf8')
    expect(adminSrc).toContain('{r.message}')
    expect(adminSrc).not.toMatch(/dangerouslySetInnerHTML\s*[={]/)
    expect(adminSrc).not.toMatch(/\.innerHTML\s*=/)
  })
})

/* ---------- 第2パス観点6: 静的ヘッダの適用範囲 ---------- */

describe('第2パス観点6: _headers / _routes の適用範囲', () => {
  it('_headers には /api への静的ルールがなく、API応答のセキュリティヘッダは Functions 側（json()）で担保される前提が崩れていない', () => {
    const headersRaw = readFileSync(fileURLToPath(new URL('../public/_headers', import.meta.url)), 'utf8')
    const pathLines = headersRaw
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#') && !l.includes(':'))
    // パス行は /* と / のみ（/api/* への静的ヘッダ適用が存在しない）
    expect(pathLines).toEqual(['/*', '/'])
    expect(pathLines.some((p) => p.startsWith('/api'))).toBe(false)
  })

  it('ハンドラは GET/POST/PATCH 以外（OPTIONS 等）を export せず、CORS preflight には CORS ヘッダを付けない', () => {
    for (const mod of [reportsApi, reportIdApi] as unknown as Record<string, unknown>[]) {
      for (const name of ['onRequestOptions', 'onRequestDelete', 'onRequestPut', 'onRequestHead', 'onRequest']) {
        expect(mod[name]).toBeUndefined()
      }
    }
  })
})

/* ---------- 第2パス観点7: クライアント保存データ ---------- */

describe('第2パス観点7: クライアント保存データの耐性', () => {
  const memStorage = (initial: Record<string, string>) => {
    const m = new Map<string, string>(Object.entries(initial))
    return {
      map: m,
      storage: {
        getItem: (k: string) => m.get(k) ?? null,
        setItem: (k: string, v: string) => void m.set(k, v),
      },
    }
  }

  it('later キー（jouhou.quiz.later.v1）の破損・型違いデータも fallback [] になり例外を投げない', () => {
    const laterSchema = z.array(z.string())
    for (const raw of ['not json{', '{"later":1}', '123', 'null', '"str"', '[1,2]']) {
      const { storage } = memStorage({ 'jouhou.quiz.later.v1': raw })
      expect(loadFromStorage(storage, 'jouhou.quiz.later.v1', laterSchema, [])).toEqual([])
    }
  })

  it('storage の getItem が例外を投げる環境（一部ブラウザで localStorage アクセス自体が SecurityError）でも fallback を返しクラッシュしない', () => {
    const throwing = {
      getItem: () => {
        throw new Error('SecurityError')
      },
      setItem: () => {},
    }
    expect(loadFromStorage(throwing, 'jouhou.store.v1', storeSchema, emptyStore())).toEqual(emptyStore())
  })

  it('巨大な正常スキーマデータ（attempts 1万件）でも読み込みは完了し無限ループ・クラッシュにならない', () => {
    const attempts = Array.from({ length: 10_000 }, (_, i) => ({
      questionId: `q-soc-${(i % 99) + 1}`,
      correct: i % 2 === 0,
      at: '2026-12-31T00:00:00.000Z',
      choice: i % 4,
    }))
    const raw = JSON.stringify({ schemaVersion: 1, sessions: [], attempts, termReviews: {} })
    const { storage } = memStorage({ 'jouhou.store.v1': raw })
    const loaded = loadFromStorage(storage, 'jouhou.store.v1', storeSchema, emptyStore())
    expect(loaded.attempts.length).toBe(10_000)
    expect(loaded.sessions).toEqual([])
  })
})
