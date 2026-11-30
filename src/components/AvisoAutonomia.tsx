// T10.1 — Aviso sobre risco de vínculo empregatício.
//
// O Empregaê é um classificado: aproxima quem precisa de um serviço de quem
// o presta. Se a plataforma passasse a definir preço, agenda ou exclusividade,
// ela estaria exercendo subordinação — e aí o "classificado" vira
// intermediação de mão de obra, com risco de vínculo (CLT, art. 3º). Este
// aviso aparece onde a pessoa decide virar profissional (onboarding) e nos
// Termos; o texto é um só, para não divergir.
export default function AvisoAutonomia({ compacto = false }: { compacto?: boolean }) {
  return (
    <div className="aviso-autonomia" role="note">
      <strong>Você trabalha por conta própria.</strong>
      <p>
        O Empregaê não define seu preço, sua agenda nem exige exclusividade, e não é seu empregador. Você escolhe
        quais serviços aceita, quanto cobra e quando atende, e pode anunciar em qualquer outro lugar.
      </p>
      {!compacto && (
        <p>
          Quem contrata também deve tratar o serviço como trabalho autônomo e pontual. Uma relação contínua, com
          horário fixo, subordinação e pagamento regular, pode caracterizar vínculo de emprego entre quem contrata
          e quem presta o serviço — com os direitos trabalhistas que isso implica. Na dúvida, procure orientação
          (sindicato, Defensoria Pública ou um advogado).
        </p>
      )}
    </div>
  )
}
