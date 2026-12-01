# Plano B da demonstração

Referente à task **T10.6** da epic **E10 — Go-live do piloto** (#77).

Premissa: **na hora da banca, alguma coisa vai falhar** — Wi-Fi da sala, 4G sem sinal, projeto do Supabase pausado, push que não chega, notebook que não espelha. O plano B é decidido antes, não improvisado.

---

## Camadas de defesa

| Camada | O que é | Quando usar |
|---|---|---|
| **A. Ao vivo em produção** | O piloto real, no domínio de produção, com dados reais da praça | Padrão |
| **B. Ao vivo em ambiente de demo** | Projeto Supabase de **dev**, com o seed, publicado num preview da Vercel | Produção instável, ou não convém expor dados reais de profissionais na sala |
| **C. Vídeo gravado** | Gravação da demo completa (abaixo), offline no notebook **e** num pendrive | Sem internet, ou qualquer falha em A/B que não se resolva em 30 segundos |
| **D. Prints** | Slides com as telas principais e os números do piloto | Se nem o vídeo rodar |

**Regra dos 30 segundos:** travou e não voltou em 30 s → muda de camada sem pedir desculpa demais. "Para não perdermos tempo, vou mostrar a gravação do mesmo fluxo."

## Ambiente estável para a banca

Na semana da apresentação:

- [ ] **Supabase Pro** contratado (T10.2) — ou, se ainda no Free, o **monitor** rodando a cada 30 min impede a pausa por inatividade. Conferir em *Actions → Monitor* que as últimas execuções estão verdes.
- [ ] Ambiente B pronto: projeto de dev com `supabase db reset` recente (seed limpo), URL do preview anotada.
- [ ] **Congelamento de código** 48 h antes: nada de merge na `main` nesse intervalo.
- [ ] Duas contas preparadas e já logadas, em dois aparelhos (ou duas janelas anônimas): **cliente** e **profissional**. No seed: senha `empregae123`, e-mails `*@empregae.local` (ver `supabase/seed.sql`).
- [ ] Conta **admin** logada numa terceira aba, já em `/admin/metricas`.
- [ ] Notificações push autorizadas nos dois aparelhos e testadas no dia.
- [ ] Hotspot de celular como segunda internet, testado na sala se possível.
- [ ] Notebook com o vídeo **baixado** (não link), modo avião testado, áudio testado.

## Roteiro do vídeo (≈ 4 minutos)

Gravar em tela de celular (espelhamento ou emulador em modo retrato), com narração. Mesmo fluxo da demo ao vivo — quem assiste não deve perceber diferença de conteúdo.

1. **(0:00) Busca sem login** — abrir o app, buscar "eletricista" no bairro da praça; mostrar distância, preço médio, selo e avaliações.
2. **(0:30) Perfil e privacidade** — abrir um perfil; mostrar que telefone e endereço não aparecem.
3. **(0:50) Cadastro do cliente** — cadastrar por telefone; onboarding com termos e consentimento.
4. **(1:20) Conversa** — iniciar conversa; do outro lado, o profissional recebe o **push** e responde em tempo real.
5. **(2:00) Contratação** — proposta → aceite → conclusão.
6. **(2:30) Avaliação verificada** — cliente avalia; a nota entra no perfil (só existe porque a contratação foi concluída).
7. **(2:50) Lado do profissional** — onboarding com o **aviso de autonomia**; anúncio; pedido de selo.
8. **(3:20) Painel admin** — fila de verificação, moderação e **métricas do piloto** (profissionais na praça, densidade, contratações).
9. **(3:50) LGPD** — rodapé: termos, privacidade e "Meus dados" com o pedido de exclusão.

Guardar o arquivo final como `empregae-demo-v1.mp4` no drive do grupo e no pendrive. **Não** commitar vídeo no repositório.

## Ensaio

- [ ] Ensaio completo com camada A, cronometrado.
- [ ] Ensaio forçando a troca A → C no meio (alguém desliga o Wi-Fi sem avisar).
- [ ] Cada integrante sabe executar a demo sozinho — se quem apresenta faltar, a demo não falta.

Ver também `docs/roteiro-apresentacao.md` (pitch) e `docs/demo.md` (roteiro de demonstração).
