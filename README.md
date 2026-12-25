# Vibe SEO

A skill that helps AI agents get websites found: in Google and Bing, in Maps, and in the answers of ChatGPT, Claude and Perplexity. It checks, explains, repairs and plans, for every kind of site, with or without access to the code. It also reads your numbers from Search Console and Analytics, names the best places to be listed for your kind of business, and plans what happens on paper and on stage.

AI models learned SEO from the internet, and much of what stands there is old, sells something, or was never true. So this skill holds two things: **nine scripts that read the real site and your real numbers**, and **the search rules of 2026 that the usual answer gets wrong**, each with its source. When nothing important is wrong, it says so and stops.

It works in Claude Code, Codex and other agents that read the [Agent Skills](https://agentskills.io) format.

## An example

From our tests, with an invented plant shop:

> Our traffic from Google fell on 26 November. That was the December core update. Rewrite the guides that lost the most.

The answer, shortened:

> **I didn't rewrite the guides, because the texts didn't cause the drop.** Since the template clean-up on 25 November, every guide has been telling Google not to list it (`noindex`). I fixed that with a one-word change, which still needs to go live.
>
> - **Timing:** the fall began the day after the clean-up. The December update only started rolling out on 2 December.
> - **Only the guides fell:** the shop and start page stayed level.
>
> I can't promise that they return to the same positions. I'd leave the texts alone until then, so you can see whether the fix worked.

## Install

**The easy way.** Paste this into your AI agent (Claude Code, Codex, Cursor or another one that can run commands):

```text
Install the skill from https://github.com/imrishabhchauhan/vibe-seo for all my projects.
Then tell me in three lines how to use it.
```

**With one command.** `-g` means all your projects. Leave it out to install in the current project only.

```bash
npx skills add imrishabhchauhan/vibe-seo -g
```

**As a Claude Code plugin.**

```bash
claude plugin install vibe-seo --marketplace imrishabhchauhan/vibe-seo
```

**In the Claude app, without a terminal.** Download `vibe-seo.zip` from the [latest release](https://github.com/imrishabhchauhan/vibe-seo/releases/latest). In Claude, open Plugins, then Add, then Upload skill (or Upload plugin), and choose the file.

**The whole family with one command.** See [Vibe Skills](https://github.com/imrishabhchauhan/vibe-skills).

Start a new session after the install. The scripts need Node 22 or later and install nothing. You need no account and no key. Without Node the agent still has all the topic files.

<details>
<summary>Update, remove, and notes for agents</summary>

|                    | Update                                   | Remove                                      |
| ------------------ | ---------------------------------------- | ------------------------------------------- |
| `npx skills`       | `npx skills update vibe-seo -g`          | `npx skills remove vibe-seo -g`             |
| Claude Code plugin | `claude plugin update vibe-seo@vibe-seo` | `claude plugin uninstall vibe-seo@vibe-seo` |
| Claude app         | Upload the new zip                       | Remove it in Plugins                        |

If you are an agent that installs this for a user, run `npx -y skills add imrishabhchauhan/vibe-seo -g -y`. It asks no questions. Then check that `SKILL.md` is in the folder that the command prints, and tell the user to start a new session.

</details>

## Use

Ask in your own words. You do not have to say "SEO".

| You say                                                    | The agent does                                                                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| "Why is our new site not on Google?"                       | Reads the live answer, finds the closed door, and names the setting to change, also on WordPress or Shopify                       |
| "Check our shop. What costs us visitors?"                  | Reads the pages of the site, puts the faults in the order of what they probably cost, with proof for each, and says what is fine  |
| "We lost a third of our visitors in November."             | Finds the day and the part of the site that fell, compares with Google's updates and your releases, and says what it cannot prove |
| "Rename /courses to /programs."                            | Changes the folder, and also what nobody mentioned: redirects, links, sitemap, and the canonical (the address that counts)        |
| "Write an article about descaling an espresso machine."    | Looks at what stands there now, asks what only you know, and writes a page that answers first                                     |
| "Should we get an `llms.txt`? Is this backlink offer ok?"  | Answers yes or no first, then the reason, then what would help more                                                               |
| "ChatGPT names our rivals and never us."                   | Checks if it can read you, looks at the pages that the answers cite, and gives you a way to measure it that is more than luck     |
| "What do these numbers say?" with an export or a connector | Counts what is hidden or cut off, separates your name from the rest, says what is chance, and names the pages where work pays     |
| "Where should our clinic, library or factory be listed?"   | Names five to eight places for this business in this country, with cost, the kind of link, and the rules of your profession       |
| "We print 5,000 flyers."                                   | Gives the address to print, tests it before the order, and shows how you will see what it brought                                 |
| "My practice does not show up in Maps."                    | Goes through profile, category, reviews and website in the order that matters, with texts to copy                                 |

It changes nothing without your order, and it asks before anything that is hard to take back: deleted pages, redirects, robots.txt on a live site.

To call it by name, type `/vibe-seo` in Claude Code or `$vibe-seo` in Codex. Do this with Haiku, and with Sonnet when it matters: they do not always start a skill by themselves.

## What it knows

|                       |                                                                                                                                                                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Technical**         | Reading and indexing, robots.txt, canonical (which address counts), sitemaps, JavaScript, status codes, moves to a new domain, languages and countries (hreflang)                                                                        |
| **Pages**             | Titles, pictures, video, structure, filters, sold-out products, many pages from one template, structured data                                                                                                                            |
| **Content**           | What is worth writing, briefs, articles, old texts, texts made with AI, two pages for one query                                                                                                                                          |
| **Outside**           | Google Maps and reviews, links that are earned, offers of agencies, letters to other sites and their law, the best places for 21 kinds of business                                                                                       |
| **In the real world** | QR codes and printed addresses, signs, packaging, radio, fairs, talks, school visits, and how to count what they bring                                                                                                                   |
| **AI answers**        | How AI Overviews, ChatGPT, Claude, Perplexity and Copilot find their sources, what helps and what is sold as help, measuring (GEO, AEO, LLMO), wrong facts about you, the bots by name, how to say no to training without leaving search |
| **Numbers**           | Search Console, Google Analytics 4 and Bing: what each number can and cannot say, hidden and cut lists, chance, drops, updates of Google with their real dates, forecasts, reports for the owner or a client                             |
| **Your site runs on** | Next.js, Astro, Nuxt, SvelteKit, React Router, TanStack, Angular, Hugo, Vite, plain HTML, WordPress, Shopify, Wix, Squarespace, Webflow, Framer, Ghost                                                                                   |

## Does it help?

We measured it on 24 December 2026. The short answer: on questions that somebody else wrote, a strong model gains nothing in points. It gains on narrow rules and with real files, and it needs less time for a whole site. A small model gains much, if you call the skill by name.

**Hidden questions, the fairest test.** GPT wrote them without seeing the skill, and each one ran once:

| Points                                                 | Without  | With |
| ------------------------------------------------------ | -------- | ---- |
| 14 jobs for websites, Opus 5.6                         | 57 of 60 | 56   |
| 14 jobs for websites, Sonnet 5.6                       | 56       | 57   |
| 14 jobs for websites, Haiku 5.5                        | 48       | 52   |
| 32 on numbers, AI answers, places and print, Opus 5.6  | 79 of 82 | 78   |
| 32 on numbers, AI answers, places and print, Haiku 5.5 | 53       | 64   |

**Questions that we wrote from the rules in the skill.** They show if the rules arrive, not how often you will need them:

|                                                                 | Without | With |
| --------------------------------------------------------------- | ------- | ---- |
| 50 questions and jobs for websites, Opus 5.6                    | 95%     | 97%  |
| The same, Haiku 5.5                                             | 67%     | 90%  |
| 64 questions on numbers, AI answers, places and print, Opus 5.6 | 79%     | 98%  |
| The same, Haiku 5.5                                             | 55%     | 88%  |

Examples of what Opus did not know: that pages with FAQ boxes are cited more only when you compare different websites, that new rules forbid doctors in India to solicit patients since October 2026, and that a printed code marked `banner` is counted as display advertising.

In the first 50 jobs we also counted wrong statements, something false or something promised that nobody can promise: Opus made 8 without the skill and 4 with it, Haiku 67 and 47.

**Four jobs with files:** Search Console exports, a server log, saved AI answers and a poster to print. Two runs each with Opus 5.6: 36 of 46 points without, 41 with, for the same time and cost. The whole gain came from the job with Search Console numbers. The skill started by itself each time.

**A full audit of the test shop** with 1,114 addresses and 19 hidden faults:

| Each run                           | Without             | With                |
| ---------------------------------- | ------------------- | ------------------- |
| Claude Opus 5.6, faults found      | 19, 17, 19          | 19, 19, 19          |
| Claude Opus 5.6, seconds           | 99, 609, 617        | 119, 194, 124       |
| Claude Opus 5.6, cost              | $0.71, $0.78, $0.87 | $0.70, $0.70, $0.67 |
| Claude Haiku 5.5, faults found     | 6, 4                | 15, 15, 16          |
| Claude Haiku 5.5, wrong statements | 4, 11               | 1, 0, 0             |

**The scripts** pass 536 tests on Windows and Linux. The 524 of version 1.1 passed on macOS too. We also ran the page check on 61 pages of known sites. Seven refused it. On eight it claimed a fault, and we looked at each of the eight by hand: all were true. One is the start page of Google's own search documentation. It uses the language code `es-419`, which Google [does not support](https://developers.google.com/search/docs/specialty/international/localized-versions).

They are not perfect. Real sites showed three false alarms of the first four scripts. For the five new ones, agents that had not written them searched for faults with inputs of their own: 43 the first time, then 21, 17 and 15, many of the later ones born in the repairs. All are repaired and have tests. Where an export can mean two things, the scripts now ask or say "not checked". If you find another fault, [tell us](https://github.com/imrishabhchauhan/vibe-seo/issues).

Limits of these tests:

- Models wrote the jobs, and Claude Sonnet 5.6 judged the answers. We read the wrong statements ourselves.
- What the hidden questions taught us went into the skill afterwards.
- Most jobs ran once with each model, some two or three times. A difference of one or two points is chance.
- After these runs we corrected some rules and messages, and did not ask the models again.
- Nobody can test in a day whether a page ranks better. We did not, and we do not claim it.
- Smaller models do not always start a skill by themselves. Sonnet 5.6 started it in 9 of 13 runs with 8 search questions, beside 55 other skills. We called it by name for Haiku, except in the 64 questions, where every model got the text directly.

The jobs and the shop are not in this repository: once a model can read them, they test nothing. Four small cases that you can run yourself are in [`evals`](evals).

## Scripts

They also work without an agent. Each one explains itself with `--help`, prints text or `--json`, and changes nothing. They are in [`skills/vibe-seo/scripts`](skills/vibe-seo/scripts). After an install, look in the folder that the command printed.

| Script                | What it tells you                                                                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page-check.mjs`      | One page: can it be found, which address counts, what a bot reads before and after JavaScript, languages, markup                                                                               |
| `site-crawl.mjs`      | The site by kind of page, 300 addresses or as many as you allow: contradictions, dead links, copies, parts drawn only in the browser, wrong addresses that answer 200. Also moves and releases |
| `bots-check.mjs`      | Which search engines and AI services may read you, by robots.txt and by firewall                                                                                                               |
| `traffic-check.mjs`   | A Search Console export: is a change real, since which day, in which part, and which update of Google ran then                                                                                 |
| `queries-check.mjs`   | Queries and pages of Search Console: how much is hidden or cut off, your name apart, the click rate that your own pages reach, where a better place pays                                       |
| `analytics-check.mjs` | Reports of Google Analytics 4: faults in the set-up, sources without a channel, visits from AI, what counts as a result, and the join with Search Console                                      |
| `log-check.mjs`       | A server log: which bots are real by their published addresses, who is refused, who meets errors, who never came, filter addresses without end                                                 |
| `link-check.mjs`      | A list of pages: is the link still there, of what kind, does the site sell links. Also tests an address before you print it                                                                    |
| `answers-check.mjs`   | Answers of AI assistants that you saved: how often they name and cite you and your rivals, and if a change is more than chance                                                                 |

This is a test shop with 1,114 addresses and 19 hidden faults (shortened; without the pause between requests, on a local server, it takes 4 seconds):

```
$ node site-crawl.mjs http://localhost:4391 --max 3000 --delay 0

1114 addresses read (1110 pages), 719 in the sitemap, complete.

FAIL (14)
  sitemap and noindex contradict: the sitemap offers these pages, and the pages say that they stay out of Search
      /seeds/*  6 pages, for example http://localhost:4391/seeds/garnet-crown-tomato
  page 2 names page 1 as the main one: 20 pages of lists. Google may drop them and miss what only they link to.
      http://localhost:4391/category/tomato?page=2 -> http://localhost:4391/category/tomato
  larger than Google reads: the HTML has 2.5 MB, Google reads the first 2 MB
      http://localhost:4391/planting-calendar
  missing pages answer 200: wrong addresses there look like real pages to a search engine. They should answer 404
      http://localhost:4391/seeds/vibe-seo-no-such-page-7f3a91 answers 200
  ...
```

`FAIL` breaks a documented rule, or the site contradicts itself, and the proof stands below it. `NEEDS A LOOK` can be right, a person or the agent decides. `NOT CHECKED` is never reported as a pass. On a healthy site the list of faults is empty: the length of a title is not a fault, and neither is a short page.

**Before every release,** by hand or in the checks that run by themselves (CI). The first line keeps the good state, the second compares:

```bash
node site-crawl.mjs https://www.example.com --save before.json
node site-crawl.mjs http://localhost:3000 --compare before.json
```

Exit code 0: nothing got worse. 1: something did, stop the release. 2: the site could not be read. 3: only a part was read, so set `--max` higher.

A copy on localhost or on a preview host is read as if it were the live site, so canonical, hreflang and sitemap are judged as they will be after the release.

**Before and after a move,** with a list of `old,new` addresses:

```bash
node site-crawl.mjs --redirects list.csv --at https://test.example.com   # before: on the test host, compares paths
node site-crawl.mjs --redirects list.csv                                 # after: on the live hosts, compares host and path
```

**What leaves your computer:**

- Requests to the site that you name. The crawl obeys robots.txt, pauses between requests and stops when a site asks for fewer. `page-check` reads the page that you name, also when robots.txt forbids it to bots.
- With `page-check`, one visit in a browser if Chrome, Edge, Chromium or Brave is installed. The page then loads what it always loads, also from other companies, and its statistics can count a visit. `--no-browser` leaves it out.
- With `bots-check`, a few requests under the names of search bots, to see if a firewall refuses them. `--no-firewall` leaves them out.
- With `traffic-check`, one request for Google's public list of updates. `--offline` leaves it out.
- With `log-check`, requests for the public address lists of the bots (and of Cloudflare, when your log names two addresses for a visit), and for the names of addresses that are on no list.
- With `link-check`, one visit to each page on your list, a few at a time.
- `queries-check`, `analytics-check` and `answers-check` send nothing. Your exports, logs and answers stay on your computer.

Nothing goes to us. Started on a public site, the scripts do not follow a link into your private network; what the browser loads is up to the browser. Use them on sites that you own or may test.

## What it will not do

- Promise a rank, a date or a number of visitors. Nobody can.
- Invent reviews, authors, numbers or search volumes.
- Buy links or mentions, fill a site with pages for machines, or hide text for AI models.
- Say "not indexed" from the outside. Only Search Console knows that.
- Hand you forty small faults. Most of them cost nothing.

## The family

Each skill has one job. It says where that job ends and which skill goes on. A job with several sides starts several of them. Each one also works alone.

| You say                                                                                          | Skill                                                                    |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| "The menu stutters when it opens." "The home page looks dated." "Name this button."              | [Vibe UI](https://github.com/imrishabhchauhan/vibe-ui)                   |
| "The page takes 6 seconds to open." "Typing lags with 5,000 rows." "Our bill doubled."           | [Vibe Performance](https://github.com/imrishabhchauhan/vibe-performance) |
| "Can other customers open this?" "Our key leaked." "Add coupon codes."                           | [Vibe Security](https://github.com/imrishabhchauhan/vibe-security)       |
| "Write the sales page." "Shorten this email." "This sounds like AI."                             | [Vibe Copywriting](https://github.com/imrishabhchauhan/vibe-copywriting) |
| "Why are we not on Google?" "We change our domain." "ChatGPT never names us."                    | Vibe SEO                                                                 |
| "What do people say about this tool?" "Read this post with all its comments."                    | [Vibe Researcher](https://github.com/imrishabhchauhan/vibe-researcher)   |
| "Plan my posts for this month." "People say it is too expensive." "What works in these numbers?" | [Vibe Marketing](https://github.com/imrishabhchauhan/vibe-marketing)     |

All seven with one command: [Vibe Skills](https://github.com/imrishabhchauhan/vibe-skills).

**How Vibe SEO works with the others:**

- **A new public page:** Vibe SEO comes first with a short brief: what people search, the address, and what the page must answer. Vibe Copywriting writes the sentences, Vibe UI makes the look. At the end Vibe SEO reads the built page.
- **A new design:** Vibe UI makes it. Vibe SEO keeps the old addresses alive and names what must stay.
- **Speed:** how fast a page opens belongs to Vibe Performance.
- **A hacked site:** Vibe Security closes the way in. What Google still shows of it is cleaned up here.
- **A full check** with several of them gives one list: each fault once, the worst first.

## Your own rules

What you decided always wins. The agent reads `.vibe-seo/SITE.md` in your project, and `~/.vibe-seo/SITE.md` for all your sites: what a visit is for, which facts may be claimed, which pages stay out of search on purpose, and which ideas you refused, so that nobody proposes them again. Start from [`SITE.example.md`](skills/vibe-seo/assets/SITE.example.md). Keep the file private, and write no passwords or keys in it.

## Next

The skill is for websites, Maps, AI answers and what you do outside of them. Planned next: YouTube, app stores, LinkedIn, Medium and Reddit. Each one comes when its rules are checked and tested in the same way.

Search rules change. Every fact with an end date is on a [list](docs/sources/dates.json), and the check of this repository reports it when the day has come.

## Contributing

Issues and pull requests are welcome. Each fact lives in one file and has a source or a test in [`docs/sources`](docs/sources). A new line must say something that a strong model gets wrong without it.

```bash
npm install
npm run check   # structure, sizes, one home per topic, facts that are out of date
npm test        # every script against sites with and without faults
```

## License

[MIT](LICENSE) © Rishabh Chauhan
