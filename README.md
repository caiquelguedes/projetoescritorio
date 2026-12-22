# Escritório de Soluções Digitais

Protótipo funcional do fluxo de projetos de extensão/pesquisa: mural público (dados básicos), manifestação de interesse, notificação do CAEX, liberação do contato da coordenação, relatório final e certificado.

## Como executar

Terminal 1 — API (porta 3001):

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

Abra <http://localhost:5173>. O Vite proxy encaminha `/api` para a API.

Para testar o fluxo completo da API:

```bash
npm test
```

## Pessoas fictícias de demonstração

O acesso é por **CPF e senha**. O CPF pode ser digitado com ou sem pontuação; a senha de demonstração é a mesma para todos: `senha123`. Os botões na tela de login preenchem automaticamente CPF e senha.

| Perfil | Nome | CPF |
| --- | --- | --- |
| Discente | Ana Beatriz Lima | `111.444.777-35` |
| Discente | João Pedro Alves | `123.456.789-09` |
| Docente | Prof. Carlos Eduardo Rocha | `987.654.321-00` |
| Servidor | Marta Helena Souza | `456.789.123-64` |
| CAEX | Equipe CAEX | `321.654.987-91` |
| Administrador | Administração Escritório de Soluções Digitais | `654.321.987-46` |

Esses CPFs são fictícios e servem apenas ao protótipo. Em produção, a autenticação deve vir do SIGA/SSO.

## Fluxo implementado

1. O CAEX cadastra projetos e os publica no mural com dados mínimos (título, área, modalidade, carga horária, vagas, período, resumo e requisitos).
2. O discente manifesta interesse. O sistema **não barra** por requisito: eles são informativos.
3. A inscrição entra em **em contato**, o projeto sai do mural, o CAEX é notificado e a coordenação recebe a demanda. E-mails de confirmação são registrados.
4. O CAEX libera o contato do(a) coordenador(a): status passa a **em andamento** e o contato aparece para o discente.
5. A coordenação pode marcar **aguardando retorno**.
6. O discente envia o **relatório final**; o CAEX emite o **certificado** e o projeto vira **concluído**.

## Estrutura

```
app.js                 main da API (Express)
src/constants.js       perfis e status
src/store.js           dados em memória, regras e e-mails simulados
src/middlewares.js     autenticação e autorização por perfil
src/routes/            auth, projetos, inscricoes, caex
client/src/            interface React + Vite
scripts/smoke-test.js  teste de ponta a ponta
```

## Observações

- Os dados ficam em memória e são reiniciados com o servidor. O ponto de troca é `src/store.js`.
- Login, e-mails e certificados são simulados. A integração com o SIGA/BD da UFJF deve substituir `verificarCredenciais` e `registrarEmail`.
- Em produção, rode `npm run build` em `client/`; a API passa a servir `client/dist` automaticamente.
