#!/usr/bin/env bash
# Usado pela Vercel (vercel.json > ignoreCommand).
# Saída 0 = pular o build; saída 1 = fazer o build.
# Commits que alteram SOMENTE o rascunho (data/drafts.json) não geram nova implantação:
# o player continua com a última programação publicada.
if ! git rev-parse HEAD^ >/dev/null 2>&1; then
  exit 1
fi
if git diff --quiet HEAD^ HEAD -- . ':(exclude)data/drafts.json'; then
  echo "Somente o rascunho mudou. Build ignorado."
  exit 0
fi
exit 1
