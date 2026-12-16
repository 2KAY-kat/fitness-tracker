DROP TABLE IF EXISTS refresh_tokens;
DROP INDEX IF EXISTS users_phone_unique;
ALTER TABLE users
    DROP COLUMN IF EXISTS password_hash,
    DROP COLUMN IF EXISTS phone,
    DROP COLUMN IF EXISTS email_verified_at,
    DROP COLUMN IF EXISTS phone_verified_at;
