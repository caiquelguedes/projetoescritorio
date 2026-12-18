# 4.3 Interação Homem-Computador (IHC) e Acessibilidade (WCAG 2.2)

## Diagnóstico

### Pontos positivos
- `index.html` já define `lang="pt-BR"`, `meta viewport` e `<title>` (`client/index.html` L2, L5-11).
- Uso de `<label>` em vários campos (`Login.jsx`, `MinhasInscricoes.jsx`, `PainelCAEX.jsx`).
- Estados vazios existem em várias listas (Mural, Minhas inscrições, Meus projetos, CAEX).
- `aria-label` já usado em busca/filtro do mural e no modal/botão de fechar.
- Mensagens de erro do login são visíveis.

### Débitos / riscos
- **Abas sem semântica de tabs** (`Layout.jsx` L25-36): usa `<nav>` + `<button>`, mas sem `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `id`, `tabIndex` gerenciado nem navegação por setas/Home/End. (WCAG 2.1.1, 4.1.2).
- **Painéis não associados às abas**: conteúdo em `App.jsx` é condicional sem `role="tabpanel"`/`aria-labelledby`. (WCAG 1.3.1, 4.1.2).
- **Modal artesanal incompleto** (`Modal.jsx`): tem `role="dialog"` e `aria-modal="true"`, mas não tem foco inicial, focus trap, fechamento por ESC, retorno de foco ao gatilho, nem `aria-labelledby` apontando para o título. Overlay fecha por mouse down apenas. (WCAG 2.1.1, 2.1.2, 2.4.3).
- **Toast com semântica frágil** (`Toast.jsx`): usa `role="status"` fixo para sucesso e erro; erro deveria ser `alert`/`assertive`. Não há `aria-live`/`aria-atomic` explícito; timer de 5s (`App.jsx` L68-72) pode remover mensagem antes da leitura; sem pausa em hover/foco. (WCAG 4.1.3, 2.2.1).
- **Foco visível não tratado explicitamente**: estilos usam `:focus` em inputs, mas botões/links dependem do padrão do navegador; não há `:focus-visible` consistente. (WCAG 2.4.7, 2.4.11/2.4.13).
- **Sem `prefers-reduced-motion`**: há `transition`/`transform` em botões (`App.css` L150-157). (WCAG 2.3.3).
- **Alvos de toque pequenos**: `.botao--pequeno` tem `padding: 6px 10px; font-size: 12px` (~26px de altura), `.botao-icone` `padding: 4px 8px` (`App.css` L192-205). (WCAG 2.5.8 mínimo AA; objetivo recomendado 44x44).
- **Validação de formulário limitada**: `NovoProjeto` usa `required` HTML e `avisar()` para coordenador; não há `aria-invalid`, `aria-describedby`, resumo de erro, associação de erro por campo. Login mostra erro visual, mas sem `role="alert"`/`aria-live`. (WCAG 3.3.1, 3.3.3).
- **Nome acessível dos perfis rápidos**: botão contém nome + label de perfil (ok), mas o título usa credencial (`title={`Credencial: ${usuario.credencial}`}`) — expõe dado desnecessário na UI e não ajuda usuário de teclado/leitor. O grupo não tem rótulo semântico.
- **Foco não move após login**: ao autenticar, o usuário cai na página sem gestão de foco; o ideal é mover foco para o `<h1>` da área principal. (WCAG 2.4.3).
- **Rodapé do modal pode ficar fora da área útil**: `.modal { max-height: 88vh; overflow: auto; }` (`App.css` L710-717) faz o modal inteiro rolar; em telas pequenas o rodapé de ações pode exigir rolagem longa. Melhor: corpo rolável e rodapé visível.
- **Mojibake em textos** (ex.: "Inscri����es", "coordena��ǜo") prejudica leitura e pronúncia por leitor de tela. Deve ser corrigido na fonte/encoding.
- **Contraste/semântica de status**: badges dependem de cor; texto ajuda, mas seria bom ícone/shape redundante em estados críticos.
- **Links de e-mail** sem contexto adicional quando repetidos (ok no contexto atual).

## Recomendações

### H1. Abas acessíveis (WAI-ARIA Tabs) — ALTA

**Antes (`Layout.jsx`):**
```jsx
<nav className="abas" aria-label="Seções do sistema">
  {abas.map((aba) => (
    <button
      key={aba.id}
      type="button"
      className={`aba ${abaAtiva === aba.id ? 'aba--ativa' : ''}`}
      onClick={() => onTrocarAba(aba.id)}
    >
      {aba.label}
    </button>
  ))}
</nav>
<main className="conteudo">{children}</main>
```

**Depois (padrão WAI-ARIA):**
```jsx
function Tabs({ abas, abaAtiva, onTrocarAba }) {
  const refs = useRef({});

  function onKeyDown(e, index) {
    const ordem = { ArrowRight: 1, ArrowLeft: -1 };
    if (ordem[e.key]) {
      e.preventDefault();
      const proxima = (index + ordem[e.key] + abas.length) % abas.length;
      onTrocarAba(abas[proxima].id);
      refs.current[abas[proxima].id]?.focus();
      return;
    }
    if (e.key === 'Home') { e.preventDefault(); onTrocarAba(abas[0].id); refs.current[abas[0].id]?.focus(); }
    if (e.key === 'End') { e.preventDefault(); const last = abas.at(-1); onTrocarAba(last.id); refs.current[last.id]?.focus(); }
  }

  return (
    <div role="tablist" aria-label="Seções do sistema" className="abas">
      {abas.map((aba, index) => {
        const selecionada = abaAtiva === aba.id;
        return (
          <button
            key={aba.id}
            ref={(el) => (refs.current[aba.id] = el)}
            role="tab"
            id={`tab-${aba.id}`}
            aria-selected={selecionada}
            aria-controls={`panel-${aba.id}`}
            tabIndex={selecionada ? 0 : -1}
            className={`aba ${selecionada ? 'aba--ativa' : ''}`}
            onClick={() => onTrocarAba(aba.id)}
            onKeyDown={(e) => onKeyDown(e, index)}
          >
            {aba.label}
          </button>
        );
      })}
    </div>
  );
}
```

**Painel (`App.jsx`):**
```jsx
<main className="conteudo">
  <div
    role="tabpanel"
    id={`panel-${aba}`}
    aria-labelledby={`tab-${aba}`}
    tabIndex={-1}
    ref={painelRef}
  >
    {aba === 'mural' && <Mural ... />}
    ...
  </div>
</main>
```

### H2. Modal com `<dialog>` nativo — ALTA

**Antes (`Modal.jsx`):** overlay `div`, sem ESC/focus trap/retorno de foco.

**Depois:**
```jsx
import { useEffect, useRef } from 'react';

export default function Modal({ titulo, onFechar, children, rodape }) {
  const ref = useRef(null);
  const gatilhoRef = useRef(null);

  useEffect(() => {
    gatilhoRef.current = document.activeElement;
    const dialog = ref.current;
    if (!dialog?.open) dialog?.showModal();
    return () => {
      dialog?.close?.();
      if (gatilhoRef.current instanceof HTMLElement) gatilhoRef.current.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-titulo"
      onCancel={(e) => { e.preventDefault(); onFechar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onFechar(); }}
    >
      <div className="modal__topo">
        <h2 id="modal-titulo">{titulo}</h2>
        <button type="button" className="botao-icone" onClick={onFechar} aria-label="Fechar diálogo">
          ×
        </button>
      </div>
      <div className="modal__corpo">{children}</div>
      {rodape && <div className="modal__rodape">{rodape}</div>}
    </dialog>
  );
}
```

```css
.modal { border: 0; padding: 0; width: min(620px, 100%); max-height: 88vh; }
.modal::backdrop { background: rgba(11, 37, 69, 0.5); }
.modal__corpo { overflow: auto; max-height: calc(88vh - 140px); }
.modal__rodape { position: sticky; bottom: 0; }
```
> O `dialog` nativo entrega focus trap, ESC e restauração parcial; o retorno explícito ao gatilho garante previsibilidade.

### H3. Toast acessível e controlável — ALTA

```jsx
// Toast.jsx
export default function Toast({ toast, onFechar }) {
  if (!toast) return null;
  const erro = toast.tipo === 'erro';
  return (
    <div
      className={`toast toast--${toast.tipo}`}
      role={erro ? 'alert' : 'status'}
      aria-live={erro ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      <span>{toast.mensagem}</span>
      <button type="button" className="botao-icone" onClick={onFechar} aria-label="Fechar aviso">
        ×
      </button>
    </div>
  );
}
```

```jsx
// App.jsx / hook useToast — pausa timer em hover/foco
useEffect(() => {
  if (!toast || toastPersistente(toast)) return;
  let id = setTimeout(() => setToast(null), 5000);
  const pausar = () => clearTimeout(id);
  const retomar = () => { id = setTimeout(() => setToast(null), 3000); };
  const el = toastRef.current;
  el?.addEventListener('mouseenter', pausar);
  el?.addEventListener('mouseleave', retomar);
  el?.addEventListener('focusin', pausar);
  el?.addEventListener('focusout', retomar);
  return () => { clearTimeout(id); el?.removeEventListener('mouseenter', pausar); /* ... */ };
}, [toast]);
```

### H4. Foco visível e movimento reduzido — ALTA

```css
/* index.css / App.css */
:focus-visible {
  outline: 3px solid var(--dourado);
  outline-offset: 2px;
}
:focus:not(:focus-visible) {
  outline: none;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### H5. Alvos de toque mínimos 44x44 — MÉDIA

```css
.botao { min-height: 44px; }
.botao--pequeno { min-height: 44px; padding: 10px 12px; font-size: 13px; }
.botao-icone { min-width: 44px; min-height: 44px; display: inline-grid; place-items: center; }
.aba { min-height: 44px; }
.perfil-rapido { min-height: 56px; }
```

### H6. Validação de formulário acessível — ALTA

```jsx
const [erros, setErros] = useState({});
const erroTituloId = 'erro-titulo';

<label className="campo">
  <span>Título do projeto</span>
  <input
    value={formulario.titulo}
    onChange={(e) => alterar('titulo', e.target.value)}
    aria-invalid={Boolean(erros.titulo)}
    aria-describedby={erros.titulo ? erroTituloId : undefined}
    required
  />
  {erros.titulo && <p id={erroTituloId} className="erro-campo" role="alert">{erros.titulo}</p>}
</label>
```

Login:
```jsx
{erro && <p className="alerta alerta--erro" role="alert">{erro}</p>}
```

### H7. Foco no `<h1>` após login — MÉDIA

```jsx
// App.jsx
const tituloRef = useRef(null);
useEffect(() => { if (usuario) tituloRef.current?.focus(); }, [usuario?.id]);

// em cada página
<h1 tabIndex={-1} ref={tituloRef}>Mural de projetos</h1>
```

### H8. Nomes acessíveis e semântica no login — MÉDIA

```jsx
<div className="perfis-rapidos" role="group" aria-label="Perfis de demonstração">
  {usuarios.map((usuario) => (
    <button
      key={usuario.id}
      type="button"
      className="perfil-rapido"
      onClick={() => onLogin(usuario.credencial)}
      disabled={conectando}
      aria-label={`Entrar como ${usuario.nome}, perfil ${PERFIL_LABEL[usuario.perfil] ?? usuario.perfil}`}
    >
      ...
    </button>
  ))}
</div>
```
Remover `title` com credencial (vaza dado desnecessário; credencial aparece na tabela/contrato demo apenas onde apropriado).

### H9. Estados vazios e feedback — BAIXA
- Manter padrão existente (já bom) e garantir `role="status"` quando a lista muda assincronamente.
- Para carregamento: `<p role="status" aria-live="polite">Carregando projetos...</p>`.

### H10. Modal em telas pequenas — MÉDIA
- Corpo rolável (`overflow:auto`) e rodapé sticky.
- Botões no rodapé com `flex-wrap: wrap` (já existe) e largura total em mobile.
- Evitar que ações primárias fiquem fora da viewport inicial.

## Checklist rápido WCAG 2.2 (alvo)

| Critério | Situação atual | Ação |
|---|---|---|
| 1.3.1 Info and Relationships | Parcial | tabs/tabpanel, erros associados |
| 2.1.1 Keyboard | Parcial | dialog nativo, setas em tabs |
| 2.4.3 Focus Order | Parcial | foco no h1, retorno do modal |
| 2.4.7/2.4.11 Focus Visible | Parcial | `:focus-visible` |
| 2.5.8 Target Size | Falha | min 44px |
| 3.3.1 Error Identification | Parcial | `aria-invalid`, erro por campo |
| 4.1.2 Name, Role, Value | Parcial | tabs/selected/controls |
| 4.1.3 Status Messages | Parcial | toast alert/status correto |
| 2.3.3 Animation from Interactions | Falha | reduced-motion |
