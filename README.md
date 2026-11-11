# UORT TV

Plataforma de comunicação digital (digital signage) da **UORT Ortopedia e Traumatologia**, Salvador/BA.

- **Player** para TVs horizontais (1920 × 1080, 16:9) e verticais (1080 × 1920, 9:16), com composições próprias para cada orientação, animações, pré-carregamento, recuperação de falhas, contingência e cache offline.
- **Painel administrativo** para criar peças, gerenciar mídias, montar a programação de cada TV, agendar campanhas e publicar, sem editar código.
- **Persistência em arquivos JSON versionados no GitHub**, gravados somente pelo servidor. A Vercel implanta cada publicação.

---

## Sumário

1. [Visão geral da arquitetura](#1-visão-geral-da-arquitetura)
2. [Rodar localmente](#2-rodar-localmente)
3. [Variáveis de ambiente](#3-variáveis-de-ambiente)
4. [Publicar no GitHub e na Vercel](#4-publicar-no-github-e-na-vercel)
5. [Abrir a TV em modo de reprodução](#5-abrir-a-tv-em-modo-de-reprodução)
6. [Uso do painel](#6-uso-do-painel)
7. [Fluxo de publicação](#7-fluxo-de-publicação)
8. [Templates e direção de arte](#8-templates-e-direção-de-arte)
9. [Funcionamento offline e confiabilidade](#9-funcionamento-offline-e-confiabilidade)
10. [Comunicação médica e conformidade](#10-comunicação-médica-e-conformidade)
11. [Testes](#11-testes)
12. [Limitações conhecidas](#12-limitações-conhecidas)
13. [Pendências de conteúdo da UORT](#13-pendências-de-conteúdo-da-uort)

---

## 1. Visão geral da arquitetura

| Camada | Onde | O que faz |
|---|---|---|
| Modelos de conteúdo | `src/lib/schema.ts`, `src/types/` | Esquemas Zod (fonte única) e tipos: unidades, telas, playlists, peças, templates, campanhas, mídias, configurações, aprovações, versões |
| Motor de programação | `src/lib/engine/schedule.ts` | Funções puras: campanhas por data/horário (fuso America/Bahia), regras de horário por tela, intercalação, prioridade |
| Manifesto | `src/lib/manifest.ts` | Converte os dados publicados (ou o rascunho, na prévia) no pacote que a TV reproduz, já resolvido para a orientação |
| Player público | `src/app/tv/[slug]`, `src/components/player/` | Palco escalável, templates, transições, pré-carregamento, contingência, Service Worker |
| Painel | `src/app/admin/`, `src/components/admin/` | Interface administrativa |
| Persistência | `src/lib/server/repository.ts` | GitHub (produção, commits agrupados) ou arquivos locais (desenvolvimento) |
| Publicação | `src/lib/publish.ts`, `src/lib/server/content.ts` | Validação, aprovação clínica, escopo por tela, verificação das mídias, versão |
| Autenticação | `src/lib/auth/`, `src/proxy.ts` | Senha com hash scrypt, sessão HMAC em cookie HttpOnly |

```
data/store.json      versão PUBLICADA (é o que as TVs reproduzem)
data/drafts.json     RASCUNHO do painel (nunca lido pelo player público)
public/media/        mídias (nomes com hash do conteúdo: nunca mudam)
public/brand/        logotipos e favicon
public/sw.js         Service Worker do player
scripts/             seed, hash de senha, teste de ponta a ponta, filtro de build da Vercel
tests/               testes automatizados (Vitest)
```

**Como a TV obtém a programação.** `/tv/[tela]` renderiza o manifesto publicado e depois consulta `/api/tv/[tela]` periodicamente. O manifesto contém **todas** as campanhas futuras com suas datas: o próprio player decide, pelo relógio, quando cada campanha entra ou sai. Por isso uma campanha agendada começa e termina sem nova publicação e sem novo deploy.

**Rascunho × publicado.** O painel lê e grava `data/drafts.json`. As TVs só leem `data/store.json`. Commits que alteram apenas o rascunho não geram nova implantação na Vercel (`scripts/vercel-ignore.sh`).

## 2. Rodar localmente

Requisitos: Node.js 20 ou superior.

```bash
npm install
```

```bash
npm run hash-password -- --secret
```

Crie `.env.local` (veja `.env.example`) com `ADMIN_USER`, o `ADMIN_PASSWORD_HASH` e o `SESSION_SECRET` gerados acima. Sem GitHub configurado, o painel grava direto nos arquivos `data/*.json` e `public/media/`.

```bash
npm run dev
```

- Painel: http://localhost:3000/admin
- TV horizontal: http://localhost:3000/tv/recepcao-horizontal
- TV vertical: http://localhost:3000/tv/corredor-vertical

Scripts: `npm run build`, `npm run start`, `npm run typecheck`, `npm test`, `npm run check` (tudo), `npm run e2e` (fluxos completos contra um servidor local), `npm run seed -- --force` (recria os dados iniciais; apaga a programação atual).

## 3. Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `ADMIN_USER` | sim | Usuário do painel |
| `ADMIN_PASSWORD_HASH` | sim | Hash gerado por `npm run hash-password` (formato `scrypt:N:r:p:sal:hash`). A senha nunca é gravada |
| `SESSION_SECRET` | sim | 32+ caracteres aleatórios (gerado com `--secret`) |
| `GITHUB_TOKEN` | produção | Token *fine-grained* restrito a este repositório |
| `GITHUB_OWNER` | produção | Usuário ou organização dona do repositório |
| `GITHUB_REPO` | produção | Nome do repositório |
| `GITHUB_BRANCH` | não | Branch implantada pela Vercel (padrão `main`) |
| `APP_URL` | não | Endereço público, para referência |

Não há credenciais padrão: sem as três primeiras, o login fica bloqueado e o painel avisa.

## 4. Publicar no GitHub e na Vercel

1. **Repositório.** Crie um repositório privado no GitHub e envie este projeto (o `.gitignore` já exclui `.env.local`).
2. **Token do GitHub (permissão mínima).** GitHub → Settings → Developer settings → *Fine-grained tokens* → Generate new token:
   - *Repository access*: **Only select repositories** → este repositório;
   - *Permissions* → *Repository permissions* → **Contents: Read and write** (nenhuma outra);
   - defina uma validade e anote a data para renovar.
3. **Vercel.** *Add New Project* → importe o repositório (framework Next.js detectado automaticamente). Em *Settings → Environment Variables*, cadastre todas as variáveis da seção 3 para *Production*.
4. **Deploy.** Cada publicação no painel cria um commit; a Vercel implanta em seguida. O `vercel.json` aponta para `scripts/vercel-ignore.sh`, que pula o build quando só o rascunho mudou.
5. **Conferência.** Acesse `/admin`, entre, abra *Pré-visualização* e depois `/tv/<tela>`.

## 5. Abrir a TV em modo de reprodução

Cada TV tem um endereço público fixo, sem login: `https://<seu-domínio>/tv/<identificador>` (veja *Telas*). A orientação vem da configuração da tela, não do nome do endereço.

- **Computador, mini PC ou TV box ligado à TV (recomendado):** Chrome ou Edge em modo quiosque, iniciando com o sistema:
  ```bash
  chrome --kiosk --autoplay-policy=no-user-gesture-required --noerrdialogs --disable-session-crashed-bubble https://SEU-DOMINIO/tv/recepcao-horizontal
  ```
  Desative a proteção de tela e a suspensão do sistema.
- **Navegador da Smart TV:** abra o endereço e toque uma vez para tela cheia (os navegadores exigem um gesto). Recursos como Service Worker e Wake Lock variam entre fabricantes; o player funciona sem eles, apenas sem cache offline.
- **TV vertical:** gire a imagem no sistema operacional. Se não for possível, use *Telas → Rotação aplicada pelo player* (90° ou 270°).
- **Overscan:** ajuste a margem de segurança em *Telas*.
- **Diagnóstico:** `?peca=<id>` repete uma única peça publicada; `?estatico=1` desliga as animações (navegadores muito limitados); `?draft=1` mostra o rascunho (somente com sessão do painel).

Áudio: o player nunca usa som (vídeos sempre mudos).

## 6. Uso do painel

| Página | Para quê |
|---|---|
| Dashboard | Contadores, aprovações pendentes, versão publicada × implantada, acesso aos players |
| Peças | Biblioteca de peças com miniaturas 16:9 e 9:16; duplicar, arquivar |
| Nova peça / editor | Escolher o template, preencher textos, imagens, variação de layout, tema, cor, duração, transição, aprovação. Prévia ao vivo nas duas orientações com o mesmo motor das TVs. Enquadramento por orientação (ponto focal, zoom, foto exclusiva para 16:9 ou 9:16) |
| Mídias | Upload por arrastar e soltar (otimização automática para WebP), busca, categorias, orientação, autorização de uso, origem, associação a campanhas e especialidades, arquivamento |
| Programação | Escolher unidade e TV; arrastar para reordenar; duração, transição, ocultar, duplicar, remover, prioridade; duração total do ciclo; duplicar playlist para programação exclusiva |
| Pré-visualização | TV horizontal ou vertical, com ou sem moldura, escala, reproduzir/pausar/avançar/voltar/reiniciar, rascunho ou publicado, **simulação de data e hora** para testar campanhas, folha de contato, abrir em nova aba |
| Campanhas | Período, horário diário, dias da semana, prioridade, peças, unidades, telas, orientações, forma de exibição (intercalada, bloco no início do ciclo ou exclusiva) |
| Telas | Nome, identificador da URL, unidade, orientação, playlist, regras de horário, situação, intervalo de atualização, QR Code, margem, recarga diária, ajuste e rotação |
| Unidades | Endereços (exibidos nas peças só quando confirmados) e fuso horário |
| Configurações | Marca (logotipos, cores, fontes), contato, WhatsApp e links dos QR Codes, horários do Pronto Atendimento e exceções (feriados), horário de consultas, convênios, registro médico e diretor técnico, tela de contingência, padrões de reprodução |

Tudo fica no **rascunho** até *Salvar rascunho*; nada chega às TVs até *Publicar*. O navegador guarda uma cópia das edições não salvas.

## 7. Fluxo de publicação

1. Editar → 2. *Salvar rascunho* (commit em `data/drafts.json`) → 3. *Pré-visualizar* → 4. *Publicar*: escolher as telas, campanhas e/ou configurações → 5. o servidor valida esquema, referências, endereços, **aprovações clínicas** e **a existência de cada mídia no repositório** → 6. grava `data/store.json` + rascunho em **um único commit** → 7. a Vercel implanta → 8. o painel consulta `/api/version` até o site servir a nova versão → 9. cada TV verifica periodicamente, pré-carrega as mídias da versão nova e **troca no reinício do ciclo**.

Estados exibidos: *Alterações não salvas*, *Rascunho salvo · não publicado*, *Publicando…*, *Aguardando implantação* (commit enviado, implantação **ainda não confirmada**), *Publicado* (o site já serve a versão), *Erro*.

- **Escopo.** Telas fora da seleção mantêm a programação publicada. Se uma peça alterada também aparece em outra tela, o painel avisa antes.
- **Conflitos.** Cada gravação informa a revisão de origem; se outra pessoa salvou antes, a operação é recusada (409) e o painel pede para recarregar. No GitHub, a branch só avança por *fast-forward*; se outro commit chegar no meio, a operação é refeita e a revisão é conferida de novo.
- **Mídias e versões.** Os arquivos têm hash no nome: uma versão nunca mistura arquivos de outra, e o cache pode ser permanente.

## 8. Templates e direção de arte

Identidade extraída das landing pages e da apresentação estratégica da UORT: azul-petróleo `#0B252C`, `#0C5E6B`, teal `#178C9C`, ciano `#00C2CB`, tons claros `#E6F3F5`/`#F7FAFA`; títulos em **Onest** e textos em **Figtree** (fontes empacotadas no build, funcionam offline; Manrope e Inter disponíveis como alternativa). Elemento gráfico: arcos concêntricos derivados do “U” e trajetórias curvas (movimento).

Cada template tem **uma composição para 16:9 e outra para 9:16** (não é rotação nem redimensionamento):

| Template | Variações | Uso |
|---|---|---|
| Abertura / encerramento | foto · gráfico com contato | Marca e conceito |
| Pronto Atendimento | chamada com foto · horários em destaque | Horários vindos das Configurações, aviso automático de feriados |
| Especialidade | painel · imersivo · recorte em arco · tipográfico | Coluna, joelho, quadril, ombro… |
| Tratamentos | cartões | Sempre com o aviso de que a indicação depende de avaliação |
| Orientação de saúde | lista numerada · cartões | Conteúdo educativo, nunca diagnóstico |
| Institucional | galeria (2–4 fotos) | Estrutura real da clínica |
| Mensagem | tipográfica · com foto | Frases institucionais (ex.: fisioterapia) |
| Movimento | trajetória de fases | “Movimento em todas as fases da vida” |
| Convênios | grade paginada | Logos dos convênios ativos |
| Campanha | faixa · faixa com tópicos | Cor própria da campanha |
| Agendamento | padrão | Telefone, WhatsApp, QR Code (link real) e endereço confirmado |
| Vídeo | — | Mudo, com imagem substituta |
| Arte pronta | — | Nunca cortada; sem a versão da orientação, recebe composição de adaptação |
| Personagem | — | Só com arquivos oficiais aprovados; sem arquivo, a peça não é exibida |

Transições: fade, dissolução lenta, zoom fotográfico, deslocamento lateral, subida, máscara e arco — apenas `transform`, `opacity` e `clip-path`. Peças informativas (horários, convênios, contato) usam movimentos mínimos.

**Programação inicial (15 peças, nas duas orientações):** abertura, Pronto Atendimento, Coluna, orientação sobre postura no trabalho, Joelho, Fisioterapia, Estrutura, horários do Pronto Atendimento, Ombro, tratamentos (SIS, ondas de choque, ácido hialurônico, fisioterapia), convênios, Quadril, prevenção de lesões, agendamento e encerramento. Três TVs demonstrativas: recepção (horizontal), corredor (vertical, playlist própria e sem QR Code) e sala de espera (horizontal). Campanhas demonstrativas: Novembro Azul (publicada, ativa em novembro/2026) e Prevenção de quedas (só no rascunho, programada para dezembro, aguardando aprovação).

## 9. Funcionamento offline e confiabilidade

- **Service Worker** (`public/sw.js`, somente em produção): mídias, logotipos e arquivos estáticos em cache permanente; página e manifesto da TV com “rede primeiro, cópia local se offline”; mantém as mídias das duas últimas versões e apaga as antigas.
- **Última programação válida** também fica no `localStorage` (TVs sem Service Worker).
- **Sem internet:** o player continua o loop com o que tem; não exibe tela preta.
- **Falha de mídia:** a peça é pulada (e só é tentada de novo depois de 5 minutos). Se nenhuma peça puder ser exibida, aparece a **tela institucional de contingência**, com nova tentativa a cada minuto. Erros de renderização de um template também só pulam a peça.
- **Memória:** no máximo duas peças montadas ao mesmo tempo; cache de pré-carregamento limitado; vídeos liberados ao sair; recarga diária opcional (só se o servidor responder) e no máximo 3 recargas automáticas por hora.
- **Troca de versão:** só no reinício do ciclo, depois de pré-carregar as mídias novas.
- **Tela em manutenção/inativa:** exibe a tela institucional.

Compatibilidade: testado em Chromium (Chrome/Edge). Smart TVs (Tizen, webOS, Android TV) usam navegadores baseados em Chromium de versões variadas; recursos opcionais (Service Worker, Wake Lock, `decode()`, Fullscreen) têm alternativas. Para máxima estabilidade, prefira um mini PC/TV box com Chrome atualizado.

## 10. Comunicação médica e conformidade

- Peças marcadas como **conteúdo clínico** (especialidades, tratamentos, orientações, campanhas de saúde) só são publicadas, quando novas ou alteradas, com situação **Aprovado**; o registro guarda responsável pela criação, pela revisão, data, autorização de imagem, origem da mídia e observações.
- Configurações → *Registro médico*: registro do estabelecimento e diretor técnico (CRM/RQE), exibidos de forma discreta quando habilitados (Resolução CFM nº 2.336/2023). **Nenhum dado de registro foi inventado: os campos estão vazios até a UORT preencher.**
- Mídias têm status de autorização (autorizada, pendente, não requer, restrita). Restritas nunca são publicadas; pendentes geram aviso.
- Imagens ilustrativas (geradas por IA) ficam marcadas e não são usadas como “instalações reais”.
- Os textos iniciais evitam promessas de cura, garantias e diagnósticos. O sistema facilita a conformidade, mas **não substitui a revisão** da equipe responsável.
- O painel não coleta dados de pacientes; o player não usa cookies nem rastreamento.

## 11. Testes

```bash
npm test
```

28 testes (Vitest) cobrem fuso horário, campanhas (programada, em exibição, fora do horário, encerrada), intercalação/bloco/exclusiva, regras de horário, peças ocultas/arquivadas/sem orientação, prioridade, arte pronta com adaptação, personagem sem arquivo, enquadramento por orientação, publicação seletiva, bloqueio clínico, mídia inexistente, endereço duplicado, hash de senha e sessão.

```bash
UORT_E2E_URL=http://localhost:3000 UORT_E2E_PASSWORD=<senha local> npm run e2e
```

Contra um servidor local (`npm run build && npm run start`), executa 18 verificações: login inválido/válido, cookie HttpOnly, bloqueio de outra origem, rascunho que não altera a TV, conflito de revisão, upload válido e arquivo falso, segunda TV com programação própria, publicação somente dessa TV, nova versão servida, TV fora do escopo preservada, mídia nova servida e bloqueio de conteúdo clínico sem aprovação. Os dados são restaurados ao final.

## 12. Limitações conhecidas

- **Git como banco de dados:** cada salvamento é um commit; o histórico cresce. Adequado para a escala de uma clínica (algumas edições por dia). Para muitos editores simultâneos ou alto volume, migre a persistência (a interface `Repository` isola essa troca).
- **Tamanho de upload:** a Vercel limita cada requisição a ~4,5 MB. Imagens são otimizadas no navegador e enviadas em lotes; **vídeos acima de ~4 MB não podem ser enviados em produção** nesta versão. Para vídeos maiores, configure armazenamento de objetos (ex.: Cloudflare R2) — o ponto de troca é `src/app/api/admin/media/route.ts` + `public/media` como URL base. O GitHub também limita arquivos a 100 MB e repositórios grandes ficam lentos.
- **Implantação:** após publicar, a TV só recebe a versão depois que a Vercel termina o deploy (em geral 1–3 minutos). O painel confirma pela versão servida em `/api/version`; não há integração com a API da Vercel.
- **Monitoramento das TVs:** não há verificação de que cada aparelho está ligado/conectado; o painel mostra apenas a configuração.
- **Limite de tentativas de login** é por instância do servidor (memória); somado ao atraso fixo por tentativa e ao hash scrypt.
- **Em servidor próprio (`next start`)**, mídias enviadas depois da inicialização são servidas por uma rota de contingência (`/api/media/*`).

## 13. Pendências de conteúdo da UORT

- **Logotipo em alta resolução ou vetorial.** Os arquivos atuais têm 339 × 144 px (suficiente em tamanhos médios; substitua em *Configurações → Marca*).
- **Foto de joelho** em alta resolução (a disponível tem 353 px; a peça de Joelho usa o layout tipográfico até lá).
- **Foto real ou autorizada de fisioterapia** e fotos de pessoas em diferentes fases da vida (peças hoje tipográficas).
- **Personagem oficial (Maia):** enviar os arquivos finais aprovados (PNG com fundo transparente) e associá-los à peça “Personagem institucional”. Nenhuma personagem substituta foi criada.
- **Confirmar autorização** das fotos da sessão da clínica para exibição em TV (estão como “autorizada” com observação para confirmar) e das imagens ilustrativas de especialidades.
- **Registro do estabelecimento e diretor técnico** (CRM/RQE) para o rodapé de responsabilidade técnica.
- **Horário das consultas agendadas** (diferente do Pronto Atendimento) e CEP da unidade.
- **Revisão clínica** das peças iniciais marcadas como “Em revisão”, e confirmação das campanhas demonstrativas.
