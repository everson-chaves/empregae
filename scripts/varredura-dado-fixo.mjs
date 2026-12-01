#!/usr/bin/env node
// T10.4 — Varredura por dado fixo no código.
//
// Critério da Definição de Pronto: "nenhum dado fixo no código sobrevive
// passando por dado real". Este script procura, em src/, os padrões que
// denunciam dado de teste ou segredo esquecido: UUID literal, e-mail,
// telefone, URL de localhost ou de projeto Supabase, token JWT, chave de
// provedor e a senha do seed. Roda no CI (job "Lint, tipos e build").
//
// Ignorados por serem exemplo de formato, não dado: comentários, atributos
// `placeholder=` e textos com "ex.:".
// Exceção pontual: termine a linha com o comentário  // dado-fixo-ok: <motivo>
//
// Uso: node scripts/varredura-dado-fixo.mjs [pasta]   (padrão: src)

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const RAIZ = process.argv[2] ?? 'src'
const IGNORAR = new Set(['database.types.ts'])

const REGRAS = [
  { nome: 'UUID literal', re: /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i },
  { nome: 'e-mail', re: /\b[\w.+-]+@[\w-]+\.[\w.]+\b/ },
  { nome: 'telefone', re: /\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/ },
  { nome: 'URL local', re: /\b(localhost|127\.0\.0\.1)(:\d+)?\b/ },
  { nome: 'URL de projeto Supabase', re: /\b[a-z0-9]{20}\.supabase\.co\b/ },
  { nome: 'token JWT', re: /\beyJ[\w-]{10,}\.[\w-]{10,}/ },
  { nome: 'chave de provedor', re: /\b(re_[A-Za-z0-9]{16,}|sk_(live|test)_\w+|pk\.eyJ\w+)/ },
  { nome: 'senha do seed', re: /empregae123/ },
  // Não é dado fixo, mas é a mesma família de "passa no local, quebra na
  // produção": select() vazio pede todas as colunas, inclusive as de leitura
  // revogada (telefone, location, documento_url), e o Postgres recusa (42501).
  { nome: 'select() sem colunas', re: /\.select\(\s*\)/ },
]

function arquivos(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome)
    if (statSync(caminho).isDirectory()) return arquivos(caminho)
    return /\.(tsx?|jsx?|css|html)$/.test(nome) && !IGNORAR.has(nome) ? [caminho] : []
  })
}

// Remove comentários de bloco e de linha mantendo o número de linhas.
function semComentarios(texto) {
  return texto
    .replace(/\/\*[\s\S]*?\*\//g, (bloco) => bloco.replace(/[^\n]/g, ' '))
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, (bloco) => bloco.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((linha) =>
      /dado-fixo-ok:|placeholder=|\(ex\.:/.test(linha) ? '' : linha.replace(/(^|[^:"'`])\/\/.*$/, '$1'),
    )
}

const achados = []
for (const arquivo of arquivos(RAIZ)) {
  const linhas = semComentarios(readFileSync(arquivo, 'utf8'))
  linhas.forEach((linha, i) => {
    for (const regra of REGRAS) {
      const m = linha.match(regra.re)
      if (m) achados.push(`${relative('.', arquivo)}:${i + 1}  [${regra.nome}]  ${m[0]}`)
    }
  })
}

if (achados.length) {
  console.error(`Dado fixo encontrado (${achados.length}):\n` + achados.map((a) => '  ' + a).join('\n'))
  console.error('\nMova o valor para variável de ambiente ou dado do banco. Se for legítimo, marque a linha com // dado-fixo-ok: <motivo>')
  process.exit(1)
}
console.log(`Varredura de dado fixo: nenhum achado em ${RAIZ}/.`)
