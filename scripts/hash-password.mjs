#!/usr/bin/env node
/**
 * Gera o hash da senha do painel (ADMIN_PASSWORD_HASH) e, opcionalmente, um SESSION_SECRET.
 *
 *   npm run hash-password            pergunta a senha (não aparece na tela)
 *   npm run hash-password -- --secret também gera um SESSION_SECRET aleatório
 *
 * A senha nunca é gravada: só o hash. Cole o resultado em .env.local (desenvolvimento)
 * ou nas variáveis de ambiente da Vercel (produção).
 */
import { randomBytes, scrypt } from "node:crypto";
import readline from "node:readline";

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
      else rl.output.write("*");
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const N = 32768, r = 8, p = 1;
const fromEnv = process.env.UORT_PASSWORD;
const password = fromEnv ?? (await ask("Senha do painel (mínimo 10 caracteres): "));
if (!password || password.length < 10) {
  console.error("A senha precisa ter pelo menos 10 caracteres.");
  process.exit(1);
}
const salt = randomBytes(16);
const key = await new Promise((res, rej) => scrypt(password, salt, 64, { N, r, p, maxmem: 256 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));
console.log(`\nADMIN_PASSWORD_HASH=scrypt:${N}:${r}:${p}:${salt.toString("base64")}:${key.toString("base64")}`);
if (process.argv.includes("--secret")) console.log(`SESSION_SECRET=${randomBytes(48).toString("base64url")}`);
