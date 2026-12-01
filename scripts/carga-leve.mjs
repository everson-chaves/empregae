#!/usr/bin/env node
// T10.4 — Teste de carga leve.
//
// Simula o pico realista do piloto: N pessoas ao mesmo tempo abrindo o app e
// buscando profissionais por alguns segundos. Não é teste de estresse — é a
// prova de que o caminho mais usado (abrir o site → buscar) aguenta o
// piloto sem erro e com latência aceitável, antes de pôr gente real nele.
//
// Uso (contra o ambiente de produção ou staging, NUNCA com service_role):
//
//   SITE_URL=https://empregae.com.br \
//   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=... \
//   LAT=-20.4697 LON=-54.6201 USUARIOS=30 SEGUNDOS=30 \
//   node scripts/carga-leve.mjs
//
// LAT/LON = um ponto dentro da praça do piloto (T10.5).
// Sai com código 1 se a taxa de erro passar de 1% ou o p95 de 2 s — os
// limites ficam em docs/checklist-release.md.

const env = process.env
const SITE_URL = env.SITE_URL
const SUPABASE_URL = env.SUPABASE_URL
const ANON = env.SUPABASE_ANON_KEY
const LAT = Number(env.LAT)
const LON = Number(env.LON)
const USUARIOS = Number(env.USUARIOS ?? 30)
const SEGUNDOS = Number(env.SEGUNDOS ?? 30)
const LIMITE_ERRO = 0.01
const LIMITE_P95_MS = 2000

if (!SITE_URL && !(SUPABASE_URL && ANON)) {
  console.error('Defina SITE_URL e/ou SUPABASE_URL + SUPABASE_ANON_KEY. Veja o cabeçalho do script.')
  process.exit(2)
}
if (SUPABASE_URL && (Number.isNaN(LAT) || Number.isNaN(LON))) {
  console.error('Defina LAT e LON (um ponto dentro da praça do piloto).')
  process.exit(2)
}

const resultados = new Map() // nome → { ms: number[], erros: number, ultimoErro?: string }

async function medir(nome, fn) {
  const r = resultados.get(nome) ?? { ms: [], erros: 0 }
  resultados.set(nome, r)
  const inicio = performance.now()
  try {
    const resp = await fn()
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    await resp.arrayBuffer()
    r.ms.push(performance.now() - inicio)
  } catch (erro) {
    r.erros += 1
    r.ultimoErro = String(erro.message ?? erro)
  }
}

function rpc(nome, corpo) {
  return fetch(`${SUPABASE_URL}/rest/v1/rpc/${nome}`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  })
}

// Uma "pessoa": abre o site, faz a busca, pausa como quem lê a lista, repete.
async function pessoa(fim) {
  while (Date.now() < fim) {
    if (SITE_URL) await medir('abrir o site', () => fetch(SITE_URL))
    if (SUPABASE_URL) {
      await medir('buscar_profissionais', () =>
        rpc('buscar_profissionais', { p_lat: LAT, p_lon: LON, p_limite: 20, p_offset: 0 }),
      )
    }
    await new Promise((ok) => setTimeout(ok, 500 + Math.random() * 1500))
  }
}

function percentil(lista, p) {
  if (!lista.length) return NaN
  const ordenada = [...lista].sort((a, b) => a - b)
  return ordenada[Math.min(ordenada.length - 1, Math.floor((p / 100) * ordenada.length))]
}

console.log(`Carga leve: ${USUARIOS} pessoas simultâneas por ${SEGUNDOS}s…`)
const fim = Date.now() + SEGUNDOS * 1000
await Promise.all(Array.from({ length: USUARIOS }, () => pessoa(fim)))

let reprovou = false
console.log('\nchamada                 total   erros   p50(ms)  p95(ms)')
for (const [nome, r] of resultados) {
  const total = r.ms.length + r.erros
  const taxaErro = total ? r.erros / total : 1
  const p50 = percentil(r.ms, 50)
  const p95 = percentil(r.ms, 95)
  const ok = taxaErro <= LIMITE_ERRO && p95 <= LIMITE_P95_MS
  if (!ok) reprovou = true
  console.log(
    `${nome.padEnd(22)} ${String(total).padStart(6)} ${String(r.erros).padStart(7)} ${p50.toFixed(0).padStart(9)} ${p95
      .toFixed(0)
      .padStart(8)}  ${ok ? 'ok' : 'REPROVADO'}${r.ultimoErro ? `  (último erro: ${r.ultimoErro})` : ''}`,
  )
}
console.log(`\nLimites: erro ≤ ${LIMITE_ERRO * 100}% · p95 ≤ ${LIMITE_P95_MS} ms`)
process.exit(reprovou ? 1 : 0)
