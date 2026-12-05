# Security Policy

## Reporting a vulnerability

HabitFlow is a **local-first** application: your habits, history, goals and
settings never leave your browser — everything is stored in `localStorage`
on your own device. There is no server, account, or network sync.

If you believe you have found a security issue (for example an XSS vector in
how user data is rendered, or a way for one site to tamper with another
origin's data), please open a **private security advisory** on GitHub
(Repo → Security → Advisories → Report a vulnerability) rather than a public
issue.

## Scope

In scope:

- Cross-site scripting (XSS) via habit/goal/profile names or imported backups.
- Path traversal or unsafe handling in the JSON import/export flow.
- Any future sync/backup feature that would transmit data off-device.

Out of scope:

- Physical access to an unlocked device (local storage is readable by design).
- Denial of service via filling `localStorage` (browsers enforce their own
  quotas; HabitFlow surfaces save failures as toast messages).

## Supported versions

| Version | Supported               |
| ------- | ----------------------- |
| 2.x     | ✅ actively patched     |
| < 2.0   | ❌ no longer maintained |
