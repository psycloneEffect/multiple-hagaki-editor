const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

process.chdir(__dirname);
execFileSync(process.execPath, ["smoke-test.cjs"], { stdio: "inherit" });
const files = ["index.html", "app.js", "styles.css"];
const output = path.resolve("dist");
fs.mkdirSync(output, { recursive: true });
if (fs.lstatSync(output).isSymbolicLink()) throw Error("Unexpected dist link");
for (const name of fs.readdirSync(output)) {
  const info = fs.lstatSync(path.join(output, name));
  if (!files.includes(name) || !info.isFile() || info.nlink !== 1)
    throw Error("Unexpected output file: " + name);
}
for (const name of files) {
  const dest = path.join(output, name);
  fs.copyFileSync(name, dest);
  if (!fs.readFileSync(dest).equals(fs.readFileSync(name))) throw Error(name);
}
console.log("Ready: " + files.join(", "));
