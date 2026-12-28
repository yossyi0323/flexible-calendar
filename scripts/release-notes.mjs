// Prints the CHANGELOG.md section for the version in package.json.
// Fails when the section is missing or still marked unreleased.
import { readFileSync } from "node:fs";

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const { version } = JSON.parse(read("package.json"));
const section = read("CHANGELOG.md")
  .split(/^## /m)
  .find((part) => part.startsWith(`${version} — `));
const [heading = "", ...body] = section?.split("\n") ?? [];
if (!/ — \d{4}-\d{2}-\d{2}$/.test(heading))
  throw new Error(`CHANGELOG.md needs a "## ${version} — YYYY-MM-DD" section`);

// Relative links do not resolve on a GitHub Release page.
const base = `https://github.com/yossyi0323/flexible-calendar/blob/v${version}/`;
console.log(
  body
    .join("\n")
    .trim()
    .replace(/\]\((?!https?:|#)/g, `](${base}`),
);
