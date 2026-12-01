import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { desembrulhar, exigirLinha } from './erros'

// T10.1 — Conformidade legal e LGPD.
//
// Versão dos textos de /termos e /privacidade. Ao mudar QUALQUER parágrafo
// com efeito jurídico, troque esta data: o onboarding grava a versão aceita
// em profiles.termos_versao, e é isso que permite saber quem precisa
// aceitar de novo.
export const VERSAO_TERMOS = '2026-11-30'

/** '2026-11-30' → '30/11/2026' */
export function formatarVersao(versao: string): string {
  const [ano, mes, dia] = versao.split('-')
  return `${dia}/${mes}/${ano}`
}

// Canal de contato do encarregado (LGPD art. 41). Vem do ambiente porque o
// endereço de produção depende do domínio (T10.2) — nada de e-mail fixo no
// código. Sem a variável, as páginas indicam só o canal dentro do app.
export const CONTATO_PRIVACIDADE: string | undefined =
  import.meta.env.VITE_CONTATO_PRIVACIDADE || undefined

// ---------------------------------------------------------------------------
// Canal de exclusão de dados
// ---------------------------------------------------------------------------

export type StatusSolicitacaoExclusao = 'pendente' | 'executada' | 'cancelada'

export type SolicitacaoExclusao = {
  id: string
  motivo: string | null
  status: StatusSolicitacaoExclusao
  criadaEm: string
}

/** Pedido de exclusão em aberto da própria pessoa (RLS só devolve os dela). */
// A RLS deixa o admin ver os pedidos de todo mundo (pra atender a fila em
// /admin/exclusoes) — por isso o filtro pelo dono fica explícito aqui.
export async function buscarSolicitacaoPendente(profileId: string): Promise<SolicitacaoExclusao | null> {
  const linhas = desembrulhar(
    await supabase
      .from('solicitacoes_exclusao')
      .select('id, motivo, status, created_at')
      .eq('profile_id', profileId)
      .eq('status', 'pendente')
      .limit(1),
  )
  const linha = linhas[0]
  if (!linha) return null
  return {
    id: linha.id,
    motivo: linha.motivo,
    status: linha.status as StatusSolicitacaoExclusao,
    criadaEm: linha.created_at,
  }
}

export async function solicitarExclusao(profileId: string, motivo: string): Promise<void> {
  desembrulhar(
    await supabase
      .from('solicitacoes_exclusao')
      .insert({ profile_id: profileId, motivo: motivo.trim() || null })
      .select('id')
      .single(),
  )
}

export async function cancelarSolicitacaoExclusao(id: string): Promise<void> {
  // UPDATE barrado pela RLS não dá erro, só afeta zero linhas — por isso exigirLinha.
  exigirLinha(
    await supabase
      .from('solicitacoes_exclusao')
      .update({ status: 'cancelada', atendida_em: new Date().toISOString() })
      .eq('id', id)
      .select('id'),
    'Este pedido não pode mais ser cancelado.',
  )
}

/** Hook da página "Meus dados": estado do pedido de exclusão da pessoa. */
export function useSolicitacaoExclusao(profileId: string | undefined, versao: number) {
  const [estado, setEstado] = useState<{
    carregando: boolean
    pendente: SolicitacaoExclusao | null
    erro: string | null
  }>({ carregando: true, pendente: null, erro: null })

  useEffect(() => {
    if (!profileId) return
    let ativo = true
    buscarSolicitacaoPendente(profileId)
      .then((pendente) => ativo && setEstado({ carregando: false, pendente, erro: null }))
      .catch((erro: Error) => ativo && setEstado({ carregando: false, pendente: null, erro: erro.message }))
    return () => {
      ativo = false
    }
  }, [profileId, versao])

  return estado
}
