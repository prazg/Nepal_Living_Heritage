# Security & Cultural Heritage Safety Policy

**Dharohar Nepal · Nepal Living Heritage Observatory** (`https://github.com/prazg/Nepal_Living_Heritage`) is a zero-backend static web observatory hosted on GitHub Pages with Python 3.12 stdlib CI workflows. We treat **software security** and **physical/cultural heritage safety** with equal urgency.

---

## 1. Reporting Software Security Vulnerabilities

Potential web or CI security issues include:

- Cross-Site Scripting (XSS) via unescaped dynamic rendering (all dynamic fields must pass through `escapeHtml()` in `js/core/heritageCore.js`).
- Untrusted external URL injection or unsafe Service Worker caching.
- GitHub Actions workflow permission or command-injection flaws.

Please report software vulnerabilities privately via **GitHub Private Vulnerability Reporting**:
- `https://github.com/prazg/Nepal_Living_Heritage/security/advisories/new`

Please do **not** open public Issues for unpatched security vulnerabilities. Maintainers aim to acknowledge reports within 72 hours.

---

## 2. Reporting Physical Heritage Looting Risk or Sensitive Community Data

Because open spatial records can inadvertently expose unprotected antiquities or private community heritage, please also use a private advisory or urgent redaction request if you identify:

1. **Pinpoint coordinates of unguarded sculptures, shrines, or monasteries** at acute risk of antiquity theft or vandalism.
2. **Restricted sacred/esoteric ritual material** or private monastic manuscript details published without *Guthi* / community authorization.
3. **Personally identifiable information (PII)** of endangered-language elders or citizen-science reporters.

Upon confirmation, maintainers will promptly generalize coordinates to ward/district level, redact sensitive records, and update history as appropriate.

---

## 3. Supported Versions

| Version / Branch | Security & QA Support |
|---|---|
| `main` (live GitHub Pages) | Actively maintained |
| Historical tags | Superseded by latest release on `main` |
