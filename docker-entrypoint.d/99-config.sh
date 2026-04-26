#!/bin/sh
set -eu

escape_js_string() {
  printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

GEMINI_VALUE="$(escape_js_string "${GEMINI_API_KEY:-}")"

cat >/usr/share/nginx/html/config.js <<EOF
window.__BRIGHTLEARN_CONFIG__ = {
  GEMINI_API_KEY: "${GEMINI_VALUE}"
};
EOF
