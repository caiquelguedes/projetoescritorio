# ADR 0005 — Configuração de perfis e autorização de navegação

- Status: Proposta
- Data: 2026-05-18
- Eixos: Arquitetura de Software; Gerência de Configuração

## Contexto

O front mantém três fontes de verdade para perfil:

- `ABAS` em `client/src/App.jsx`;
- `PERFIL_LABEL` em `client/src/constants.js`;
- `INICIAIS` e classes `.avatar--*` em `client/src/components/Login.jsx` e `App.css`.

Isso permite divergência (ex.: docente ter aba de gestão em um lugar e não em outro).

## Decisão

Criar `client/src/domain/perfis.js` como fonte única:

```js
export const PERFIS = Object.freeze({ DISCENTE: 'discente', /* ... */ });
export const PERFIL_CONFIG = {
  [PERFIS.DISCENTE]: { label: 'Discente', avatar: 'D', abas: /* ... */ },
  // ...
};
export const podeVerAba = (perfil, abaId) => /* ... */;
```

Regras:

- Administrador tem **os mesmos acessos** dos perfis comuns + acessos de gestão (conforme documento).
- Docente e servidor têm "Meus projetos".
- CAEX/administrador têm 4 abas de gestão.
- A autorização definitiva permanece no backend; a configuração do front controla apenas navegação/afluxo.

## Consequências

- Positivas: uma fonte de verdade; testes de navegação mais simples; menos duplicação CSS.
- Negativas: migração pontual de imports.
