# Rotação de secrets operacionais

Este runbook define rotação de `AUTH_SECRET`, `POSTGRES_PASSWORD` e chaves de backup em produção.

Referências: `docs/prd-cybersecurity.md`, `docs/deploy.md`, `.env.production.example`, `lib/env.ts`, `lib/auth/token.ts`, `lib/auth/session.ts`, `scripts/pg-backup.sh`.

## Princípios

- Nunca commitar secrets reais.
- Nunca imprimir secrets em logs, tickets, screenshots ou comandos colados em PR.
- Fazer backup criptografado antes de rotação destrutiva.
- Validar startup, login, logout, backup e restore após rotação.
- Registrar data, operador, motivo e evidências sem valores de secrets.

## Matriz de secrets

| Secret | Uso | Impacto da rotação | Rollback |
|---|---|---|---|
| `AUTH_SECRET` | Assinatura JWT HS256 e HMAC CSRF | Invalida todas as sessões e tokens CSRF imediatamente | Restaurar secret anterior e reiniciar app, se ainda seguro |
| `POSTGRES_PASSWORD` | Autenticação do PostgreSQL e `DATABASE_URL` | Exige alterar senha no banco e reiniciar serviços que conectam ao DB | Restaurar senha anterior no banco/env |
| `BACKUP_ENCRYPTION_KEY` | GPG simétrico AES256 para `.dump.gpg` | Backups antigos exigem chave antiga; backups novos usam chave nova | Manter chave antiga arquivada até expirar retenção |
| `BACKUP_AGE_RECIPIENT` / file | Criptografia age para `.dump.age` | Backups novos exigem identity compatível com recipient | Manter identity antiga até expirar retenção |
| `BACKUP_AGE_IDENTITY_FILE` | Restore age | Necessária para decrypt de backups age antigos | Manter identities por período de retenção |

## Pré-rotação comum

1. Abrir janela operacional e comunicar possível relogin/indisponibilidade.
2. Confirmar acesso ao host, `.env.production`, Docker Compose e secret manager.
3. Criar backup criptografado:

   ```bash
   NODE_ENV=production POSTGRES_SERVICE=postgres npm run db:backup
   ```

4. Confirmar arquivo gerado com extensão `.dump.gpg` ou `.dump.age`.
5. Guardar evidência: nome do arquivo, timestamp, tamanho, método de criptografia. Não registrar chave.

## Rotação de `AUTH_SECRET`

### Impacto

`AUTH_SECRET` assina cookies de sessão e gera tokens CSRF. Não existe mecanismo de múltiplas chaves ou período de graça. Ao trocar o valor, todos os cookies de sessão existentes deixam de validar e usuários precisam fazer login novamente.

### Execução

1. Gerar novo valor aleatório com pelo menos 32 caracteres.
2. Atualizar `AUTH_SECRET` em `.env.production` ou secret manager.
3. Reiniciar aplicação:

   ```bash
   docker compose --env-file .env.production -f docker-compose.prod.yml up -d app
   ```

4. Opcional: limpar sessões antigas no banco se quiser remover registros inválidos antes da expiração natural.

### Validação

- Acessar app em navegador sem sessão nova deve redirecionar para login.
- Login deve criar novos cookies `finance_session` e `finance_csrf`.
- Mutação autenticada deve aceitar CSRF novo.
- Logout deve limpar cookies.
- Logs não devem conter o novo secret.

### Rollback

Somente se o novo secret foi aplicado incorretamente e o secret antigo não foi comprometido:

1. Restaurar `AUTH_SECRET` anterior.
2. Reiniciar `app`.
3. Validar login e sessão.

## Rotação de `POSTGRES_PASSWORD`

### Impacto

O Compose monta `DATABASE_URL` com `POSTGRES_PASSWORD`. Alterar só `.env.production` não muda a senha já armazenada no PostgreSQL. É preciso alterar a senha no banco e depois reiniciar serviços.

### Execução

1. Gerar nova senha forte.
2. Alterar senha no PostgreSQL:

   ```bash
   docker compose --env-file .env.production -f docker-compose.prod.yml exec postgres \
     psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "ALTER USER \"$POSTGRES_USER\" WITH PASSWORD '<nova-senha>';"
   ```

   Não colar senha real em logs. Preferir execução interativa segura ou secret manager quando disponível.

3. Atualizar `POSTGRES_PASSWORD` em `.env.production` ou secret manager.
4. Reiniciar serviços dependentes:

   ```bash
   docker compose --env-file .env.production -f docker-compose.prod.yml up -d postgres app
   ```

### Validação

- `docker compose --env-file .env.production -f docker-compose.prod.yml ps`
- App responde healthcheck.
- Login funciona.
- Migrações futuras conseguem conectar.
- Backup criptografado funciona com nova senha.

### Rollback

1. Alterar senha no banco de volta para valor anterior, se ainda seguro.
2. Restaurar `POSTGRES_PASSWORD` anterior no env.
3. Reiniciar `app`.

## Rotação de chave de backup GPG (`BACKUP_ENCRYPTION_KEY`)

### Impacto

Backups `.dump.gpg` antigos continuam exigindo a chave antiga. A chave antiga deve ficar guardada até expirar a retenção dos backups antigos.

### Execução

1. Gerar nova passphrase forte.
2. Atualizar `BACKUP_ENCRYPTION_KEY` no secret manager ou `.env.production` local do operador.
3. Criar novo backup criptografado.
4. Testar restore em ambiente não produtivo com a nova chave.

### Validação

- Novo backup termina em `.dump.gpg`.
- Restore de teste conclui com `RESTORE_CONFIRM=true` em banco não produtivo.
- Chave antiga segue disponível apenas para backups antigos.

## Rotação age (`BACKUP_AGE_RECIPIENT*` / `BACKUP_AGE_IDENTITY_FILE`)

### Impacto

Backups `.dump.age` são descriptografados pela identity correspondente ao recipient usado no backup. Ao trocar recipient, manter identity antiga até expirar a retenção dos backups antigos.

### Execução

1. Gerar novo par age fora do repositório.
2. Atualizar `BACKUP_AGE_RECIPIENT` ou `BACKUP_AGE_RECIPIENT_FILE` para backups novos.
3. Atualizar `BACKUP_AGE_IDENTITY_FILE` no ambiente de restore.
4. Criar backup novo e testar restore não produtivo.

## Evidências pós-rotação

Registrar sem secrets:

- Data/hora da rotação.
- Secret rotacionado.
- Operador responsável.
- Motivo.
- Resultado de healthcheck.
- Resultado de login/logout quando aplicável.
- Nome e tamanho do backup criptografado quando aplicável.
- Resultado de restore de teste quando aplicável.

## Quando rotacionar imediatamente

- Suspeita de vazamento em log, chat, PR, máquina local ou backup.
- Colaborador perdeu acesso confiável ao segredo.
- Máquina de operador comprometida.
- Exposição acidental de `.env.production`.
- Falha em política interna de retenção ou acesso.
