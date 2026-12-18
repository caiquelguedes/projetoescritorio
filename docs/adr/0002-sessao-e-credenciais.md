# ADR 0002 — Estratégia de sessão e credenciais

- Status: Proposta
- Data: 2026-05-18
- Eixos: Arquitetura de Software; Segurança; Testes

## Contexto

Hoje o cliente mantém:

- token em `localStorage` (`client/src/api.js`: `localStorage.getItem('edauro:token')`);
- usuário em `localStorage` (`client/src/App.jsx`: `edauro:usuario`);
- login com credencial demo e lista pública de perfis (`GET /api/auth/usuarios`).

Riscos: XSS pode exfiltrar token e dados de sessão; não há expiração/renovação tratada; endpoints demo ficam disponíveis em produção.

## Decisão proposta

**Produção (alvo):** sessão com cookie `HttpOnly; Secure; SameSite=Lax` emitido pelo servidor + token CSRF para operações de mutação. O front não lê/manipula o token de sessão.

**Interim (protótipo):** manter bearer em memória (variável de módulo) e persistir no mínimo necessário; tratar 401 globalmente; desabilitar lista demo em produção.

## Consequências

- Positivas: reduz superfície de roubo de token; permite revogação server-side; melhora postura de segurança.
- Negativas: exige ajuste no backend de auth e no cliente; proteção CSRF deve ser testada.
- Neutral: dados de perfil (nome/perfil) podem continuar em cache local apenas para UX desde que sem credenciais e invalidados no logout/401.

## Regras de não-intenção

- Autenticação deve ser por CPF no produto final (conforme documento de referência), integrada ao SIGA/BD institucional — nunca matrícula como identificador primário de acesso.
- Nenhuma mudança de autenticação pode alterar dados acadêmicos do aluno.
