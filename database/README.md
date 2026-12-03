# Secure local MySQL setup

Complete this setup with a MySQL administrator account only after reviewing the commands. Never place an administrator password in this repository or in a command-line argument; use MySQL's password prompt.

## 1. Open an administrator session

From PowerShell or Command Prompt:

```powershell
mysql --user=root --password
```

MySQL prompts for the administrator password without echoing it. A different administrator username can be substituted locally if required.

## 2. Create isolated databases

Run inside the MySQL session:

```sql
CREATE DATABASE IF NOT EXISTS notespace
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

CREATE DATABASE IF NOT EXISTS notespace_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

## 3. Create local-only runtime accounts

The following statements make MySQL generate passwords and return each one once in the result grid. Copy each generated password directly into the matching local `.env` field; do not paste it into chat or documentation.

```sql
CREATE USER 'notespace_app'@'127.0.0.1'
  IDENTIFIED BY RANDOM PASSWORD;

CREATE USER 'notespace_test'@'127.0.0.1'
  IDENTIFIED BY RANDOM PASSWORD;
```

If either account already exists, stop rather than dropping or replacing it. Inspect the existing account and privileges first.

Grant only data privileges on the matching database:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
  ON notespace.*
  TO 'notespace_app'@'127.0.0.1';

GRANT SELECT, INSERT, UPDATE, DELETE
  ON notespace_test.*
  TO 'notespace_test'@'127.0.0.1';

SHOW GRANTS FOR 'notespace_app'@'127.0.0.1';
SHOW GRANTS FOR 'notespace_test'@'127.0.0.1';
```

The grants must not include global privileges, `GRANT OPTION`, `CREATE`, `ALTER`, or `DROP`.

## 4. Apply the schema as administrator

Still inside the administrator session, use forward slashes in the Windows path:

```sql
USE notespace;
SOURCE C:/Users/HP/Desktop/SuDu Project/notespace/database/schema.sql;

USE notespace_test;
SOURCE C:/Users/HP/Desktop/SuDu Project/notespace/database/schema.sql;
```

Confirm both tables exist:

```sql
SELECT TABLE_SCHEMA, TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA IN ('notespace', 'notespace_test')
  AND TABLE_NAME = 'notes';
```

## 5. Configure the ignored local environment

Outside MySQL, create the ignored file from the safe template:

```powershell
Copy-Item .env.example .env
```

Open `.env` locally and enter the two generated passwords in `DB_PASSWORD` and `TEST_DB_PASSWORD`. Keep each password quoted so characters such as `#` are not treated as comments. Use double quotes unless the password contains `"`; in that case, use single quotes. Keep all other values aligned with `.env.example`.

For this local loopback connection, set both guarded public-key retrieval flags to `true`:

```dotenv
DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true
TEST_DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true
```

mysql2 3.26 and newer blocks untrusted RSA-key retrieval by default. Notespace permits this explicit exception only for a loopback host and rejects it in production. Remote/production databases must use verified TLS instead.

## 6. Verify each restricted account

These commands prompt locally for the matching generated password:

```powershell
mysql --host=127.0.0.1 --user=notespace_app --password notespace
mysql --host=127.0.0.1 --user=notespace_test --password notespace_test
```

Within each session, `SELECT 1;` and `SELECT COUNT(*) FROM notes;` should work. Schema-changing statements should not be attempted with runtime accounts.

