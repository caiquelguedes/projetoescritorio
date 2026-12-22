# ADR 0003 — Integração com SIGA: somente leitura

- Status: Aceita (regra do recorte)
- Data: 2026-05-18
- Eixos: Arquitetura de Software; Testes; Gerência de Configuração

## Contexto

O sistema é **à parte do SIGA**, mas usa dados do BD da UFJF. O acesso é feito por CPF (não matrícula). Há preocupação institucional com integridade de registros acadêmicos e com benefícios financeiros.

## Decisão

O Escritório de Soluções Digitais pode **ler** dados acadêmicos necessários para identificação/elegibilidade informativa (nome, vínculo ativo, perfil docente/servidor/discente, curso/departamento) por integração controlada.

O Escritório de Soluções Digitais **não pode**:

1. lançar horas no histórico acadêmico;
2. criar ou alterar transações bancárias de bolsa;
3. alterar dados acadêmicos do aluno;
4. expor credenciais institucionais desnecessárias na interface.

## Implementação sugerida

- Adaptador de integração no backend (`src/integracao/siga.js`, suposição: ainda não existe) com interface de **leitura**.
- DTOs de domínio sem campos de horas/bolsa.
- Testes negativos que falham se aparecerem ações/campos proibidos.

## Consequências

- Positivas: respeita resolução/recorte; reduz risco jurídico e operacional.
- Negativas: funcionalidades fora do escopo não serão implementadas mesmo que pareçam "úteis".
