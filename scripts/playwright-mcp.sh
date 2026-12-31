#!/bin/sh
# Khởi chạy Playwright MCP. Claude Code Cloud cài sẵn Chromium ở /opt/pw-browsers;
# nơi khác thì để Playwright MCP tự dò trình duyệt.
if [ -x /opt/pw-browsers/chromium ]; then
  set -- --browser chromium --executable-path /opt/pw-browsers/chromium --no-sandbox "$@"
fi
exec npx -y @playwright/mcp@0.0.88 --headless --isolated --output-dir .playwright-mcp "$@"
