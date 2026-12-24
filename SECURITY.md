# Security

This repository is a **public portfolio**. It contains documentation, diagrams and a small
demo written from scratch with synthetic data. It does not contain the CRM's source code,
its configuration, its data or its infrastructure details.

## What is deliberately excluded

- Credentials, API keys, tokens, passwords, PINs, password hashes and sessions
- Customer, prospect or employee personal information
- Database backups, exports and logs
- Hostnames, IP addresses, server paths, account identifiers and provider configuration
- Commercial information (pricing, inventory, commissions, internal targets)
- Screenshots of the live system

All names, phone numbers and emails in `demo/data/` are synthetic. Phone numbers use an
all-zero prefix and emails use the reserved `example.com` domain.

## Checks on every push

`.github/workflows/portfolio-quality-check.yml` runs a secret scan (gitleaks), a scan for
confidential terms, a type check and the demo tests.

## Reporting

If you believe something sensitive has been published here, please open a GitHub issue
**without** including the sensitive content, or contact the repository owner directly.
It will be removed promptly.
