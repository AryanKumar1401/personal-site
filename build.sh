#!/bin/sh
# Cloudflare Pages runs this each time the site goes live. It fills in the
# "Last changed" line on both pages from the latest commit.
day=$(TZ=America/New_York git log -1 --date=format-local:'%d %B' --format=%cd | sed 's/^0//')
# Start in lowercase, then escape for HTML and for the sed command below.
what=$(git log -1 --format=%s | sed -E 's/^([A-Z])([a-z]*)( |$)/\L\1\2\3/; s/&/\&amp;/g; s/</\&lt;/g; s/[\\&|]/\\&/g')
if [ -n "$day" ] && [ -n "$what" ]; then
  sed -i "s|\(<p class=\"changed\">\)[^<]*|\1Last changed $day: $what|" index.html links.html
fi
