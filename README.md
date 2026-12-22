# Escritório Digital

Protótipo funcional do fluxo de projetos de extensão da UFJF: mural de oportunidades liberadas pelo CAEX, manifestação de interesse, notificação da coordenação, liberação de contato, relatório final e emissão de certificado.

- **Nome oficial / documental:** Escritório de Soluções Digitais para apoio a Projetos de Extensão (usado no certificado, nos e-mails e na documentação)
- **Nome curto exibido na UI:** Escritório Digital
- **Sigla técnica:** ESD (chaves de armazenamento local e logs)

## Como executar

Terminal 1 — API mock (porta 3001):

```bash
npm install
npm run dev
```

Terminal 2 — interface (porta 5173):

```bash
cd client
npm install
npm run dev
```

Abra <http://localhost:5173>. O Vite proxy encaminha `/api` para a API em `http://localhost:3001`.

Outros comandos:

```bash
npm test                 # smoke test de ponta a ponta contra a API em localhost:3001
cd client && npm run lint
cd client && npm run build   # a API passa a servir client/dist automaticamente
```

## Perfis de usuário (5 perfis)

O sistema reconhece **5 perfis** (`client/src/constants.js` → `PERFIL_LABEL`, `src/constants.js` → `PERFIL`):

| Perfil | Papel no protótipo |
| --- | --- |
| `Discente` | Manifesta interesse no mural, acompanha a inscrição, envia o relatório final e consulta o certificado. |
| `Docente` | Pode propor/coordenar projetos e marcar aguardando retorno. |
| `Servidor` | Servidor **técnico-administrativo atuante na UFJF**; também pode propor/coordenar projetos e marcar aguardando retorno, nas mesmas condições de `Docente`. |
| `CAEX` | Coordenação de Extensão: cadastra/libera projetos no mural, libera contato da coordenação, **nega solicitações**, emite certificados e consulta notificações/auditoria. |
| `Administrador` | Compartilha as permissões administrativas do CAEX (ver abaixo). |

Docente e servidor são os dois perfis elegíveis à coordenação de projetos, centralizados no helper `isCoordenadorPotencial(usuario)` e aplicados no filtro de coordenadores de `NovoProjeto`. O identificador institucional de cada perfil é exibido no cabeçalho (`Matrícula`, `SIAPE`, `Departamento`, `Setor`).

### Permissões do Administrador (Ata 03/12/2026)

A ata define que administradores devem ter os mesmos acessos de professores, alunos e CAEX. Interpretação adotada no protótipo:

- **Ações administrativas (iguais às do CAEX):** `administrador` e `caex` formam `PERFIS_GESTORES` no backend (`src/constants.js`), podendo criar/publicar projetos, liberar o contato da coordenação, negar solicitações, emitir certificados, marcar notificações como lidas e consultar notificações e e-mails enviados. No Painel CAEX, ambos executam as mesmas ações em `NovoProjeto` e `Solicitacoes`.
- **Visão de aluno:** `administrador` também tem acesso ao **Mural de projetos** (aba inicial), podendo explorar oportunidades e requisitos.
- **Visões pessoais:** *Minhas inscrições* (`GET /inscricoes/minhas`, restrito a `discente`) e *Meus projetos* (`GET /projetos/meus`, restrito a `docente`/`servidor`) são vinculadas aos registros próprios da pessoa autenticada e, portanto, não se aplicam a um perfil administrativo. A supervisão geral de todas as inscrições e projetos é feita pelas abas administrativas do Painel CAEX.

Não há CRUD de usuários: no protótipo os usuários são seed e, em produção, a identidade vem do SSO/SIGA.

## Pessoas fictícias de demonstração

O acesso é por **CPF e senha** (nunca matrícula), com máscara visual `000.000.000-00`, validação dos dígitos verificadores e envio do CPF sem pontuação. A senha de demonstração é a mesma para todas as pessoas: `senha123`.

> **Somente demonstração:** os botões de perfis rápidos na tela de login e esta lista de CPFs fictícios existem apenas para facilitar a demo. Em produção, a identificação deve vir exclusivamente do SSO/SIGA institucional e **a lista de usuários/CPFs não deve existir** (LGPD).

| Perfil | Nome | CPF |
| --- | --- | --- |
| Discente | Ana Beatriz Lima | `111.444.777-35` |
| Discente | João Pedro Alves | `123.456.789-09` |
| Docente | Prof. Carlos Eduardo Rocha | `987.654.321-00` |
| Servidor | Marta Helena Souza | `456.789.123-64` |
| CAEX | Equipe CAEX | `321.654.987-91` |
| Administrador | Administração Escritório de Soluções Digitais | `654.321.987-46` |

Esses CPFs são fictícios e servem apenas ao protótipo. A senha nunca é devolvida nas respostas da API. Em produção, a autenticação deve vir do SIGA/SSO institucional.

### Reset do mock

Os dados vivem em memória em `src/store.js` e são reiniciados ao parar e iniciar novamente a API (`npm run dev`). Para voltar ao estado inicial de demonstração: pare o processo da API, execute `npm run dev` de novo e recarregue a interface. O `npm test` consome o estado da instância em execução, então reinicie a API antes de gravar uma demo.

## Modelo de domínio — especialização de `Usuario`

**Implementação atual (Nível 1, JavaScript):** existe uma única entidade `Usuario` no seed/mock (`src/store.js`), com o discriminador `perfil` (`discente`, `docente`, `servidor`, `caex`, `administrador`) e campos extras conforme o perfil:

| Perfil | Campos específicos |
| --- | --- |
| `discente` | `matricula` |
| `docente` | `siape`, `departamento` |
| `servidor` | `siape`, `setor` |
| `caex` | `setor` |
| `administrador` | `setor` |

Os campos comuns (`id`, `nome`, `cpf`, `perfil`, além de `email`, `curso` quando aplicável) estão presentes em todos. `client/src/constants.js` concentra o vocabulário da especialização: `PERFIL_CAMPOS` (quais campos cada perfil possui), `PERFIL_CAMPO_LABEL` (rótulos para exibição no cabeçalho) e `isCoordenadorPotencial(usuario)`.

**Modelo conceitual (Nível 2):** trata-se de uma **especialização total e disjunta** em 5 subtipos de `Usuario`: todo usuário pertence a exatamente um subtipo, e cada subtipo define seus próprios identificadores institucionais (`matricula` para discentes; `siape` para docentes/servidores; `setor` para gestores). Nenhum campo específico de um subtipo é obrigatório em outro.

**"Coordenador" não é um subtipo:** é um **papel derivado** da relação `Projeto.coordenadorId`. Um usuário só assume esse papel quando é apontado como coordenador de um projeto, e a regra de negócio restringe esse apontamento a `docente` ou `servidor` (`isCoordenadorPotencial`, validado também em `POST /projetos`). O mesmo docente pode coordenar nenhum ou vários projetos sem mudar seu `perfil`.

**Evolução para union discriminada em TypeScript (Nível 3):** quando a API real da UFJF estiver disponível, tipar os DTOs de resposta a partir do contrato e substituir o objeto único por uma união discriminada por `perfil`:

```ts
type BaseUsuario = { id: string; nome: string; cpf: string; email?: string }

type Discente = BaseUsuario & { perfil: 'discente'; matricula: string; curso?: string }
type Docente = BaseUsuario & { perfil: 'docente'; siape: string; departamento: string }
type Servidor = BaseUsuario & { perfil: 'servidor'; siape: string; setor: string }
type Caex = BaseUsuario & { perfil: 'caex'; setor: string }
type Administrador = BaseUsuario & { perfil: 'administrador'; setor: string }

type Usuario = Discente | Docente | Servidor | Caex | Administrador

// type guard: estreita para os subtipos elegíveis à coordenação
const isCoordenadorPotencial = (u: Usuario): u is Docente | Servidor =>
  u.perfil === 'docente' || u.perfil === 'servidor'
```

Com a união, o compilador garante acesso seguro a `usuario.matricula` ou `usuario.siape` após estreitar por `perfil`, elimina campos opcionais espalhados e evita `as` nos componentes. `PERFIL_CAMPOS`/`PERFIL_CAMPO_LABEL` continuam úteis como metadados de runtime para montar o identificador do cabeçalho; a validação de `Projeto.coordenadorId` passa a checar o subtipo no backend real.

## Roteiro de demonstração

1. **Entrar como discente** (Ana, `111.444.777-35` / `senha123`) e abrir o **Mural de projetos**: ver os badges de status, a busca e o filtro por modalidade. Os requisitos são informativos e não bloqueiam a inscrição.
2. **Manifestar interesse** em um projeto: abrir os detalhes ou clicar em *Tenho interesse*, confirmar no modal (fecha com `Esc`, bloqueia o botão durante o envio). O projeto sai do mural e o status da inscrição passa a `em_contato`.
3. **Entrar como CAEX** (Equipe CAEX, `321.654.987-91` / `senha123`): em *Solicitações*, ver a nova demanda com badge *Em contato*; em *Notificações*, ver os avisos gerados; em *E-mails enviados*, conferir os e-mails simulados. Clicar em **Liberar contato** → inscrição passa a `em_andamento` e o contato da coordenação fica visível ao discente.
4. **Entrar como coordenação** (Prof. Carlos Eduardo Rocha, `987.654.321-00` / `senha123`): em *Meus projetos*, marcar **Aguardando retorno** → status `aguardando_retorno`.
5. **Voltar como discente** (Ana): em *Minhas inscrições*, acompanhar a linha do tempo e enviar o **relatório final** (texto com mínimo de 20 caracteres, após `trim`, e anexo opcional). O nome do arquivo anexado aparece em *Minhas inscrições*, *Meus projetos* e *Solicitações*.
6. **Voltar como CAEX**: em *Solicitações*, emitir o **certificado** → inscrição `concluida`, badge *Concluída* e código verificável; em *Minhas inscrições* o discente vê o modal do certificado. A verificação pública do certificado está em `GET /api/inscricoes/certificados/:codigo`.
7. **Cadastrar projeto**: como CAEX, abrir *Novo projeto*, escolher coordenador docente/servidor e informar requisitos um por linha (linhas vazias e espaços são descartados). O projeto aparece no mural com status `disponivel`.
8. **Negar solicitação** (CAEX ou Administrador): como outro discente (João, `123.456.789-09` / `senha123`), manifestar interesse em um projeto disponível; voltar como CAEX ou Administração, abrir *Solicitações* e clicar em **Negar solicitação** na inscrição `em_contato`. O status passa a `negado` (badge vermelho), a inscrição sai do filtro *Em contato* e aparece no filtro *Negado*, com registro de e-mail e notificação. Ao entrar como o discente, *Minhas inscrições* mostra o encerramento por negativa, a linha do tempo interrompida e **não** oferece o formulário de relatório (o backend também rejeita `POST /inscricoes/:id/relatorio` com `409`).

## Escopo e restrições (SIGA / UFJF)

O sistema é **à parte do SIGA**, mas consulta dados acadêmicos do BD da UFJF em **modo somente leitura** (identificação por CPF, vínculo ativo, curso/departamento). A carga horária exibida nos projetos é informativa.

Vedações explícitas do protótipo e da integração futura:

- **Não lança horas** no histórico acadêmico do discente.
- **Não registra transações bancárias nem folha de bolsa** (nenhum cálculo ou pagamento de bolsa).
- **Não altera dados acadêmicos** do aluno nem do servidor/docente.
- **Único artefato final emitido: o certificado** de participação, com código de verificação pública.

Nenhuma rota da API mock executa essas operações proibidas; `client/src/api.js` documenta esse contrato para a API real.

## Contrato da API

Base: `/api` (proxy Vite no desenvolvimento). Autenticação: `Authorization: Bearer <token>` obtido em `POST /api/auth/login`; erros retornam `{ "erro": "..." }` com status HTTP adequado (400, 401, 403, 404, 409).

### Estado do Projeto vs. Estado da Inscrição

O enum canônico está em `client/src/constants.js` (`STATUS`, `STATUS_PROJETO`, `STATUS_INSCRICAO`, `STATUS_LABEL`, `STATUS_COR`). Os dois domínios compartilham um vocabulário único em `snake_case`, mas têm conjuntos próprios e não confundem `concluido` (projeto) com `concluida` (inscrição):

| Domínio | Códigos canônicos | Rotulagem | Cor do badge |
| --- | --- | --- | --- |
| **Projeto** (`STATUS_PROJETO`) | `disponivel` | Disponível | verde |
| **Projeto** | `em_andamento` | Em andamento | azul |
| **Projeto** | `aguardando_retorno` | Aguardando retorno | laranja |
| **Projeto** | `concluido` | Concluído | verde |
| **Inscrição** (`STATUS_INSCRICAO`) | `em_contato` | Em contato | amarelo |
| **Inscrição** | `em_andamento` | Em andamento | azul |
| **Inscrição** | `aguardando_retorno` | Aguardando retorno | laranja |
| **Inscrição** | `admitido` | Admitido | verde |
| **Inscrição** | `negado` | Negado | vermelho |
| **Inscrição** | `dispensado` | Dispensado | cinza |
| **Inscrição** | `concluida` | Concluída | verde |

**O que está implementado no mock:** as transições do fluxo principal — manifestar interesse → `em_contato` (inscrição), CAEX/administrador liberar contato → `em_andamento` (inscrição e projeto), coordenação marcar retorno → `aguardando_retorno` (inscrição e projeto), CAEX/administrador negar solicitação → `negado` (inscrição), CAEX/administrador emitir certificado → `concluida` (inscrição) e `concluido` (projeto). Projeto recém-cadastrado entra como `disponivel`.

**Negação (`negado`):** `PATCH /caex/inscricoes/:id/negar` é permitido para `caex` e `administrador` a partir de `em_contato`, `em_andamento` ou `aguardando_retorno` (nunca após `concluida` ou `negado`). Encerra a inscrição, registra e-mail ao discente e notificação, remove as ações pendentes e bloqueia envio de relatório, retorno e certificado. O discente vê o badge *Negado* (vermelho), o alerta de encerramento e a linha do tempo interrompida.

**`admitido` e `dispensado`:** citados no relatório/recorte como estados possíveis de inscrição, são **suportados na normalização, nos badges/labels, na linha do tempo e nos filtros** (`Solicitacoes`). Ainda não há transições nem endpoints no mock para produzi-los; a API real poderá emiti-los sem exigir mudanças no cliente.

O mock ainda emite rótulos legados (com acento, maiúsculas ou espaços); `client/src/api.js` normaliza o campo `status` de **todas** as respostas de projeto e inscrição na borda HTTP, aceitando variações de acento, caixa e espaços/hífens, antes de entregar os dados aos componentes. Na integração com a API real UFJF, o backend deve adotar diretamente os códigos canônicos e a normalização pode ser reduzida a uma validação de contrato.

### Endpoints

| Método e caminho | Perfil | Finalidade |
| --- | --- | --- |
| `GET /health` | público | Saúde da API |
| `GET /auth/usuarios` | público | Lista de pessoas fictícias para demonstração |
| `POST /auth/login` | público | `{ cpf, senha }` → `{ token, usuario }` (sem senha) |
| `GET /auth/eu` | autenticado | Dados da pessoa autenticada |
| `GET /projetos` | autenticado | Projetos publicados no mural (dados mínimos) |
| `GET /projetos/meus` | docente, servidor | Projetos sob responsabilidade da coordenação |
| `GET /projetos/:id` | autenticado | Detalhes do projeto |
| `POST /projetos` | CAEX, administrador | Cadastra projeto e publica no mural |
| `POST /projetos/:id/interesse` | discente | Cria inscrição, remove projeto do mural e notifica CAEX/coordenação |
| `GET /inscricoes/minhas` | discente | Inscrições do discente |
| `GET /inscricoes` | autenticado | Inscrições filtradas por perfil (suporta `?status=`) |
| `GET /inscricoes/:id` | envolvidos | Detalhe da inscrição (contato liberado somente após liberação pelo CAEX) |
| `PATCH /inscricoes/:id/retorno` | coordenação do projeto, gestores | Marca `aguardando_retorno` |
| `POST /inscricoes/:id/relatorio` | discente da inscrição | Envia relatório final (`{ texto, arquivo? }`, texto mínimo de 20 caracteres após `trim`; `arquivo` opcional com metadados `{ nome, tamanho, tipo }`) |
| `GET /inscricoes/certificados/:codigo` | público | Verifica certificado emitido |
| `GET /caex/inscricoes` | CAEX, administrador | Todas as inscrições (suporta `?status=`) |
| `GET /caex/projetos` | CAEX, administrador | Todos os projetos |
| `GET /caex/notificacoes` | CAEX, administrador | Notificações |
| `PATCH /caex/notificacoes/:id/lida` | CAEX, administrador | Marca notificação como lida |
| `GET /caex/emails` | CAEX, administrador | Registro de e-mails simulados |
| `PATCH /caex/inscricoes/:id/liberar-contato` | CAEX, administrador | Libera contato da coordenação → `em_andamento` |
| `PATCH /caex/inscricoes/:id/negar` | CAEX, administrador | Nega solicitação em análise/andamento → `negado` (encerra a inscrição) |
| `PATCH /caex/inscricoes/:id/certificar` | CAEX, administrador | Emite certificado após relatório → `concluida` |

## Estrutura

```text
app.js                 main da API (Express)
src/constants.js       perfis e status do mock
src/store.js           dados em memória, regras de transição e e-mails simulados
src/middlewares.js     autenticação e autorização por perfil
src/routes/            auth, projetos, inscricoes, caex
client/src/constants.js   enum canônico de status e rótulos/cores
client/src/api.js         borda HTTP + normalização de status
client/src/components/    interface React
scripts/smoke-test.js     teste de ponta a ponta
docs/adr/                 decisões de arquitetura
docs/revisao/             revisão técnica e plano de melhorias
```

## Pendências explícitas

- **Chat / bate-papo entre usuários autorizados:** previsto para etapa futura, **pendente de decisão com o coordenador**. Não há tela, entidade nem endpoint de mensageria neste protótipo.
- **Upload persistente de arquivo:** o protótipo registra relatório textual e apenas os metadados do anexo (`nome`, `tamanho`, `tipo`); armazenamento real em storage fica para integração futura.
- **Integração SIGA/UFJF:** autenticação, leitura de dados acadêmicos, e-mails e certificados são simulados; a integração real (somente leitura acadêmica, sem escrita) é etapa futura.

## Dívidas técnicas e fora de escopo

- Sem integração real com SIGA/BD/SSO da UFJF: login, e-mails e certificados são simulados (`verificarCredenciais` e `registrarEmail` em `src/store.js` são os pontos de troca).
- Sem persistência: reiniciar a API apaga todos os dados.
- Sem paginação ou filtro server-side: listagens e buscas são locais no cliente.
- Sem testes automatizados de interface (apenas smoke test da API); sem TypeScript.
- A sessão em protótipo mantém token e perfil em `localStorage` (`esd:token`, `esd:usuario`); ver `docs/adr/0002-sessao-e-credenciais.md` para o alvo com cookie `HttpOnly`.
