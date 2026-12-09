// Builds examples/index.html: the gallery of pages that one sentence produced in a clean Claude Code
// session, with no design skill, with Anthropic's frontend-design skill, and with Impeccable.
// Each example's files are copied by hand into examples/<example>/<variant>/; this script only writes the
// gallery page from the list below, so adding a run means adding one entry and running:
//   node examples/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Folder this script lives in, where index.html is written. */
const here = path.dirname(fileURLToPath(import.meta.url));

/** The design skills compared, with a one-line description each and where to find them. */
const skills = {
  none: {
    name: 'No skill',
    about: 'The model on its own, with every built-in skill turned off.',
  },
  frontend: {
    name: 'frontend-design',
    about: 'Anthropic’s design skill, from the official Claude Code plugin marketplace.',
    link: 'https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design',
  },
  impeccable: {
    name: 'Impeccable',
    about: 'An open-source design skill by Paul Bakaus. It asks questions before it designs.',
    link: 'https://github.com/pbakaus/impeccable',
  },
};

/**
 * Every example: the sentence typed, and one run per skill. `seconds` is how long the session took;
 * `note` says anything that differed from a single sentence in, page out.
 */
const examples = JSON.parse(fs.readFileSync(path.join(here, 'examples.json'), 'utf8'));

/** Escapes text for safe use inside HTML. */
function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Writes one card: a screenshot that links to the live page, the skill's name, time and any note. */
function runCard(example, run) {
  const skill = skills[run.skill];
  const href = `${example.folder}/${run.folder}/`;
  const shot = `${example.folder}/${run.folder}.png`;
  const note = run.note ? `<p class="note">${escapeHtml(run.note)}</p>` : '';
  return `<article class="run">
  <a class="shot" href="${href}"><img src="${shot}" alt="The page made with ${escapeHtml(skill.name)}" loading="lazy"></a>
  <h3>${escapeHtml(skill.name)}</h3>
  <p class="meta">${run.seconds} seconds &middot; <a href="${href}">Open the page</a></p>
  ${note}
</article>`;
}

/** Writes one example: the sentence, then its runs side by side. */
function exampleSection(example) {
  return `<section class="example" id="${example.folder}">
  <p class="said">&ldquo;${escapeHtml(example.sentence)}&rdquo;</p>
  <div class="runs">
${example.runs.map((run) => runCard(example, run)).join('\n')}
  </div>
</section>`;
}

// List each skill once at the top, with a link where it has one
const skillList = Object.values(skills)
  .map((s) => `<li><b>${escapeHtml(s.name)}</b>: ${escapeHtml(s.about)}${s.link ? ` <a href="${s.link}">Source</a>` : ''}</li>`)
  .join('\n');

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Design skill examples &middot; Agentic Development</title>
<meta name="description" content="The same one-sentence request given to Claude Code with no skill, with Anthropic's frontend-design skill and with Impeccable. Every page is live.">
<meta name="theme-color" content="#F7F4ED">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap">
<link rel="stylesheet" href="../styles.css">
<style>
  .ex-wrap { max-width: 1240px; margin: 0 auto; padding: 32px max(4vw, 16px) 64px; }
  .ex-wrap h1 { font-size: clamp(32px, 5vw, 48px); line-height: 1.05; margin: 8px 0 12px; }
  .ex-wrap .back { font-weight: 700; }
  .ex-wrap ul.skills { padding-left: 20px; margin: 0 0 32px; }
  .ex-wrap ul.skills li { margin: 0 0 6px; }
  .example { border-top: 2px solid var(--line); padding: 28px 0 8px; scroll-margin-top: 16px; }
  .jump { font-weight: 700; margin: 0 0 24px; }
  .jump a { margin-right: 14px; }
  .said { font-size: 22px; font-weight: 800; margin: 0 0 18px; }
  .runs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: 20px; }
  .run { background: var(--card); border: 2px solid var(--line); border-radius: 16px; padding: 14px; }
  .run .shot { display: block; border-radius: 10px; overflow: hidden; border: 2px solid var(--line); aspect-ratio: 16 / 10; background: var(--paper); }
  .run .shot img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .run h3 { font-size: 18px; margin: 12px 0 2px; }
  .run .meta { margin: 0; color: var(--soft); font-size: 15px; }
  .run .note { margin: 8px 0 0; color: var(--soft); font-size: 14px; }
  .how { color: var(--soft); max-width: 70ch; }
  .cmd-h { font-size: 24px; margin: 32px 0 4px; }
  .cmd { background: #1E1C1A; color: #F2EEE6; border-radius: 14px; padding: 18px 20px; overflow-x: auto; font-family: 'JetBrains Mono', monospace; font-size: 14px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
  .plabel { font-weight: 700; margin: 18px 0 6px; }
  .plabel code { font-size: 0.85em; }
  .cmd code { background: none; color: inherit; padding: 0; font-size: inherit; border-radius: 0; }
</style>
</head>
<body>
<div class="strip" aria-hidden="true"><span></span><span></span><span></span></div>
<main class="ex-wrap">
  <p><a class="back" href="../#skills">&larr; Back to the workshop notes</a></p>
  <h1>Same sentence, different design skill</h1>
  <p class="lede">Each page below came from one sentence typed into Claude Code. The model, the sentence and the clean session were the same every time. Only the design skill changed. Click any page to open it. The people, schools and details on them are sample content the model made up.</p>
  <ul class="skills">
${skillList}
  </ul>
  <p class="jump">Jump to: ${examples.map((e) => `<a href="#${e.folder}">${escapeHtml(e.label)}</a>`).join(' ')}</p>
${examples.map(exampleSection).join('\n')}
  <p class="how">How these were made: Claude Code with Claude Opus 5.5. Impeccable's helper program was not installed, so it ran in its own documented fallback mode.</p>
  <h2 class="cmd-h">The exact prompts</h2>
  <p class="how">Type these into Claude Code. The sentence changes per example. These are the study group ones.</p>
  <p class="plabel">No skill</p>
  <pre class="cmd"><code>Make a landing page for a study group.</code></pre>
  <p class="plabel">frontend-design (install it once with <code>/plugin install frontend-design@claude-plugins-official</code>)</p>
  <pre class="cmd"><code>/frontend-design:frontend-design Make a landing page for a study group.</code></pre>
  <p class="plabel">Impeccable (copy its folder into <code>.claude/skills/impeccable</code>)</p>
  <pre class="cmd"><code>/impeccable Make a landing page for a study group.</code></pre>
  <p class="plabel">My one reply when Impeccable asked questions first</p>
  <pre class="cmd"><code>Your call on all of it. Decide everything yourself, mark any sample content as sample, and build it as a plain static page.</code></pre>
  <p class="how">For the comparison, each run started in its own empty folder with my personal settings turned off, and the skill's instructions were loaded at the start of the session. Typing the skill's slash command does the same thing in a normal session.</p>
</main>
<footer><div class="inner">Agentic Development &middot; Christopher Buzaid &middot; Monmouth University, December 9, 2026</div></footer>
</body>
</html>
`;

fs.writeFileSync(path.join(here, 'index.html'), page);
console.log(`wrote examples/index.html with ${examples.length} examples`);
