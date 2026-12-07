# Roadmap da plataforma da LAAUSP

Objetivo declarado: deixar de ser um site de consulta e virar a **ferramenta
oficial** onde as atléticas e a comunidade USP acompanham os Jogos da Liga.

Este arquivo é a lista viva do que falta e do que ainda não está decidido.
A skill `roadmap` (em `.claude/skills/roadmap/`) existe para consultar e
atualizar isto sem precisar reler o repositório inteiro.

---

## 1. Backend: Supabase, em andamento

Até 06/12/2026 o site era 100% estático: para conferir um login, **o navegador
baixava a base de filiados inteira**. Por isso `data/filiados.json` (~3.200
pessoas, com nome, e-mail e número USP) nunca foi publicado, e a área do atleta
no ar só reconhecia os atletas fictícios de `data/filiados.exemplo.json`.

Agora o projeto Supabase `laausp` (sa-east-1) guarda a base, e o esquema está
versionado em `supabase/migrations/`.

### O que já está no banco e no site

| Peça | Estado |
| --- | --- |
| Tabelas `atleticas`, `filiados`, `perfis`, `convites`, `leituras`, `feedback` com RLS | No banco. As 24 atléticas já foram carregadas; `filiados` está vazio |
| Papéis `diretoria`, `mesa`, `atleta`; convite por e-mail define o papel | No banco |
| `conferir_ecard`: a mesa manda o código lido e recebe só o veredito | No banco, testada com dados fictícios em transação desfeita |
| `vincular_ecard`: a mesa grava o código do cartão na filiação | No banco e em `restrito.html` |
| Feedback na tabela `feedback` | No site, testado de ponta a ponta |
| Login do atleta por link no e-mail da ficha | No site (`atleta.html`) |
| Login da mesa por link + papel no banco | No site (`restrito.html`) |
| `scripts/importar-supabase.py` para carregar `filiados.json` | Pronto, nunca rodado com a base real |

### O que falta para ir ao ar

1. **Carregar a base real.** Rodar `scripts/importar-supabase.py` na máquina
   que tem `data/filiados.json`, com a chave secreta no ambiente.
2. **SMTP próprio.** O e-mail padrão do Supabase só entrega para membros do
   projeto e tem limite baixo por hora. Sem SMTP, nenhum atleta recebe o link.
3. **URLs de retorno.** Em Authentication → URL Configuration, cadastrar
   `https://gabdias14.github.io/LAAUSP/**` (e o domínio próprio, se vier o D5).
4. **Cadastrar mesa e diretoria** em `convites`. Depende de D3.
5. **Painel da diretoria** para ler o feedback, convidar pessoas e ver as
   leituras sem abrir o painel do Supabase.

Decisão sobre hospedagem: o site continua no GitHub Pages. O Railway foi
considerado e descartado. Mover os arquivos estáticos não resolvia nada, e
como backend ele exigiria escrever à mão a autenticação e as permissões que o
Supabase já traz com a RLS.

---

## 2. Melhorias pendentes

| # | Item | Por que importa | Depende de |
| --- | --- | --- | --- |
| 1 | Publicar a base real de filiados com segurança | Banco e login prontos; falta rodar o import, configurar SMTP e as URLs de retorno (seção 1) | Você: base real e SMTP |
| 2 | Login de verdade | Atleta e mesa já usam link no e-mail. Falta a senha da pizzaria, que ainda é hash no `config.js` | Item 8 |
| 3 | Importar as fichas das demais atléticas | Só 145 de ~3.200 têm número USP, e sem ele **o e-Card não identifica o atleta** | Fichas das atléticas |
| 4 | Caixa de entrada do feedback | Já grava na tabela `feedback`; falta uma tela para a diretoria ler e mudar o status | Painel da diretoria |
| 7 | Atualização automática dos dados | Segunda 18h e sexta 23h, pedido da liga | Fazer os scripts buscarem a planilha (ver abaixo) |
| 8 | Fidelidade da pizzaria fora do `localStorage` | Some ao trocar de aparelho e é forjável pelo próprio atleta | Backend |
| 9 | Limpar o histórico do git | O repositório é público e o histórico ainda tem número USP, e-mail USP e código de e-Card reais | Decisão sua (reescrita é destrutiva) |
| 10 | Testes automatizados | Não existe nenhum; toda validação até aqui foi manual no navegador | — |
| 11 | Reservas de quadra | Planilha `[CONTROLE 2026] RESERVAS QUADRAS`, fora do MVP | Backend |
| 12 | Envio de súmulas pelos representantes | Fora do MVP | Backend |
| 13 | Painel da diretoria | Ler feedback, convidar mesa e diretoria e ver as leituras sem abrir o painel do Supabase | D3 |

### Detalhe do item 7 — por que a atualização semanal ainda não existe

Pedido: atualizar segunda às 18h e sexta às 23h. Em UTC, que é o fuso do cron do
GitHub Actions, isso é `0 21 * * 1` e `0 2 * * 6` — a sexta 23h BRT cai no sábado
em UTC, então o dia da semana muda.

O que impede, e não é só uma decisão:

1. **Os scripts não buscam nada.** `scripts/parse-sheet.py` consome um export
   manual em markdown (`scripts/export-planilha.md`), com marcadores
   `\[merged\]` de célula mesclada. Para rodar sozinho, ele precisaria ler a
   planilha direto — o caminho provável é `export?format=xlsx` mais openpyxl,
   que traz todas as abas e preserva as mesclagens numa requisição só.
2. **Não dá para escrever isso às cegas.** O ambiente onde este código foi
   desenvolvido bloqueia `docs.google.com` no proxy, então não foi possível
   inspecionar a estrutura real do arquivo nem testar o parser. Subir um
   workflow agendado com parser não verificado só produziria falha silenciosa
   duas vezes por semana.
3. **A metade do atleta não pode ser commitada.** O status do atleta vem de
   `data/filiados.json`, com ~3.200 pessoas. Com o banco pronto, o caminho é o
   workflow escrever direto no Supabase com a chave secreta guardada nos
   secrets do GitHub, e não commitar arquivo.

Ou seja: a parte de jogos e classificação é viável assim que o parser buscar a
planilha, e vale fazer. A parte do status do atleta passa a ser viável escrevendo no banco.

---

## 3. Dúvidas em aberto

**D1 — Séries Ouro e Prata.** O Artigo 16 diz que a série Ouro tem no máximo 8
equipes, mas o §4 descreve um chaveamento de 16 (1×16, 8×9, 4×13, 5×12 de um
lado; 2×15, 7×10, 3×14, 6×11 do outro). Os dois não fecham: ou o chaveamento de
16 é da competição inteira antes da divisão, ou cada série tem a própria chave.
Além disso, §1 vale para número par **e menor que 15**, e §2 para ímpar **e
menor que 16** — com 17 inscritos (Basquete M, Futsal F, Futsal M) nenhum dos
dois se aplica. Como a liga faz na prática?

**D2 — Critérios de desempate.** O regulamento remete aos "Regulamentos
Específicos de Modalidades", documento que não está no repositório. Sem ele não
dá para recalcular classificação a partir de resultados simulados — só para
simular o mata-mata a partir da classificação já publicada.

**D3 — Quem administra.** Quantas pessoas vão operar a ferramenta, e em quais
papéis (diretoria, representante de atlética, mesa)? Isso define o modelo de
permissão no backend.

**D4 — Base legal da LGPD.** Para exibir situação de filiação de terceiros, qual
a base legal e o texto de consentimento no formulário de filiação atual?

**D5 — Domínio e hospedagem.** A liga tem domínio próprio? Hoje está em
`gabdias14.github.io/LAAUSP`, que é uma conta pessoal — ruim para uma ferramenta
oficial.

**D6 — Formato do e-Card.** O QR do aplicativo da USP traz um código de cartão
de 10 dígitos, não o número USP; na Apple Wallet o mesmo cartão vira Code 128
com o número USP. O código de 10 dígitos muda quando a pessoa perde o cartão e
tira a segunda via?

**D7 — Estrutura da planilha.** Para automatizar a leitura é preciso saber como
as abas estão organizadas no arquivo original (nomes, posição das tabelas,
mesclagens). O export em markdown no repositório é um retrato, não a fonte.

---

## 4. Decidido

- **Wallet removido.** Apple Wallet e Google Wallet exigem certificado da liga
  (Apple Developer Program, US$ 99/ano) que não existe. Os botões nunca
  funcionaram. Gerador no histórico do git, se um dia houver credencial.
- **Feedback via Google Forms.** Escolhido em vez de Formspree ou Apps Script.
- **Elegibilidade por filiação, não por ficha.** Artigo 7 e Artigo 8 §1:
  qualquer atleta filiado regular de uma das atléticas da equipe pode jogar
  qualquer modalidade. Modalidade e naipe na ficha são intenção, não restrição.
- **Aba de classificação** (antigo item 5). Feita em 21/09/2026 em
  `classificacao.html`, com seletor de modalidade; `jogos.html` só aponta para ela.
- **Simulador de mata-mata** (antigo item 6). Feito em 21/09/2026. O corte entre
  Ouro e Prata ficou ajustável na tela porque D1 continua aberta, e não simula a
  fase de grupos porque D2 também continua.
- **Backend no Supabase, site no GitHub Pages** (06/12/2026). A conferência da
  mesa roda no servidor (`conferir_ecard`). Ordem do veredito: não encontrado,
  depois irregular, depois outra atlética, depois apto. Irregular vem antes de
  outra atlética porque é o impedimento que a mesa não resolve. `PENDENTE` conta
  como irregular: só `REGULAR` joga (Art. 7). Sem jogo escolhido, a função só diz
  se a filiação está regular.
- **Lista de inscritos local removida da mesa.** Importar CSV/JSON no aparelho e
  `data/atletas.json` competiam com a filiação como fonte da verdade. O vínculo
  e-Card ↔ número USP agora vai para o banco.
- **Repositório público.** Feito em 21/09/2026, com os dados pessoais do estado
  atual já removidos. O histórico não foi reescrito.
