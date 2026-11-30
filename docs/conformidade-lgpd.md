# Conformidade legal e LGPD

Referente à task **T10.1** da epic **E10 — Go-live do piloto** (#72).

---

## O que foi entregue

| Subtask | Onde está | Como conferir |
|---|---|---|
| Termos de uso | `/termos` (`src/pages/Termos.tsx`) | Abrir sem login; link no rodapé de toda página |
| Política de privacidade | `/privacidade` (`src/pages/Privacidade.tsx`) | Idem |
| Consentimento explícito no cadastro | Onboarding (`src/pages/Onboarding.tsx`) | Checkbox obrigatório com link para os dois textos e declaração de 18+; grava `consentimento_lgpd_em` **e** `termos_versao` em `profiles` |
| Canal de exclusão de dados | `/meus-dados` (pedido) + `/admin/exclusoes` (execução) | Ver "Fluxo de exclusão" abaixo |
| Aviso sobre risco de vínculo empregatício | `src/components/AvisoAutonomia.tsx` | Aparece no onboarding quando a pessoa escolhe "Profissional" ou "Os dois", e na seção 2 dos Termos |
| Plataforma não define preço, agenda nem exclusividade | Mesmo componente + Termos, seções 1, 2 e 6 | — |

## Versão dos termos

`VERSAO_TERMOS` em `src/lib/legal.ts` (hoje `2026-11-30`). Ao mudar **qualquer parágrafo com efeito jurídico** em `/termos` ou `/privacidade`:

1. Trocar a data em `VERSAO_TERMOS`.
2. Novos cadastros já gravam a versão nova.
3. Quem aceitou a versão antiga é encontrado por `select id from profiles where termos_versao is distinct from '<nova>'` — pedir novo aceite a essas pessoas (por notificação ou no próximo login).

Contas criadas antes desta task ficam com `termos_versao = NULL`: aceitaram o texto curto da T01.6. Antes do piloto com pessoas reais isso não importa (só há seed); se houver conta real antiga, tratá-la como "precisa aceitar de novo".

## Fluxo de exclusão

1. A pessoa entra, vai em **Meus dados** (rodapé) e pede a exclusão, confirmando que entende que é definitiva. Pode cancelar enquanto estiver pendente.
2. O pedido aparece em **/admin/exclusoes** com a contagem de dias. **Prazo: 15 dias** (é o que a Política promete).
3. O admin clica em *Executar exclusão* → confirma. A função `admin_executar_exclusao()`:
   - apaga as avaliações presas às contratações da pessoa (único `on delete restrict` do caminho);
   - apaga o usuário em `auth.users`, e a cascata leva perfil, anúncio, conversas, mensagens, contratações, notificações e assinaturas de push;
   - recusa se a conta tiver **pagamentos** (retenção fiscal — tratar à parte) ou se for a do próprio admin.
4. Fica só o registro `solicitacoes_exclusao` com `status = executada`, data e `profile_id = NULL` — prova de atendimento sem reter o dado.

Quem não consegue entrar (esqueceu a senha e o e-mail é sintético do login por telefone) usa o e-mail de privacidade, se `VITE_CONTATO_PRIVACIDADE` estiver configurado — o admin então cria o pedido pelo SQL Editor em nome da pessoa e executa pelo painel.

Tudo isso está coberto pela auditoria automática `supabase/tests/rls_ponta_a_ponta.sql` (seção 4), que roda no CI.

## Configuração

| Variável (Vercel → Production) | Para quê |
|---|---|
| `VITE_CONTATO_PRIVACIDADE` | E-mail do encarregado (LGPD art. 41), exibido em Termos, Privacidade e Meus dados. Sem ela, as páginas indicam só o canal dentro do app. Sugestão: `privacidade@<domínio da T10.2>` |

## O que NÃO está resolvido por código

- **Revisão jurídica.** Os textos foram escritos pelo grupo para o piloto, em linguagem simples. Antes de abrir fora do piloto, precisam passar por alguém da área (núcleo de prática jurídica da faculdade é uma boa opção gratuita).
- **Encarregado nomeado.** O grupo precisa decidir quem responde pelo e-mail de privacidade e registrar o nome aqui.
- **Verificação de idade.** O cadastro tem declaração de 18+, não checagem documental. A checagem existe só para quem pede o selo (E07).
