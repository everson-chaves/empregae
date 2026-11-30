import { supabase } from './supabase'

// T10.3 — Observabilidade: log de erro centralizado.
//
// Todo erro inesperado do frontend vai para public.erros_app pela RPC
// registrar_erro (que corta tamanho e limita volume no banco). O admin lê em
// /admin/erros; o monitor externo (.github/workflows/monitor.yml) alerta
// quando a contagem da última hora passa do limite.
//
// Regras deste arquivo:
//   * Reportar NUNCA pode quebrar a página — toda falha aqui é engolida.
//   * Nada de dado pessoal: vai a mensagem técnica, a rota (sem query
//     string, que pode carregar token de recuperação de senha) e a stack.
//   * O mesmo erro repetido em sequência (um loop de render, um polling que
//     falha) é enviado uma vez só por sessão de navegação.

export type OrigemErro = 'render' | 'janela' | 'promessa' | 'supabase' | 'manual'

const VERSAO_APP = import.meta.env.VITE_VERSAO_APP || import.meta.env.MODE
const LIMITE_POR_SESSAO = 20

const jaEnviados = new Set<string>()
let enviadosNestaSessao = 0

function textoDoErro(erro: unknown): { mensagem: string; detalhe?: string } {
  if (erro instanceof Error) return { mensagem: `${erro.name}: ${erro.message}`, detalhe: erro.stack }
  if (erro && typeof erro === 'object') {
    try {
      return { mensagem: JSON.stringify(erro).slice(0, 500) }
    } catch {
      return { mensagem: String(erro) }
    }
  }
  return { mensagem: String(erro) }
}

export function registrarErro(origem: OrigemErro, erro: unknown, detalheExtra?: string): void {
  // Em desenvolvimento o console já basta — não polui o log de produção.
  if (import.meta.env.DEV) return
  try {
    const { mensagem, detalhe } = textoDoErro(erro)
    const chave = `${origem}|${mensagem}`
    if (jaEnviados.has(chave) || enviadosNestaSessao >= LIMITE_POR_SESSAO) return
    jaEnviados.add(chave)
    enviadosNestaSessao += 1

    const partes = [detalhe, detalheExtra].filter(Boolean).join('\n---\n')
    void supabase
      .rpc('registrar_erro', {
        p_origem: origem,
        p_mensagem: mensagem,
        p_rota: window.location.pathname,
        p_detalhe: partes || undefined,
        p_versao_app: VERSAO_APP,
        p_user_agent: navigator.userAgent,
      })
      .then(({ error }) => {
        if (error) console.warn('[observabilidade] não foi possível registrar o erro', error)
      })
  } catch {
    // Reportar erro não pode virar outro erro.
  }
}

let instalado = false

/** Captura o que escapa de todo try/catch: exceção solta e promessa rejeitada. */
export function instalarCapturaGlobal(): void {
  if (instalado) return
  instalado = true

  window.addEventListener('error', (evento) => {
    registrarErro('janela', evento.error ?? evento.message, `${evento.filename}:${evento.lineno}:${evento.colno}`)
  })

  window.addEventListener('unhandledrejection', (evento) => {
    registrarErro('promessa', evento.reason)
  })
}
