import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const ENV_FILE = process.env.GENZPAY_ENV_FILE ?? resolve(process.cwd(), "../.env");

function fileValues(): Record<string, string> {
  if (!existsSync(ENV_FILE)) {
    return {};
  }
  return Object.fromEntries(
    readFileSync(ENV_FILE, "utf8")
      .split("\n")
      .filter((line) => line.includes("=") && !line.trimStart().startsWith("#"))
      .map((line) => [line.slice(0, line.indexOf("=")).trim(), line.slice(line.indexOf("=") + 1).trim()]),
  );
}

export function setting(name: string): string {
  const value = process.env[name] ?? fileValues()[name];
  if (!value) {
    throw new Error(`${name} is not set: export it or add it to ${ENV_FILE}`);
  }
  return value;
}

export const API_URL = process.env.GENZPAY_API_URL ?? "http://localhost:8080";
