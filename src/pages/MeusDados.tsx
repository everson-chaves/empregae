import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSessao } from '../lib/auth'
import { ErroDeAplicacao } from '../lib/erros'
import {
  cancelarSolicitacaoExclusao,
  CONTATO_PRIVACIDADE,
  solicitarExclusao,
  useSolicitacaoExclusao,
} from '../lib/legal'

// T10.1 — Canal de exclusão de dados (LGPD art. 18).
//
// A pessoa pede; a equipe executa pelo painel admin (/admin/exclusoes) em
// até 15 dias. Não é um botão de "apagar agora" de propósito: a exclusão
// leva junto conversas, contratações e avaliações — inclusive o que a OUTRA
// parte tinha — e é irreversível. Ver a migration 20261130120000.
export default function MeusDados() {
  const { sessao } = useSessao()
  const [versao, setVersao] = useState(0)
  const { carregando, pendente, erro } = useSolicitacaoExclusao(sessao?.user.id, versao)

  const [motivo, setMotivo] = useState('')
  const [confirmado, setConfirmado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erroAcao, setErroAcao] = useState<string | null>(null)

  async function aoPedir(evento: FormEvent) {
    evento.preventDefault()
    if (!sessao || !confirmado) return
    setEnviando(true)
    setErroAcao(null)
    try {
      await solicitarExclusao(sessao.user.id, motivo)
      setMotivo('')
      setConfirmado(false)
      setVersao((v) => v + 1)
    } catch (e) {
      setErroAcao(e instanceof ErroDeAplicacao ? e.message : 'Não foi possível enviar o pedido.')
    } finally {
      setEnviando(false)
    }
  }

  async function aoCancelar(id: string) {
    setEnviando(true)
    setErroAcao(null)
    try {
      await cancelarSolicitacaoExclusao(id)
      setVersao((v) => v + 1)
    } catch (e) {
      setErroAcao(e instanceof ErroDeAplicacao ? e.message : 'Não foi possível cancelar o pedido.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="signup-form">
        <h1>Meus dados</h1>
        <p className="auth-subtitulo">
          Você pode ver e corrigir seus dados em <Link to="/meu-perfil">Meu perfil</Link>. Saiba o que coletamos e
          por quê na <Link to="/privacidade">Política de privacidade</Link>.
        </p>

        {erroAcao && <p className="form-alerta">{erroAcao}</p>}
        {erro && <p className="form-alerta">{erro}</p>}

        <h2 className="full meus-dados-titulo">Excluir minha conta</h2>

        {carregando ? (
          <p className="full">Carregando…</p>
        ) : pendente ? (
          <div className="full aviso-autonomia" role="status">
            <strong>Pedido de exclusão recebido em {new Date(pendente.criadaEm).toLocaleDateString('pt-BR')}.</strong>
            <p>
              A equipe vai concluir a exclusão em até 15 dias. Até lá, sua conta continua funcionando. Mudou de
              ideia? Você pode cancelar o pedido.
            </p>
            <button
              type="button"
              className="ghost-button"
              disabled={enviando}
              onClick={() => aoCancelar(pendente.id)}
            >
              Cancelar pedido de exclusão
            </button>
          </div>
        ) : (
          <form className="full meus-dados-form" onSubmit={aoPedir}>
            <p>
              A exclusão apaga seu perfil, seu anúncio, suas conversas, contratações e as avaliações ligadas a elas.{' '}
              <strong>Não dá para desfazer.</strong> Se houver uma contratação em andamento, combine o encerramento
              com a outra pessoa antes.
            </p>
            <label>
              Quer contar o motivo? (opcional)
              <textarea
                value={motivo}
                maxLength={1000}
                rows={3}
                onChange={(e) => setMotivo(e.target.value)}
              />
            </label>
            <label className="onboarding-consentimento">
              <input type="checkbox" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
              <span>Entendo que a exclusão é definitiva.</span>
            </label>
            <button type="submit" className="danger-button" disabled={!confirmado || enviando}>
              {enviando ? 'Enviando…' : 'Pedir a exclusão da minha conta'}
            </button>
          </form>
        )}

        {CONTATO_PRIVACIDADE && (
          <p className="full meus-dados-contato">
            Outros pedidos sobre seus dados (acesso, correção, portabilidade): escreva para{' '}
            <a href={`mailto:${CONTATO_PRIVACIDADE}`}>{CONTATO_PRIVACIDADE}</a>.
          </p>
        )}
      </div>
    </div>
  )
}
