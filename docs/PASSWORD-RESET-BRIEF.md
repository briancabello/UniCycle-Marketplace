# Password Reset via Email Tokens — Implementation Brief

Status: **awaiting schema approval.** Replaces the current DOB-based reset
(`authUseCases.resetPassword`, which verifies email+username+date_of_birth — weak,
guessable). Next-work item #2 from HANDOFF.

## The one thing that needs your approval: the new table

```sql
CREATE TABLE password_reset_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL,          -- SHA-256 hex of the raw token (raw is never stored)
    expires_at DATETIME NOT NULL,          -- 1 hour from issue
    used_at DATETIME NULL,                  -- set when consumed (single-use)
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_prt_token_hash (token_hash)
);
CREATE INDEX idx_prt_user ON password_reset_tokens(user_id);
CREATE INDEX idx_prt_expires ON password_reset_tokens(expires_at);
```

- **Additive and reversible** — new table only, no changes to `users` or existing data. Rollback = `DROP TABLE`.
- Applied idempotently in `database/migrate.js` (same `if (!tableExists)` pattern as sessions/inquiries/messages), plus a `002_add_password_reset_tokens.sql` doc file and a schema.sql entry. You apply it by running `npm run db:migrate`.

## Why hash the token

The raw token appears only in the emailed link. We store its SHA-256 hash. If the
DB ever leaks, the tokens in it are useless. Short expiry (1h) + single-use +
old-tokens-invalidated-on-new-request limit the blast radius.

## Flow

1. `GET /forgot-password` → form asks for **email only** (no more username+DOB).
2. `POST /forgot-password` → `requestPasswordReset(email)`:
   - Always returns the **same neutral message** ("If that email exists, we've sent a link") — no account enumeration.
   - If the user exists and can authenticate: invalidate their prior unused tokens, generate `crypto.randomBytes(32)` → raw token, store SHA-256 hash + 1h expiry, and "send" the link.
3. `GET /reset-password?token=RAW` → verify hash exists, unused, unexpired → render new-password form (token in hidden field). Invalid/expired → flash + back to forgot-password.
4. `POST /reset-password` → `resetPasswordWithToken(token, newPassword, confirm)`:
   - Re-verify token; validate password (≥8, match); hash via existing bcrypt hasher; update password; mark token `used_at`. Redirect to `/login` with success.

## Mail abstraction (no provider dependency)

`src/infrastructure/mail/consoleMailer.js` — `sendPasswordResetEmail(email, resetUrl)`
that **logs the link to the server console** in dev. Swappable for a real provider
(Resend/SES) later without touching use cases. Wired via the DI container.

## Files touched

- `database/migrate.js` (+ `migrations/002_...sql`, `schema.sql`) — the table.
- `src/infrastructure/mail/consoleMailer.js` — new.
- `src/infrastructure/database/mysql/repositories/passwordResetTokenRepository.js` — new: `create`, `findValidByHash`, `markUsed`, `invalidateForUser`.
- `src/application/auth/authUseCases.js` — replace `resetPassword` with `requestPasswordReset` + `resetPasswordWithToken`.
- `src/interfaces/web/controllers/authController.js` — request + reset handlers.
- `src/interfaces/web/routes/authRoutes.js` — GET/POST `/forgot-password`, GET/POST `/reset-password`.
- `views/auth/forgot-password.ejs` (reworked to email-only) + `views/auth/reset-password.ejs` (new).
- `src/composition/container.js` — wire token repo + mailer into authUseCases.
- Tests — use-case coverage: neutral response, hashing, expiry, single-use, password validation.

## Verification plan

- Unit: `npm test` covers request/reset use cases (expired token rejected, used token rejected, mismatch/short password rejected, happy path updates password + marks used).
- Live (browser): request a reset for the student, grab the link from the server console, open it, set a new password, confirm login works with the new password and the link can't be reused.
- Four gates green (views compile, tests, architecture, git diff --check).
