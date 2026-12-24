#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Đã tạo .env. Hãy điền DATABASE_URL và NEXTAUTH_SECRET rồi chạy lại script này."
  exit 0
fi

npm run setup
echo "Hoàn tất. Chạy 'npm run dev' và mở http://localhost:3000"
