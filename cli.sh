#!/usr/bin/env bash
# paste-al-dente CLI
# Usage:
#   ./cli.sh <file>               paste file
#   cat file | ./cli.sh           paste stdin
#   ./cli.sh -e 1hour <file>      set expiry
#   ./cli.sh -l python <file>     set language
#   ./cli.sh -f markdown <file>   set format
#   ./cli.sh -t "My title" <file> set title
#   ./cli.sh -n "app.py" <file>   set filename (download name)
#   ./cli.sh -p secret <file>     encrypt with password
#
# Set PASTE_AL_DENTE_URL env var to point at your instance.

set -euo pipefail

BASE_URL="${PASTE_AL_DENTE_URL:-https://aldente.tojest.dev}"
EXPIRE="1week"
LANG="plaintext"
FORMAT="text"
TITLE=""
FILENAME=""
PASSWORD=""
FILE=""

while [[ $# -gt 0 ]]; do
  case $1 in
    -e|--expire)   EXPIRE="$2";   shift 2 ;;
    -l|--lang)     LANG="$2";     shift 2 ;;
    -f|--format)   FORMAT="$2";   shift 2 ;;
    -t|--title)    TITLE="$2";    shift 2 ;;
    -n|--filename) FILENAME="$2"; shift 2 ;;
    -p|--password) PASSWORD="$2"; shift 2 ;;
    -h|--help)
      sed -n '2,13p' "$0" | sed 's/^# \?//'
      exit 0 ;;
    *) FILE="$1"; shift ;;
  esac
done

CONTENT=$([ -n "$FILE" ] && cat "$FILE" || cat)

if ! command -v jq &>/dev/null; then
  echo "Error: jq is required" >&2
  exit 1
fi

curl -sf -X POST "$BASE_URL/api/paste" \
  -H "Content-Type: application/json" \
  -d "$(jq -n \
    --arg content  "$CONTENT" \
    --arg lang     "$LANG" \
    --arg format   "$FORMAT" \
    --arg expire   "$EXPIRE" \
    --arg title    "$TITLE" \
    --arg filename "$FILENAME" \
    --arg password "$PASSWORD" \
    '{content: $content, lang: $lang, format: $format, expire: $expire} +
     if $title    != "" then {title: $title}       else {} end +
     if $filename != "" then {filename: $filename} else {} end +
     if $password != "" then {password: $password} else {} end')"
