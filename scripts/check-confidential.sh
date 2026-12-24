#!/usr/bin/env bash
# Fails if the portfolio contains patterns that must never be published:
# real-looking phone numbers, non-example email domains, IP addresses, private keys,
# server paths and environment-variable assignments. Project-specific names are checked
# by an extra, private term list passed in CONFIDENTIAL_TERMS_FILE (never committed).
set -euo pipefail
cd "$(dirname "$0")/.."
files=$(git ls-files 2>/dev/null || find . -type f -not -path './.git/*' -not -path '*/node_modules/*')
files=$(echo "$files" | grep -vE '(^|/)(package-lock\.json|LICENSE)$|scripts/check-confidential\.sh$' || true)
fail=0
check() { # name, regex
  local hits
  hits=$(echo "$files" | xargs -r grep -nEI "$2" 2>/dev/null || true)
  if [ -n "$hits" ]; then echo "FAIL $1"; echo "$hits" | sed 's/:.*//' | sort | uniq -c | sed 's/^/   /'; fail=1; else echo "ok   $1"; fi
}
check "Indian mobile numbers (non-zero)"   '(\+91[ -]?)?[6-9][0-9]{4}[ -]?[0-9]{5}'
check "IPv4 addresses"                      '\b([0-9]{1,3}\.){3}[0-9]{1,3}\b'
check "private key blocks"                  'BEGIN [A-Z ]*PRIVATE KEY'
check "server paths"                        '/(etc|opt|var/lib|var/log|root|home)/[a-z]'
check "env assignments"                     '^[A-Z][A-Z0-9_]*_(KEY|SECRET|TOKEN|PASS|PASSWORD)='
emails=$(echo "$files" | xargs -r grep -ohEI '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}' 2>/dev/null | grep -vE '@example\.(com|org|net|invalid)$' || true)
if [ -n "$emails" ]; then echo "FAIL non-example email addresses: $(echo "$emails" | wc -l)"; fail=1; else echo "ok   email domains"; fi
if [ -n "${CONFIDENTIAL_TERMS_FILE:-}" ] && [ -f "$CONFIDENTIAL_TERMS_FILE" ]; then
  n=$(echo "$files" | xargs -r grep -ciwIFf "$CONFIDENTIAL_TERMS_FILE" 2>/dev/null | awk -F: '$2>0' | wc -l || true)
  if [ "$n" -gt 0 ]; then echo "FAIL private term list matched in $n file(s)"; fail=1; else echo "ok   private term list"; fi
fi
exit $fail
