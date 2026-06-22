<!-- Context: project-intelligence/navigation | Priority: critical | Version: 1.7 | Updated: 2026-06-18 -->

# Project Intelligence

Este é o ponto de entrada do contexto do projeto. Comece por aqui para achar rapidamente o arquivo certo e depois aprofunde no que for negócio, técnica ou decisão.

## Structure

```
.opencode/context/project-intelligence/
├── navigation.md
├── business-domain.md
├── technical-domain.md
├── business-tech-bridge.md
├── decisions-log.md
├── living-notes.md
├── financial-domain-model.md
└── auth-patterns.md
```

## Quick Routes

| What You Need | File | Description |
|---------------|------|-------------|
| Entender o produto | `business-domain.md` | Problema, público, fluxo e regras de negócio |
| Entender a base técnica | `technical-domain.md` | Stack, padrões, segurança e autenticação |
| Ver o link entre ambos | `business-tech-bridge.md` | Como cada feature vira solução técnica |
| Revisar decisões | `decisions-log.md` | Histórico vivo de escolhas e trade-offs |
| Ver estado atual | `living-notes.md` | Dúvidas abertas e débito técnico |
| Modelo financeiro (consumo × obrigação × caixa) | `financial-domain-model.md` | Três dimensões do modelo financeiro e regras de derivação |
| Regras de cartão e fatura | `financial-domain-model.md` | CreditCardBill, orçamento mensal, consumo vs pagamento |
| Padrões de autenticação | `auth-patterns.md` | API auth, server auth, data-access, ownership guards |
| Padrões de segurança | `auth-patterns.md` | Rate limiting, audit logging, CSRF, open redirect |
| Padrões de teste | `technical-domain.md` | DB client dinâmico, WAL/SHM cleanup, ESM imports |
| Começar do zero | Ler todos na ordem | Contexto completo do projeto |

## Usage

- Comece por `navigation.md`.
- Leia `business-domain.md` para o "por quê".
- Leia `technical-domain.md` para o "como".
- Use `decisions-log.md` quando precisar entender trade-offs.
- Use `auth-patterns.md` quando implementar features protegidas ou de segurança.

## Maintenance

- Atualize quando o produto ou stack mudar.
- Registre decisões novas em `decisions-log.md`.
- Revise `living-notes.md` com frequência.
- Remova ou arquive itens resolvidos quando não forem mais úteis.
- Atualize `auth-patterns.md` quando novos padrões de auth ou segurança forem estabelecidos.

## 📂 Codebase References

- `.opencode/context/project-intelligence/technical-domain.md` - regras técnicas detalhadas.
- `.opencode/context/project-intelligence/business-domain.md` - contexto de negócio.
- `.opencode/context/project-intelligence/auth-patterns.md` - padrões de autenticação.
- `app/layout.tsx` - ponto de entrada do layout e metadata.
- `app/page.tsx` - página inicial atual.
- `app/globals.css` - aparência e responsividade do projeto.

## Related Files

- `.opencode/context/core/standards/project-intelligence.md` - padrão base do sistema.
- `.opencode/context/core/system/context-guide.md` - carregamento de contexto.
- `financial-domain-model.md` - modelo financeiro com três dimensões.
