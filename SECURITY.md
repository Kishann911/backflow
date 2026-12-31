# Security

Please report security problems privately: open the repository's **Security** tab and choose **Report a vulnerability**.
Don't open a public issue. Fixes go into the latest version only.

## What to know before you use it

- `backflow test` and `backflow run` run the project's code, just as `blood test` and `blood run` do. Only use them on code
  you trust.
- Recordings hold your source and the values your program used, as plain text in `~/.cache/backflow`.
- Variables whose names look like a password or a key are hidden, and files such as `.env` and `*.pem` aren't copied. That's
  a precaution, not a guarantee. Read a recording before you share it.
