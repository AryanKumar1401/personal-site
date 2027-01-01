#!/bin/sh
# Cloudflare Pages runs this each time the site goes live. It fills in the
# "Last changed" line on both pages with the date of the latest commit.
day=$(TZ=America/New_York git log -1 --date=format-local:'%d %B' --format=%cd | sed 's/^0//')
if [ -n "$day" ]; then
  sed -i "s|\(<p class=\"changed\">\)[^<]*|\1Last changed $day|" index.html links.html
fi
