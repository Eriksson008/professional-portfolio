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
  /** Where he works and worked, if this site says so itself. Answers "who does he work for?", which is off limits elsewhere. */
  employer?: string;
  /** What is added to the model's prompt. */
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
  employer:
    'Fredrik has been a Software Engineer at CHG since September 2026, on the data platform team. Before that he was at ' +
    'Prudential from February 2022 to June 2026, where he became a Senior Software Engineer and acting Technical Lead.',
  prompt:
    'The visitor is in the workspace of his newer portfolio site, Engineering Mind: an astronaut made of stars, with a small ' +
    'computer inside, built with React, TypeScript, Vite and Three.js. "This site" means that one, not the Professional ' +
    'Portfolio. His résumé is in its Files app.\n' +
    // This site names both employers, so the rule above that keeps them out does not hold here.
    'This site also gives his jobs, so here you may state them. Asked about one, give its line, and ' +
    'only say something is not confirmed if the question asks for more than that:\n' +
    '- CHG, since September 2026: Software Engineer on the data platform team, building sales applications for reps on both ' +
    'the provider and client sides.\n' +
    '- Prudential, Group Insurance Technology, February 2022 to June 2026: Software Engineer (a consultant through Genesis10 ' +
    'until June 2023), Senior Software Engineer from 2024, acting Technical Lead from 2025. All the work marked ' +
    '[professional] and "at work" above was there, not at CHG.\n' +
    '- WTEC, February 2020 to November 2021: Mechanical Engineer.',
};

const SITES: readonly Site[] = [MIND];

/** The site a request comes from, or null for the portfolio itself. */
export function siteOf(page: string | null): Site | null {
  return SITES.find((site) => page?.startsWith(site.prefix)) ?? null;
}

/** "This site", "this app": the visitor means where they are, not the project called Professional Portfolio. */
const MEANS_HERE = /\b(this|the) (site|website|page|app|web ?app)\b|\bengineering mind\b/i;

/** Only the plain question, start to end: anything more in it goes through the privacy filter like every other question. */
const WHO_FOR =
  /^(so )?((who|what company|which company|where) (does|is|did) (he|fredrik)( currently)? (work|working|employed)( for| at| by)?|(who|what) (is|was) (his|fredriks?) (current |last |previous )?(employer|company))( now| currently| today| before| before that)?$/;

/** The answer to "who does he work for?", on a site that says so itself. */
export function employerAnswer(site: Site | null, question: string): string | null {
  const plain = question.toLowerCase().replace(/[’']/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  return site?.employer && WHO_FOR.test(plain) ? site.employer : null;
}

/**
 * A question about the job he has now. The curated answers are all about earlier work and do not say where it was, so
 * "did he use Salesforce at CHG?" would get a yes that is not true. The model, which knows which job was which, answers.
 */
export const isAboutCurrentJob = (site: Site | null, question: string): boolean => Boolean(site?.employer) && /\bchg\b/i.test(question);

/** A curated answer in the terms of the site that asked. Only wording changes: no fact is added or taken away. */
export function answerFor(site: Site | null, question: string, intent: string | null, answer: string): string {
  if (!site) return answer;
  if (intent === 'project:professional-portfolio' && MEANS_HERE.test(question)) return site.about;
  return site.wording.reduce((text, [from, to]) => text.replace(from, to), answer);
}
