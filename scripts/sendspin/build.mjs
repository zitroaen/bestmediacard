/* Bundle the Sendspin player for browsers into one file (run: npm ci && npm run build).
   After an update of the library: adjust SENDSPIN_FILE in bestmediacard-card.js, delete the old file. */
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const pkg = (name) => JSON.parse(read(`node_modules/${name}/package.json`));
const { version } = pkg("@sendspin/sendspin-js");
const mit = ["opus-encdec", "@noble/ciphers", "@noble/curves", "@noble/hashes"];
const banner = [
  `@sendspin/sendspin-js ${version}, Apache License 2.0`,
  "https://github.com/Sendspin/sendspin-js, https://www.apache.org/licenses/LICENSE-2.0",
  "Unchanged, bundled with esbuild (scripts/sendspin). Contains:",
  ...mit.map((n) => `\n${n} ${pkg(n).version}\n${read(`node_modules/${n}/${n === "opus-encdec" ? "LICENSE.md" : "LICENSE"}`).trim()}`),
].join("\n").replaceAll("*/", "* /");

await build({
  stdin: { contents: 'export { SendspinPlayer } from "@sendspin/sendspin-js";', resolveDir: new URL(".", import.meta.url).pathname },
  bundle: true,
  minify: true,
  format: "esm",
  target: ["safari15", "chrome90"],
  legalComments: "none",
  banner: { js: `/*!\n${banner}\n*/` },
  outfile: new URL(`../../custom_components/bestmediacard/frontend/sendspin-${version}.js`, import.meta.url).pathname,
});
