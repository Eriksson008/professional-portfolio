/**
 * Ask Fredrik — the sites that ask.
 *
 * One Worker answers for every site of Fredrik's. The facts, the privacy filter and the model prompt are the same for all of
 * them; only what "this site" means is not. The caller says where it is in `page` (see AskRequestBody), and the curated
 * answers, which are written for the portfolio, are put in the caller's terms here.
 *
 * To add a site: an entry in SITES. A page that names none of them is the portfolio, as it was before there were others.
 */
export interface Site {
  /** What `page` starts with when this site asks. */
  prefix: string;
  /** The answer to "what is this site?". */
  about: string;
  /** Wording of the portfolio's answers that is not true here, and what to say in its place. */
  wording: ReadonlyArray<readonly [from: RegExp, to: string]>;
  /** One line added to the model's prompt. */
  prompt: string;
}

const MIND: Site = {
  prefix: 'engineering-mind/',
  about:
    'You are on Fredrik’s portfolio: an astronaut made of stars, and inside it a workspace, a small computer you can use as a Mac or a PC. ' +
    'He built it with React, TypeScript, Vite and Three.js as a static site, with its own artwork and automated browser ' +
    'tests. The answers here come from the same Cloudflare Worker as on his Professional Portfolio.',
  wording: [
    [/is the site you’re on: a/g, 'is another site of his: a'],
    [/from the Contact section/g, 'in Files'],
    [/same facts and numbers as this site/g, 'the same facts and numbers as here'],
    [/\bthis portfolio\b/g, 'his Professional Portfolio'],
    [/\bon this site\b/g, 'on his Professional Portfolio'],
  ],
  prompt:
    'The visitor is in the workspace of his newer portfolio site, Engineering Mind: an astronaut made of stars, with a small ' +
    'computer inside, built with React, TypeScript, Vite and Three.js. "This site" means that one, not the Professional ' +
    'Portfolio. His résumé is in its Files app.',
};

const SITES: readonly Site[] = [MIND];

/** The site a request comes from, or null for the portfolio itself. */
export function siteOf(page: string | null): Site | null {
  return SITES.find((site) => page?.startsWith(site.prefix)) ?? null;
}

/** "This site", "this app": the visitor means where they are, not the project called Professional Portfolio. */
const MEANS_HERE = /\b(this|the) (site|website|page|app|web ?app)\b|\bengineering mind\b/i;

/** A curated answer in the terms of the site that asked. Only wording changes: no fact is added or taken away. */
export function answerFor(site: Site | null, question: string, intent: string | null, answer: string): string {
  if (!site) return answer;
  if (intent === 'project:professional-portfolio' && MEANS_HERE.test(question)) return site.about;
  return site.wording.reduce((text, [from, to]) => text.replace(from, to), answer);
}
