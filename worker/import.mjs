// The marker lives in immutable history, outside the editable backup format.
function unpack(row) {
  if (!row) return null
  const snapshot = JSON.parse(row.snapshot)
  return snapshot.migration === 'additions-1' ? snapshot.tree : snapshot
}

function mergeAdditions(tree, {parents, birth, source}) {
  if (birth.index !== 4 || !Number.isInteger(birth.year) ||
      !Array.isArray(parents) || parents.length !== 2 ||
      !['mother','father'].every(role => parents.some(p => p.role === role)) ||
      typeof source !== 'string' || !source.trim()) throw Error('Invalid import')
  const {members,edges} = tree
  const person = members[4]
  const testimony = 'Family testimony · '+source
  person.birth = String(birth.year)
  person.status = 'family'
  person.source = [person.source, testimony+' · birth year only'].filter(Boolean).join(' · ')
  const normalize = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/\s+/g,' ')
  const used = new Set()
  for (const {name,role,childIndex} of parents) {
    if (childIndex !== 6 || !normalize(name)) throw Error('Invalid parent')
    const matches = members.map((m,i)=>normalize(m.name)===normalize(name)?i:-1).filter(i=>i>=0)
    const existing = edges.find(e=>e.a===6 && e.type==='parent' && matches.includes(e.b))
    if (!existing && matches.length>1) throw Error('Ambiguous parent')
    let id = existing?.b ?? matches[0]
    const provenance = testimony+' · '+role
    if (id===undefined) {
      id = members.length
      members.push({...blank(),name:name.trim(),generation:members[6].generation+1,branch:'m',source:provenance})
    }
    if (used.has(id)) throw Error('Duplicate parent')
    used.add(id)
    if (existing) {
      existing.source = [existing.source,provenance].filter(Boolean).join(' · ')
      if(existing.status!=='verified') existing.status='family'
    } else edges.push({a:6,b:id,type:'parent',status:'family',source:provenance})
  }
  return validateTree(tree)
}

async function applyOnce(db,env) {
  if (!env.ATLAS_ADDITIONS_1) return
  const marker = db.prepare("SELECT version FROM atlas_revisions WHERE json_extract(snapshot,'$.migration')='additions-1' LIMIT 1")
  for (let attempt=0;attempt<3;attempt++) {
    const row = await db.prepare('SELECT * FROM atlas_revisions ORDER BY version DESC LIMIT 1').first()
    if (await marker.first()) return
    const base = unpack(row) ?? initial(JSON.parse(env.ATLAS_FAMILY))
    const tree = mergeAdditions(base,JSON.parse(env.ATLAS_ADDITIONS_1))
    const version = row?.version ?? 0
    // An intervening save or competing import invalidates the append.
    const result = await db.prepare(
      'INSERT INTO atlas_revisions(version,snapshot) SELECT ?,? WHERE (SELECT COALESCE(MAX(version),0) FROM atlas_revisions)=?'
    ).bind(version+1, JSON.stringify({migration:'additions-1',tree}),version).run()
    if (result.meta.changes===1) return
  }
  throw Error('Concurrent updates')
}
