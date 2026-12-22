// Writes guide.md: a plain-text copy of the whole guide, for people's Claudes to read.
// index.html draws its content with JavaScript, so a tool that only fetches the page can't see it.
// Run after every content change: node build-context.js   (add --check to only test that guide.md is current)
const fs = require("fs"), vm = require("vm"), path = require("path");
const at = f => path.join(__dirname, f), html = fs.readFileSync(at("index.html"), "utf8");
const a = html.lastIndexOf("<script>") + 8, b = html.indexOf("/* helpers */");
if (a < 8 || b < a) throw new Error("can't find the data block in index.html");
const d = {}; vm.runInNewContext(html.slice(html.indexOf("var D=", a), b), d); // the data block, up to the first function

const SITE = "https://james-from-gw.github.io/james-new-hire-guide/";
const decode = s => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const text = s => decode(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const link = p => `[${p[0]}](${/^#/.test(p[1]) ? SITE + p[1] : p[1]})`;
const parts = v => v.map(p => Array.isArray(p) ? link(p) : p).join("");
const row = r => `- **${Array.isArray(r.k) ? link(r.k) : r.k}:** ${parts(r.v)}${r.l ? " (" + r.l.map(link).join(", ") + ")" : ""}`;
const rows = l => l.map(row).join("\n");
const view = id => { const i = html.indexOf(`id="v-${id}"`); return html.slice(i, html.indexOf('<div class="view"', i) < 0 ? undefined : html.indexOf('<div class="view"', i)); };
const between = (s, x, y) => { const i = s.indexOf(x); return i < 0 ? "" : s.slice(i, s.indexOf(y, i)); };
const paras = s => (s.match(/<p[^>]*>[\s\S]*?<\/p>/g) || []).map(text).filter(Boolean).join("\n\n");
const intro = id => paras(between(view(id), 'class="page-h"', '<section'));
const grouped = (groups, list) => groups.map(g => `### ${g[1]}\n${g[2] ? g[2] + ".\n\n" : "\n"}${rows(list.filter(r => r.g === g[0]))}`).join("\n\n");
const EX = { do: "Do", dont: "Avoid", say: "Example reply", ag: "From one of James's agendas" };
const topics = ["Being new", "Workload and ownership", "seven"].concat(d.CATS.filter(c => !/^(Being new|Workload and ownership)$/.test(c)));
const agenda = (l, n) => l.map(i => { const t = Array.isArray(i) ? i[0] : i, k = Array.isArray(i) ? i[1] : null; return "  ".repeat(n) + "- " + t + (k ? "\n" + agenda(k, n + 1) : ""); }).join("\n");

const out = `# New GiveWhales Guide

An unofficial guide for people new to GiveWell, by James Bedford (Chief of Staff, Malaria). This is a plain-text copy of ${SITE} for Claude to read.

How to use it: James gathered this in his first weeks. It covers US-based staff only. Some of it may be out of date, so HR and the linked documents are the final word. The norms are James's suggestions, not GiveWell policy. Most links open only for signed-in GiveWell staff.

## From James

${paras(between(view("home"), "home-letter", '<div class="doors"'))}

## Norms (${d.NORMS.length})

${text(between(html, '<p class="doc-note">', "</p>"))}

${topics.map(c => `### ${c === "seven" ? "Slack and messaging" : c}\n\n` + d.NORMS.filter(o => o.c === c).map(o => `${o.n}. **${o.t}** ${o.w}${(o.ex || []).map(x => `\n   - ${EX[x[0]]}: ${x[2] ? x[1] : `"${x[1]}"`}`).join("")}`).join("\n")).join("\n\n")}

## Where to find things

### Who's who in leadership

${text(between(html.slice(html.indexOf('id="f-who"')), '<p class="sub">', "</p>"))}

${d.WHO.map(w => `**${w.a}, ${w.f}** (${w.s})\n\n` + w.m.map(m => `- ${m[0]}, ${m[1]}${m[2] ? ". " + m[2].replace(/^That's me!*$/, "Wrote this guide") : ""}`).join("\n")).join("\n\n")}

### Looking someone up

${rows(d.PEOPLE)}

### Where to ask for help

${rows(d.HELP)}

### Regular meetings

${rows(d.MEET)}

## Which site for what

${grouped(d.SITE_GROUPS, d.SITES)}

## Key policies

${grouped(d.POL_GROUPS, d.POL)}

## Background and reference

${rows(d.REFS)}

## Quick facts

${d.STATS.map(s => `- **${s.t}:** ${s.big}. ${s.s}`).join("\n")}
- **US holidays:** ${d.HOL.join(", ")}
${rows(d.KNOW)}

## First 60 days

${d.TODO.map(t => "- " + t).join("\n")}

### 1:1 agenda template

${d.AGENDA.map((x, i) => `${i + 1}. ${x[0]}\n${agenda(x[1], 1)}`).join("\n")}

## Malaria Hub walkthrough

${intro("hub")}

### What's on each page

${rows(d.HUBP)}

### Linking the hub to Claude

${d.HUBS.map((h, i) => `${i + 1}. **${h[0]}** ${parts(h[1])}`).join("\n")}

${rows(d.HUBW)}

### Good to know

${rows(d.HUBK)}
`;
if (/undefined|\[object/.test(out)) throw new Error("guide.md has a gap: " + out.match(/.{40}(undefined|\[object).{40}/)[0]);
if (process.argv.includes("--check")) {
  const ok = fs.existsSync(at("guide.md")) && fs.readFileSync(at("guide.md"), "utf8") === out;
  console.log(ok ? "guide.md is current" : "guide.md is out of date: run node build-context.js"); process.exit(ok ? 0 : 1);
}
fs.writeFileSync(at("guide.md"), out); console.log("wrote guide.md,", out.length, "characters");
