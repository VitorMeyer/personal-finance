# Checklist de segurança para novas rotas

Use este checklist antes de criar ou alterar qualquer rota `app/api/**/route.ts` ou ação server-side que leia ou modifique dados financeiros.

Referências: `docs/prd-cybersecurity.md` e `docs/prd-security-input-and-file-validation.md`.

## 1. Classificação da rota

- [ ] Método HTTP definido e coerente com efeito da operação.
- [ ] Rota marcada como pública somente quando não exige sessão.
- [ ] Rota autenticada usa `requireAuth(request)` ou proteção equivalente.
- [ ] Mutação autenticada (`POST`, `PUT`, `PATCH`, `DELETE`) depende da validação CSRF global em `proxy.ts`.
- [ ] Endpoint sensível tem rate limit ou justificativa documentada.

## 2. Autorização e ownership

- [ ] Toda query de dado financeiro filtra por `userId` do usuário autenticado.
- [ ] Nenhuma operação busca, altera ou exclui recurso somente por `id` público.
- [ ] Relações entre recursos validam ownership de todos os lados envolvidos.
- [ ] Contexto financeiro (`personal`/`business`) é validado quando aplicável.
- [ ] Falha de ownership retorna `403` ou `404` seguro, sem revelar se recurso de outro usuário existe.

## 3. Validação server-side

- [ ] Todo payload passa por schema server-side antes de uso.
- [ ] Strings têm `.trim()` e `.max()` explícito conforme `lib/validations/limits.ts`.
- [ ] Campos obrigatórios falham quando viram vazios após trim.
- [ ] Valores monetários usam centavos inteiros e rejeitam `NaN`, infinito, overflow e formato ambíguo.
- [ ] Datas aceitam somente formato esperado e intervalo válido.
- [ ] JSON livre tem limite de tamanho e schema quando possível.
- [ ] Erro de validação retorna `400` com detalhes por campo, sem stack trace.

## 4. Arquivos e importações

- [ ] Backend não confia em MIME type enviado pelo navegador.
- [ ] Extensão, tipo declarado, tamanho decodificado e conteúdo são validados.
- [ ] PDF aplica limites de tamanho, páginas e texto extraído.
- [ ] PDF original, base64, senha de PDF e texto bruto extraído não são persistidos.
- [ ] Senha de PDF existe apenas em memória durante parsing.
- [ ] Importação confirma ownership da conta antes de criar transações ou atualizar saldo.
- [ ] Arquivo inválido/corrompido retorna erro 4xx controlado.

## 5. Auditoria e logs

- [ ] Evento sensível registra audit log: login, logout, criação, alteração, exclusão, CSRF rejeitado ou rate limit.
- [ ] Audit log inclui `userId`, ação, recurso, timestamp, IP e user-agent quando disponíveis.
- [ ] Logs nunca incluem senha, token, cookie, segredo, base64, PDF bruto ou texto extraído completo.
- [ ] Erros de banco ou parsing não expõem SQL, stack trace ou detalhes internos ao usuário final.

## 6. UX segura

- [ ] Mensagem explica próxima ação: fazer login, reenviar formulário, aguardar rate limit ou corrigir campos.
- [ ] Mensagem não revela existência de conta, recurso ou dado de outro usuário.
- [ ] Formulários têm labels visíveis e mensagens por campo.
- [ ] Ações destrutivas exigem confirmação explícita.
- [ ] Estados críticos não dependem só de cor; usam texto, ícone, badge ou sinal semântico.
- [ ] UI usa tokens semânticos do `DESIGN.md` (`text-destructive`, `bg-card`, `border-border`) em vez de cores hardcoded.

## 7. Testes mínimos

- [ ] Teste de usuário autenticado cobre sucesso esperado.
- [ ] Teste de usuário não autenticado cobre `401`.
- [ ] Teste cross-user cobre tentativa de acesso a recurso de outro usuário.
- [ ] Mutação sem CSRF válido falha com `403` quando passa pela camada global.
- [ ] Payload inválido retorna `400`.
- [ ] Rate limit retorna `429` em endpoints sensíveis.
- [ ] Logs/audit não registram campos sensíveis.

## 8. Revisão antes de merge

- [ ] Checklist anexado ou citado na revisão da rota.
- [ ] `npm run lint` executado sem erro.
- [ ] Testes relevantes executados sem erro.
- [ ] Se algum item não se aplica, justificativa está documentada no PR ou no arquivo de auditoria da rota.
