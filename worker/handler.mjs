// Sites authenticates the owner or a scoped service request before dispatch.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const headers = {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': "frame-ancestors 'none'; connect-src 'self'; base-uri 'none'; object-src 'none'",
      'Referrer-Policy': 'no-referrer'
    }
    const fail = status => new Response(null, {status, headers})
    const origin = request.headers.get('Origin')
    const site = request.headers.get('Sec-Fetch-Site')
    if (origin !== null && origin !== url.origin) return fail(403)
    if (url.pathname === '/api/tree') {
      if (site && site !== 'same-origin' && site !== 'none') return fail(403)
      const json = data => Response.json(data, {headers})
      const db = env.DB
      try {
        if (request.method === 'GET') {
          // Safe on a freshly provisioned binding, including deployments without a migration runner.
          await db.prepare(schema).run()
          const rev = url.searchParams.get('version')
          if (rev === null) await applyOnce(db,env)
          if (rev !== null && !/^\d{1,9}$/.test(rev)) return fail(400)
          const row = rev === null
            ? await db.prepare('SELECT * FROM atlas_revisions ORDER BY version DESC LIMIT 1').first()
            : await db.prepare('SELECT * FROM atlas_revisions WHERE version=?').bind(Number(rev)).first()
          if (!row && rev && rev !== '0') return fail(404)
          return json({version:row?.version ?? 0, tree:unpack(row)})
        }
        if (request.method !== 'POST') return fail(405)
        // Sites authenticates the sole owner. Service credentials cannot write.
        if (!request.headers.get('oai-authenticated-user-id') || origin !== url.origin ||
            (site && site !== 'same-origin') || request.headers.get('X-Atlas-Edit') !== '1') return fail(403)
        if (request.headers.get('Content-Type') !== 'application/json') return fail(415)
        if (+request.headers.get('Content-Length') > 800000) return fail(413)
        let version, tree
        try {
          const raw = await request.text()
          if (new TextEncoder().encode(raw).length > 800000) return fail(413)
          ;({version,tree}=JSON.parse(raw))
          if (!Number.isSafeInteger(version) || version < 0) return fail(400)
          validateTree(tree)
        } catch { return fail(422) }
        // SQLite serializes the predicate and append in this single statement.
        const result = await db.prepare(
          'INSERT INTO atlas_revisions(version,snapshot) SELECT ?,? WHERE (SELECT COALESCE(MAX(version),0) FROM atlas_revisions)=?'
        ).bind(version+1,JSON.stringify(tree),version).run()
        return result.meta.changes === 1 ? json({version:version+1}) : fail(409)
      } catch { return fail(503) }
    }
    if (request.method !== 'GET') return fail(405)
    if (url.pathname === '/api/family') {
      if (site && site !== 'same-origin' && site !== 'none') return fail(403)
      try {
        const {names, year, city} = JSON.parse(env.ATLAS_FAMILY)
        if (!Array.isArray(names) || names.length !== 13 ||
            !names.every(n => typeof n === 'string' && n.length <= 75) ||
            !Number.isInteger(year) || year < 1914 || year > 2026 ||
            !['Santiago','Bârlad','Bayamo','Madrid','San José','Miami','Cáceres'].includes(city)) return fail(503)
        return Response.json({names, year, city}, {headers})
      } catch {
        return fail(503)
      }
    }
    if (!['/', '/index.html'].includes(url.pathname)) return fail(404)
    return new Response(html, {headers: {...headers, 'Content-Type': 'text/html; charset=utf-8'}})
  }
}
