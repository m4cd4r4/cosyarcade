#!/bin/sh
# Cosy Arcade on a Mac or Linux: serves this folder on http://127.0.0.1:4180/ with python3's built-in web server
# and opens the home page in the default browser. Close this window (or press Ctrl+C) to stop the server.
#   Mac: double-click start.command (the first time: right-click it, then Open)
#   Linux: run ./launch/start.command from a terminal
cd "$(dirname "$0")/.." || exit 1
PORT=4180
URL="http://127.0.0.1:$PORT/index.html"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Cosy Arcade needs python3 to run offline, and it is not installed."
  echo "You can play it online instead: https://m4cd4r4.github.io/cosyarcade/"
  exit 1
fi

python3 -m http.server "$PORT" --bind 127.0.0.1 &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null' EXIT INT TERM

# Wait until the server answers (up to about 10 seconds), then open the browser.
TRIES=0
until python3 -c "import urllib.request; urllib.request.urlopen('$URL', timeout=1)" 2>/dev/null; do
  TRIES=$((TRIES + 1))
  if [ "$TRIES" -ge 20 ]; then echo "The game server did not start."; exit 1; fi
  sleep 0.5
done

if command -v open >/dev/null 2>&1; then open "$URL"
elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"
else echo "Open $URL in your browser."
fi

echo "Cosy Arcade is running at $URL"
echo "Close this window, or press Ctrl+C, when you have finished playing."
wait "$SERVER"
