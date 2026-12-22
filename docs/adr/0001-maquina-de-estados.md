# ADR 0001 — Máquina de estados de projeto e inscrição

- Status: Proposta (decisão pendente de validação com as atas/stakeholders)
- Data: 2026-05-18
- Eixos: Arquitetura de Software; Testes; Gerência de Configuração

## Contexto

As atas citam conjuntos diferentes de estados:

- Ata 1: `Disponível`, `em andamento`, `aguardando retorno`, `concluído`.
- Ata 2: `admitido`, `negado`, `dispensado`.

O código atual separa `STATUS_PROJETO` e `STATUS_INSCRICAO` (`src/constants.js`), mas a UI mistura rótulos/estilos (`client/src/components/StatusBadge.jsx`) e as rotas fazem validações pontuais (`src/routes/caex.js`, `src/routes/inscricoes.js`). Isso cria ambiguidade: "concluído" é o projeto ou a inscrição? "negado" é decisão editorial do projeto ou da candidatura?

Regras de domínio relacionadas:

- Mural exibe resumo com requisitos informativos; sistema não barra o aluno.
- Aluno manifesta interesse; CAEX notifica e demandas coordenação.
- CAEX libera contato; coordenação acompanha; aluno entrega relatório; CAEX emite certificado.

## Decisão proposta

1. **Separar duas entidades e dois conjuntos de estado:**
   - **Projeto**: ciclo de vida da oportunidade (`disponivel`, `em_andamento`, `aguardando_retorno`, `concluido`, opcional `encerrado`).
   - **Inscrição (candidatura do aluno)**: ciclo de vida da participação (`em_contato`, `em_andamento`, `aguardando_retorno`, `relatorio_enviado`, `concluida`, `recusada`, `dispensada`).
2. **Centralizar transições em módulo de domínio puro**, usado por backend e testado isoladamente.
3. **Manter regra negativa explícita:** requisitos nunca eliminam automaticamente a inscrição; recusa/dispensa são decisões humanas do CAEX/coordenação, com registro.
4. **Não introduzir** campos/ações de horas, bolsa ou dados acadêmicos.

## Transições canônicas (inscrição)

```text
em_contato -> em_andamento | recusada | dispensada
em_andamento -> aguardando_retorno | relatorio_enviado | dispensada
aguardando_retorno -> em_andamento | relatorio_enviado | dispensada
relatorio_enviado -> concluida | aguardando_retorno
concluida -> (terminal)
recusada -> (terminal)
dispensada -> (terminal)
```

> `liberarContato` é o evento que produz `em_contato -> em_andamento` e preenche `contatoLiberado = true`.

## Alternativas consideradas

- **Manter um único conjunto de estados**: rejeitado por misturar oportunidade e candidatura.
- **Aceitar "admitido/negado/dispensado" como estados de projeto**: rejeitado porque esses termos descrevem decisões sobre pessoas/candidaturas.

## Consequências

- Positivas: vocabulário único; transições testáveis; menos branches espalhados; UI e backend alinhados.
- Negativas: exige migração dos rótulos legados com acento/espaço para códigos canônicos em `snake_case`, além da atualização de filtros/StatusBadge.
- Risco mitigado: fazer migração por fatias com testes de caracterização.
