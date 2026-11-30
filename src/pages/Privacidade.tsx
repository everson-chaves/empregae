import { Link } from 'react-router-dom'
import { CONTATO_PRIVACIDADE, formatarVersao, VERSAO_TERMOS } from '../lib/legal'

// T10.1 — Política de privacidade (LGPD, Lei 13.709/2018). Pública.
//
// Cada afirmação aqui corresponde a algo que o sistema faz de fato — se o
// sistema mudar (nova coleta, novo provedor), esta página muda junto e
// VERSAO_TERMOS (lib/legal.ts) é trocada. A tabela de "quem recebe" bate
// com os provedores decididos em docs/superpowers/specs (seção 3).
export default function Privacidade() {
  return (
    <section className="app-layout" style={{ gridTemplateColumns: '1fr' }}>
      <article className="sidebar profile-detail pagina-legal">
        <p className="eyebrow">Versão de {formatarVersao(VERSAO_TERMOS)}</p>
        <h2>Política de privacidade</h2>

        <p>
          Esta política explica quais dados pessoais o Empregaê usa, para quê, com quem compartilha e como você
          exerce seus direitos.
        </p>

        <h3>1. Dados que coletamos</h3>
        <ul>
          <li>
            <strong>Cadastro:</strong> nome, e-mail ou telefone de login e senha (guardada de forma cifrada — ninguém
            da equipe consegue lê-la).
          </li>
          <li>
            <strong>Anúncio (profissionais):</strong> foto, descrição, categorias, preço médio, bairro, cidade, raio
            de atendimento e o endereço usado para calcular distância.
          </li>
          <li>
            <strong>Uso do app:</strong> mensagens do chat, propostas e contratações, avaliações, denúncias e
            preferências de notificação.
          </li>
          <li>
            <strong>Verificação (opcional):</strong> foto de documento enviada por quem pede o selo, vista só pela
            equipe de verificação.
          </li>
          <li>
            <strong>Técnicos:</strong> registros de erro do app (mensagem técnica, tela e navegador), mantidos por até
            90 dias, e buscas realizadas, para medir o piloto.
          </li>
        </ul>

        <h3>2. Para que usamos</h3>
        <ul>
          <li>Mostrar profissionais perto de quem procura e permitir o contato pelo chat (execução do serviço).</li>
          <li>Enviar avisos de mensagens e contratações, conforme suas preferências (execução do serviço).</li>
          <li>Prevenir golpes e abusos, moderar denúncias e verificar identidade (legítimo interesse e segurança).</li>
          <li>Medir o piloto com números agregados, sem identificar pessoas (legítimo interesse).</li>
        </ul>

        <h3>3. O que fica protegido</h3>
        <ul>
          <li>
            Seu <strong>telefone</strong> não aparece na busca nem no perfil público. Ele só fica visível para a
            outra pessoa de uma conversa que você participa.
          </li>
          <li>
            Seu <strong>endereço exato</strong> nunca é mostrado: a busca exibe só bairro e distância aproximada.
          </li>
          <li>Mensagens do chat só podem ser lidas pelas duas pessoas da conversa.</li>
        </ul>

        <h3>4. Com quem compartilhamos</h3>
        <p>
          Não vendemos dados. Usamos fornecedores que processam dados em nosso nome: hospedagem do banco e
          autenticação (Supabase), hospedagem do site (Vercel), envio de e-mails (Resend), conversão de endereço em
          coordenada (provedor de geocodificação) e notificações push do seu navegador. Alguns desses fornecedores
          ficam fora do Brasil; a transferência segue o art. 33 da LGPD.
        </p>

        <h3>5. Por quanto tempo guardamos</h3>
        <p>
          Enquanto sua conta existir. Ao excluir a conta, apagamos perfil, anúncio, conversas, contratações e
          avaliações ligadas a ela. Registros de erro são apagados automaticamente após 90 dias. Guardamos apenas o
          registro de que o pedido de exclusão foi atendido, sem seus dados.
        </p>

        <h3>6. Seus direitos</h3>
        <p>
          Você pode, a qualquer momento: confirmar se tratamos seus dados, acessá-los, corrigi-los (na página{' '}
          <Link to="/meu-perfil">Meu perfil</Link>), pedir a exclusão, revogar o consentimento e pedir informações
          sobre compartilhamento.
        </p>
        <p>
          <strong>Para excluir sua conta</strong>, entre e acesse <Link to="/meus-dados">Meus dados</Link>. O pedido
          é atendido em até 15 dias.
          {CONTATO_PRIVACIDADE ? (
            <>
              {' '}Se não conseguir entrar, escreva para{' '}
              <a href={`mailto:${CONTATO_PRIVACIDADE}`}>{CONTATO_PRIVACIDADE}</a>.
            </>
          ) : null}
        </p>

        <h3>7. Encarregado de dados</h3>
        <p>
          O contato do encarregado pelo tratamento de dados pessoais é
          {CONTATO_PRIVACIDADE ? (
            <>
              {' '}<a href={`mailto:${CONTATO_PRIVACIDADE}`}>{CONTATO_PRIVACIDADE}</a>
            </>
          ) : (
            ' feito pela página Meus dados, dentro do app'
          )}
          . Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
        </p>
      </article>
    </section>
  )
}
