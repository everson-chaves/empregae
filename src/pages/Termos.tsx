import { Link } from 'react-router-dom'
import AvisoAutonomia from '../components/AvisoAutonomia'
import { CONTATO_PRIVACIDADE, formatarVersao, VERSAO_TERMOS } from '../lib/legal'

// T10.1 — Termos de uso. Página pública (sem login): precisa poder ser lida
// ANTES de criar a conta.
//
// Texto escrito pelo grupo para o piloto, em linguagem simples, pensado para
// o público do app. Antes de operar fora do piloto, deve passar por revisão
// jurídica (ver docs/conformidade-lgpd.md). Ao mudar um parágrafo com efeito
// jurídico, troque VERSAO_TERMOS em lib/legal.ts.
export default function Termos() {
  return (
    <section className="app-layout" style={{ gridTemplateColumns: '1fr' }}>
      <article className="sidebar profile-detail pagina-legal">
        <p className="eyebrow">Versão de {formatarVersao(VERSAO_TERMOS)}</p>
        <h2>Termos de uso do Empregaê</h2>

        <h3>1. O que é o Empregaê</h3>
        <p>
          O Empregaê é um classificado de serviços do bairro. Ele ajuda quem precisa de um serviço (cliente) a
          encontrar quem presta esse serviço (profissional) perto de casa, e oferece um chat para os dois
          combinarem. O Empregaê <strong>não presta os serviços</strong>, não é parte do acordo entre cliente e
          profissional e não recebe pagamento pelo serviço contratado.
        </p>

        <h3>2. O Empregaê não é empregador</h3>
        <p>
          O Empregaê não define preço, agenda, forma de trabalho nem exige exclusividade de ninguém. Cada profissional
          decide o que anuncia, quanto cobra, quais pedidos aceita e quando atende.
        </p>
        <AvisoAutonomia />

        <h3>3. Cadastro</h3>
        <ul>
          <li>Para usar o chat, contratar ou anunciar é preciso ter 18 anos ou mais e criar uma conta.</li>
          <li>As informações do cadastro e do anúncio devem ser verdadeiras e mantidas atualizadas.</li>
          <li>A conta é pessoal. Não compartilhe sua senha.</li>
        </ul>

        <h3>4. Regras de convivência</h3>
        <ul>
          <li>É proibido anunciar serviço ilegal, ofensivo ou que você não presta de verdade.</li>
          <li>É proibido usar o chat para assédio, golpe, discriminação ou spam.</li>
          <li>
            Avaliações só existem depois de uma contratação concluída e devem refletir a experiência real. Avaliação
            falsa ou ofensiva pode ser ocultada.
          </li>
          <li>
            Quem descumprir estas regras pode ter o anúncio suspenso ou a conta encerrada. Denúncias são analisadas
            pela equipe.
          </li>
        </ul>

        <h3>5. Selo de verificação</h3>
        <p>
          O selo "Verificado" indica uma checagem pontual, com escopo e validade declarados em{' '}
          <Link to="/verificacao/escopo">o que o selo significa</Link>. Ele reduz risco, mas não é garantia da
          qualidade do serviço nem da conduta do profissional.
        </p>

        <h3>6. Responsabilidades</h3>
        <p>
          Preço, prazo, qualidade, materiais e pagamento do serviço são combinados diretamente entre cliente e
          profissional, que respondem por esse acordo. O Empregaê responde pelo funcionamento da plataforma e pelo
          tratamento dos dados pessoais, conforme a <Link to="/privacidade">Política de Privacidade</Link>.
        </p>

        <h3>7. Piloto</h3>
        <p>
          O Empregaê está em fase de piloto, numa região delimitada. Funcionalidades podem mudar ou ficar
          indisponíveis temporariamente. Mudanças nestes termos serão avisadas no app, e um novo aceite será pedido
          quando forem relevantes.
        </p>

        <h3>8. Contato</h3>
        <p>
          Dúvidas, denúncias ou pedidos: use o canal de denúncia no perfil do profissional, a página{' '}
          <Link to="/meus-dados">Meus dados</Link>
          {CONTATO_PRIVACIDADE ? (
            <>
              {' '}ou o e-mail <a href={`mailto:${CONTATO_PRIVACIDADE}`}>{CONTATO_PRIVACIDADE}</a>
            </>
          ) : null}
          .
        </p>
      </article>
    </section>
  )
}
