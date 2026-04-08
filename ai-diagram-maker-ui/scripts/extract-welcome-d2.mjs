import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const mdPath = path.join(repoRoot, "Welcome card prompts.md");
const outDir = path.join(__dirname, "../src/lib/constants");
const s = fs.readFileSync(mdPath, "utf8");
const re = /```d2\n([\s\S]*?)\n```/g;
const names = [
  "WELCOME_D2_SYSTEM_ARCH",
  "WELCOME_D2_OAUTH_SEQUENCE",
  "WELCOME_D2_LOGIN_FLOW",
  "WELCOME_D2_ER_BLOG",
  "WELCOME_D2_UML_CLASS",
];
let m;
let i = 0;
const parts = [];
while ((m = re.exec(s)) !== null) {
  const body = m[1].trimEnd();
  parts.push(
    `export const ${names[i]} = ${JSON.stringify(body + "\n")};\n`
  );
  i += 1;
}
if (i !== names.length) {
  console.error("Expected", names.length, "d2 blocks, got", i);
  process.exit(1);
}
const header =
  "/**\n" +
  " * Auto-generated from repo-root Welcome card prompts.md (d2 fenced blocks).\n" +
  " * Run: node scripts/extract-welcome-d2.mjs\n" +
  " */\n\n";
fs.writeFileSync(
  path.join(outDir, "welcome-prompt-d2-generated.ts"),
  header + parts.join("\n")
);
console.log("Wrote welcome-prompt-d2-generated.ts with", i, "exports");
