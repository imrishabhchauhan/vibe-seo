# Sources

For maintainers. Not loaded by agents. "official" is a page of the search engine, AI service, framework, platform or lawmaker (for a few builder signs: the maker's own site, seen in its answer). "study" is a measurement or survey by somebody, with its size where known, and often by a tool seller. "press" is a news or staff report. "test" means that a script of this repository proves it, in the named test file. All rows were checked on 24 December 2026.

A line without a row is advice, not a fact.

| File | Claim | How sure | Source URL or test |
|---|---|---|---|
| audit | Google says that word count, the number and order of headings, keyword repetition and llms.txt are not things to work on | official | https://developers.google.com/search/docs/fundamentals/seo-starter-guide ; https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| audit | A real Google crawler is proven by its IP address | official | https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests |
| audit | Hosts add their own noindex to preview addresses | official | https://vercel.com/docs/headers/response-headers |
| audit | An incomplete crawl says so and calls no page an orphan | test | `test/site-crawl.test.mjs` |
| audit | `--compare` finds what a release broke | test | `test/site-crawl.test.mjs` |
| indexing | "Discovered, currently not indexed" means found but not crawled yet; "Crawled, currently not indexed" means crawled and not indexed, which is not always a fault | official | https://support.google.com/webmasters/answer/7440203 |
| indexing | Page indexing: the list of example addresses holds at most 1,000 and may leave some out; "not indexed" is not necessarily bad | official (read 25 December 2026) | https://support.google.com/webmasters/answer/7440203 |
| indexing | Live tests and inspections have a daily limit for each property | official (read 25 December 2026) | https://support.google.com/webmasters/answer/9012289 |
| audit | The crawl names pages with little text and a sign of a part that only the browser draws | test | `test/site-crawl.test.mjs` |
| page | The crawl counts titles of initials or a code, and lists years in titles | test | `test/site-crawl.test.mjs` |
| structure | `log-check` finds filter addresses that are asked for once, with their part of the data | test | `test/log-check.test.mjs` |
| content | `analytics-check` puts visits and results side by side for each kind of page | test | `test/analytics-check.test.mjs` |
| traffic | An update can stand in the list while it is only announced: the January 2027 core update, listed since 16 December 2026 with "Preannounced" and "scheduled to be released in January 2027" | official (read 25 December 2026) | https://status.search.google.com/incidents.json |
| indexing | A page blocked in robots.txt can still be indexed without its text | official | https://developers.google.com/search/docs/crawling-indexing/robots/intro |
| indexing | A Removals request hides a page for about six months | official | https://support.google.com/webmasters/answer/9689846 |
| indexing | noindex works only if the bot may read the page; a blocked page can stay in Google | official | https://developers.google.com/search/docs/crawling-indexing/block-indexing |
| indexing | With noindex in the first HTML, Google may skip JavaScript, so JavaScript cannot remove it | official | https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics |
| indexing | Pages that do not answer 200 may not be drawn with JavaScript | official | https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics |
| indexing | JavaScript must not change the canonical to another value than the one in the first HTML | official | https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics ; https://developers.google.com/search/updates |
| indexing | Google obeys robots meta tags in the body too | official | https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag |
| indexing | An element that is not allowed in the head (such as img) makes Google ignore what comes after it | official | https://developers.google.com/search/docs/crawling-indexing/valid-page-metadata |
| indexing | Googlebot for Search reads the first 2 MB of a file (PDF: 64 MB) | official | https://developers.google.com/search/docs/crawling-indexing/googlebot |
| indexing | When robots rules conflict, the stricter one applies | official | https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag |
| indexing | `unavailable_after` takes a page out of results after that date | official | https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag |
| indexing | Only the most specific robots.txt group for a bot counts; it replaces `*` | official | https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec |
| indexing | The same rule for groups, checked by the script | test | `test/robots.test.mjs` |
| indexing | A robots.txt that answers 4xx (not 429) means no limits | official | https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec |
| indexing | 5xx or 429 for robots.txt: no crawling for 12 hours, then the last good copy up to 30 days, with no copy Google stops; after about 30 days a site that is generally available is read as if it had no robots.txt | official | https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec |
| indexing | Google does not support `crawl-delay` or `noindex` lines in robots.txt | official | https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec |
| indexing | 404 and 410 are treated the same; do not use 401 or 403 to slow crawling; an error page with 200 is a soft 404 | official | https://developers.google.com/crawling/docs/troubleshooting/http-status-codes |
| indexing | The live test of URL Inspection cannot tell which canonical Google will choose | official | https://support.google.com/webmasters/answer/9012289 |
| indexing | Redirect and rel=canonical are strong signals, a sitemap is a weak one | official | https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls |
| indexing | There is no duplicate content penalty | official | https://developers.google.com/search/docs/fundamentals/seo-starter-guide |
| indexing | The Indexing API is only for job postings and live video pages | official | https://developers.google.com/search/apis/indexing-api/v3/quickstart |
| indexing | IndexNow reaches Amazon, Bing, Naver, Seznam, Yandex and Yep; Google is not on the list | official | https://www.indexnow.org/faq |
| indexing | Google ignores `priority` and `changefreq`; it uses `lastmod` only when it is accurate; a time needs a time zone | official | https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap |
| indexing | One sitemap holds at most 50,000 addresses or 50 MB | official | https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap |
| indexing | A sitemap index cannot list another index | official | https://developers.google.com/search/docs/crawling-indexing/sitemaps/large-sitemaps |
| indexing | The crawl budget guide is for about 1 million pages, or 10,000 that change daily | official | https://developers.google.com/crawling/docs/crawl-budget |
| indexing | A robots.txt path also closes every path that begins with it | test | `test/robots.test.mjs` |
| indexing | A canonical target that redirects, is gone or says noindex is found | test | `test/page-check.test.mjs` |
| indexing | Staff slides: a new address is found in about a day, known pages are read again about every 30 days, noindex and canonical changes take 1 to 3 weeks, titles days | press | https://www.seroundtable.com/google-crawling-indexing-serving-data-42225.html |
| page | At position 8 to 10 few people click (US desktop, July 2026: position 10 about 0.6%) | study | https://www.advancedwebranking.com/seo/organic-ctr |
| page | A price in product titles: 15% less organic traffic (one SearchPilot split test) | study | https://www.searchpilot.com/resources/case-studies/seo-split-test-lessons-adding-price-to-title |
| page | Numbers taken out of article titles: about 16% less (one SearchPilot split test) | study | https://www.searchpilot.com/resources/case-studies/seo-split-test-lessons-removing-numbers-from-article-titles |
| page | "Best deals" in titles: 4.6% less on a Spanish site, although such words won up to 9% in the UK (SearchPilot) | study | https://www.searchpilot.com/resources/case-studies/lost-in-translation-why-your-title-tag-wins-could-hurt-you-in-other-markets |
| page | There is no length limit for a title; it is cut to the width of the device | official | https://developers.google.com/search/docs/appearance/title-link |
| page | There is no length limit for a meta description | official | https://developers.google.com/search/docs/appearance/snippet |
| page | Google builds title links from the title, main heading, other headings, og:title, link texts and more | official | https://developers.google.com/search/docs/appearance/title-link |
| page | Google may replace a title whose language or script differs from the page | official | https://developers.google.com/search/docs/appearance/title-link |
| page | The meta description is not used for ranking (2009) | official | https://developers.google.com/search/blog/2009/09/google-does-not-use-keywords-meta-tag |
| page | The number and order of headings do not matter to Google Search | official | https://developers.google.com/search/docs/fundamentals/seo-starter-guide |
| page | Google does not index CSS background pictures; `picture` and `srcset` need an `img src`; use the same address for the same picture | official | https://developers.google.com/search/docs/appearance/google-images |
| page | Video features need a watch page whose main purpose is that video, and a stable thumbnail address; another page can get a video badge | official | https://developers.google.com/search/docs/appearance/video |
| page | Favicon: BMP, GIF, ICO, PNG, JPEG, PPM, TIFF (SVG is not on the list); square, above 48x48 advised; one per host name; open for Googlebot-Image; changes take days to weeks | official | https://developers.google.com/search/docs/appearance/favicon-in-search |
| page | Discover: pictures at least 1200 px wide, 16x9, with `max-image-preview:large` | official | https://developers.google.com/search/docs/appearance/google-discover |
| page | Site name: `WebSite` markup with name and url on the start page; no site name for a subfolder | official | https://developers.google.com/search/docs/appearance/site-names |
| page | Share pictures of at least 1200 x 630 look best (Meta) | official | https://developers.facebook.com/docs/sharing/webmasters/images |
| page | Google can take the picture of a result from `og:image` | official | https://developers.google.com/search/docs/appearance/google-images |
| content | There is no minimum or maximum word count, and E-E-A-T is not a ranking factor | official | https://developers.google.com/search/docs/fundamentals/seo-starter-guide |
| content | Repeating words too often is against the spam policies | official | https://developers.google.com/search/docs/fundamentals/seo-starter-guide |
| content | AI text is allowed; many pages without added value are scaled content abuse, however they are made | official | https://developers.google.com/search/docs/fundamentals/using-gen-ai-content ; https://developers.google.com/search/docs/essentials/spam-policies |
| content | One site with over 22,000 AI pages lost all organic traffic (its own report, 2025) | study | https://tailride.so/blog/google-penalty-22000-ai-pages |
| content | Generated text can be wrong: check it, also titles, descriptions, markup and alternative texts | official | https://developers.google.com/search/docs/fundamentals/using-gen-ai-content |
| content | Changing a date without a real change is a warning sign in Google's own checklist | official | https://developers.google.com/search/docs/fundamentals/creating-helpful-content |
| content | Sites with many "best" lists that rank their own product first lost 30 to 50% visibility in January 2026 (one analyst, not confirmed by Google) | press | https://searchengineland.com/google-cracking-down-self-promotional-best-of-listicles-468227 |
| content | 68.01% of US Google searches ended without a click, January to April 2026 (Similarweb panel) | study | https://sparktoro.com/blog/in-2026-less-than-one-third-of-google-searches-still-send-a-click/ |
| content | A page for every fan-out query, made to move rankings or AI answers, is scaled content abuse | official | https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| structure | Redirecting many old addresses to the start page may be treated as a soft 404 | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| structure | For unwanted filter addresses use robots.txt; canonical and nofollow work less well; a filter with no results answers 404; keep one order of filters | official | https://developers.google.com/crawling/docs/faceted-navigation |
| structure | Each page of a list has its own canonical; Google no longer uses rel=prev/next; it follows links, not "load more" clicks | official | https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading |
| structure | Google can follow a link only if it is an `a` element with `href` | official | https://developers.google.com/search/docs/crawling-indexing/links-crawlable |
| structure | City pages that are nearly the same are doorway abuse | official | https://developers.google.com/search/docs/essentials/spam-policies |
| structure | Words in the domain or path, and subdomain or folder, have hardly any effect | official | https://developers.google.com/search/docs/fundamentals/seo-starter-guide |
| structure | Third-party coupons or content that use the site's standing can bring a manual action | official | https://developers.google.com/search/docs/essentials/spam-policies |
| structure | From 30 August 2026, for searchers in the European Economic Area the section is ranked apart instead; outside it the manual action applies | official | https://developers.google.com/search/blog/2026/08/update-site-reputation-policy |
| structure | The crawl reports pages with no link, page 2 that names page 1, one page at two addresses, and near copies (`--alike`) | test | `test/site-crawl.test.mjs` |
| markup | Types that can show a rich result: the list in the search gallery | official | https://developers.google.com/search/docs/appearance/structured-data/search-gallery |
| markup | Breadcrumbs show on desktop only | official | https://developers.google.com/search/docs/appearance/structured-data/breadcrumb |
| markup | FAQ rich results ended for all sites on 7 May 2026 | official | https://developers.google.com/search/updates |
| markup | Practice problem results ended in January 2026 | official | https://developers.google.com/search/updates |
| markup | Course info, estimated salary, learning video, special announcement and vehicle listing were announced as ending in 2025; fact check is being phased out | official | https://developers.google.com/search/blog/2025/06/simplifying-search-results |
| markup | How-to results ended in 2023 | official | https://developers.google.com/search/blog/2023/08/howto-faq-changes |
| markup | The sitelinks search box ended in 2024 | official | https://developers.google.com/search/blog/2024/10/sitelinks-search-box |
| markup | 1,885 pages that added JSON-LD were not cited more in AI answers than 4,000 control pages (Ahrefs, a tool seller, 2026) | study | https://ahrefs.com/blog/schema-ai-citations/ |
| markup | Google needs no special markup for AI features | official | https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| markup | A business that controls reviews about itself gets no stars, also with a third-party widget | official | https://developers.google.com/search/docs/appearance/structured-data/review-snippet |
| markup | Mark up only what readers see; a structured data manual action removes rich results, not the normal rank; valid markup is not sure to show | official | https://developers.google.com/search/docs/appearance/structured-data/sd-policies |
| markup | Escape `<` as `\u003c` in JSON-LD, or text can end the script tag | official | https://nextjs.org/docs/app/guides/json-ld |
| markup | Product results are for pages about one product, not for a list | official | https://developers.google.com/search/docs/appearance/structured-data/product-snippet |
| markup | Jobs that are filled must be expired, or a manual action may follow | official | https://developers.google.com/search/docs/appearance/structured-data/job-posting |
| markup | Events that are only online get no event result | official | https://developers.google.com/search/docs/appearance/structured-data/event |
| markup | Product markup made by JavaScript can make Shopping crawls less frequent and less reliable | official | https://developers.google.com/search/docs/appearance/structured-data/generate-structured-data-with-javascript |
| markup | Needed for a product snippet: name and one of review, aggregateRating, offers | official | https://developers.google.com/search/docs/appearance/structured-data/product-snippet |
| markup | Needed for a merchant listing: name, image, offers with price and currency | official | https://developers.google.com/search/docs/appearance/structured-data/merchant-listing |
| markup | Needed for an event: name, startDate, location with address | official | https://developers.google.com/search/docs/appearance/structured-data/event |
| markup | Needed for a job: title, description, datePosted, hiringOrganization, jobLocation; validThrough if it ends | official | https://developers.google.com/search/docs/appearance/structured-data/job-posting |
| markup | Needed for a video: name, thumbnailUrl, uploadDate | official | https://developers.google.com/search/docs/appearance/structured-data/video |
| markup | Needed for a local business: name, address | official | https://developers.google.com/search/docs/appearance/structured-data/local-business |
| markup | Course list: name and description, plus ItemList; English only | official | https://developers.google.com/search/docs/appearance/structured-data/course |
| markup | Software app: name, offers.price (0 if free), and a rating or a review | official | https://developers.google.com/search/docs/appearance/structured-data/software-app |
| markup | A shop can send products to Google with a Merchant Center feed, beside markup | official | https://developers.google.com/search/docs/specialty/ecommerce/share-your-product-data-with-google |
| ai-search | Search Console has a "Search generative AI" control; Include is the default; Exclude is not a ranking signal; child properties inherit it; it takes days | official | https://support.google.com/webmasters/answer/16908024 |
| ai-search | To be a link in Google's AI features a page must be indexed, allowed a snippet, and included by that control | official | https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| ai-search | `OAI-SearchBot` is the ChatGPT search bot, apart from the training bot `GPTBot`; `ChatGPT-User` may not follow robots.txt | official | https://developers.openai.com/api/docs/bots |
| ai-search | `Claude-SearchBot` is apart from `ClaudeBot` | official | https://support.claude.com/en/articles/8896518 |
| ai-search | `PerplexityBot` is for search; `Perplexity-User` generally ignores robots.txt | official | https://docs.perplexity.ai/docs/resources/perplexity-crawlers |
| ai-search | `Google-Extended` controls training and use in other Google AI products such as the Gemini app; it does not control AI Overviews | official | https://developers.google.com/search/docs/fundamentals/gen-ai-controls |
| ai-search | `nosnippet`, `max-snippet` and `data-nosnippet` also limit what AI Overviews use, and change normal snippets | official | https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag |
| ai-search | The shared name `__usage_ai-training`: Google plans it for 2027 | official | https://developers.google.com/search/blog/2026/10/ai-training-control ; https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers |
| ai-search | Anthropic reads a shared training signal since 30 October 2026 (the page does not print the name) | official | https://support.claude.com/en/articles/8896518 |
| ai-search | OpenAI plans to use the shared signal "in the coming months" | official | https://openai.com/index/helping-websites-express-ai-training-preferences/ |
| ai-search | Microsoft honors the new preferences from 1 February 2027 | official | https://blogs.bing.com/search/2026/10/your-content-your-choice-clearer-preferences-for-training-and-grounding/ |
| ai-search | The script reads the shared name, and a `*` group does not set it | test | `test/bots-check.test.mjs` |
| ai-search | Cloudflare since 15 September 2026: "Block" for AI training also stops Googlebot, Bingbot and Applebot; "Disallow AI Training" keeps search | official | https://blog.cloudflare.com/accountable-mixed-use-ai-crawlers/ |
| ai-search | Cloudflare can put its own lines at the top of the live robots.txt | official | https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/ |
| ai-search | Cloudflare has three switches: Search, Training, Agent; the advised setting for sites with ads blocks agents on ad pages | official | https://www.cloudflare.com/press/press-releases/2026/cloudflare-helps-end-the-search-or-ai-training-tradeoff/ |
| ai-search | The script compares the live robots.txt with the file of the project | test | `test/bots-check.test.mjs` |
| ai-search | The large AI crawlers did not run JavaScript (Vercel and MERJ log study, December 2024) | study | https://vercel.com/blog/the-rise-of-the-ai-crawler |
| ai-search | Answer-time bots fetched no JavaScript files (13 sites, 30 days, 2026) | study | https://mishamanko.com/research/ai-fetchers-do-not-run-javascript |
| ai-search | Google Search ignores llms.txt | official | https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| ai-search | 97% of llms.txt files got no request in May 2026 (137,210 domains, Ahrefs, a tool seller) | study | https://ahrefs.com/blog/llmstxt-study/ |
| ai-search | The known "40% more visibility" is from a test system (GEO paper) | study | https://arxiv.org/abs/2311.09735 |
| ai-answers | Google counts manipulation of AI answers as spam | official | https://developers.google.com/search/docs/essentials/spam-policies |
| ai-search | Microsoft treats "Summarize with AI" links that write into an assistant's memory as an attack (31 companies found) | official | https://www.microsoft.com/en-us/security/blog/2026/02/10/ai-recommendation-poisoning/ |
| ai-search | Bing: from 1 February 2027 `ai-grounding:disallow` and `ai-training:disallow`, as meta tag or X-Robots-Tag. noarchive and nocache end on 1 March 2027, and for the whole site as soon as one new preference is found. The temporary grounding choice in Bing Webmaster Tools is only for sites that used them on 15 December 2026 and ends at the next reading or on 30 September 2027 | official | https://blogs.bing.com/search/2026/10/your-content-your-choice-clearer-preferences-for-training-and-grounding/ |
| ai-answers | AI answers change from run to run (2,961 runs, SparkToro) | study | https://sparktoro.com/blog/new-research-ais-are-highly-inconsistent-when-recommending-brands-or-products-marketers-should-take-care-when-tracking-ai-visibility/ |
| ai-search | Many requests that name themselves AI bots could not be verified (104 domains) | study | https://mishamanko.com/research/ai-fetchers-do-not-run-javascript |
| ai-answers | Search Console has a generative AI report with impressions and clicks; it lists no single queries | official | https://support.google.com/webmasters/answer/16984139 |
| ai-answers | Insights shows AI query groups and impression share: answers with a link to the property out of all, in five bands, above 100 impressions, rolled out step by step; reports also for YouTube, Instagram, TikTok and X | official | https://developers.google.com/search/blog/2026/12/search-generative-ai-insights |
| metrics | GA4 channel "AI Assistant" holds ChatGPT, Gemini, Copilot and others; AI Overviews and AI Mode count as Organic Search | official | https://support.google.com/analytics/answer/9756891 |
| ai-answers | Bing Webmaster Tools "AI Performance" shows citations and sample queries, no clicks (February 2026) | press | https://searchengineland.com/bing-webmaster-tools-ai-performance-report-468751 |
| metrics | Bing's citations cover Copilot, AI summaries in Bing and selected partners; "average cited pages" is the average number of unique pages a day | official | https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview |
| local | Google names relevance, distance and popularity (prominence) for local results | official | https://support.google.com/business/answer/7091 |
| local | A service area business hides its address; the area should be within about 2 hours of driving | official | https://support.google.com/business/answer/3038177 |
| local | Postboxes and rented addresses without operation there are not accepted | official | https://support.google.com/business/answer/3038177 |
| local | Practitioners: own profile when they face the public and can be reached there in the stated hours; the house has a separate one; only the practitioner's name; not one for each special field; alone under a brand one shared profile "brand: name" | official | https://support.google.com/business/answer/3038177 |
| local | The name is the real name as on the sign; extra words can get the profile suspended | official | https://support.google.com/business/answer/3038177 |
| local | No reward for a review, and no asking only happy customers | official | https://support.google.com/contributionpolicy/answer/7400114 |
| local | No pressure to review on the premises, no wished content, no staff quotas, no asking to name staff | official | https://support.google.com/contributionpolicy/answer/7400114 |
| local | Reviews with a conflict of interest (employment, family) are not allowed | official | https://support.google.com/contributionpolicy/answer/7400114 |
| local | USA: a rule bans fake reviews (FTC, 2024) | official | https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials |
| local | UK: fake reviews fall under consumer protection law (CMA guidance, 2025) | official | https://www.gov.uk/government/publications/fake-reviews |
| local | EU: Directive 2019/2161 covers fake consumer reviews | official | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32019L2161 |
| local | Being open at the time of the search ranks 5th of local factors (expert survey, opinion, Whitespark) | study | https://whitespark.ca/local-search-ranking-factors/ |
| local | The primary category is among the most important factors (same expert survey) | study | https://whitespark.ca/local-search-ranking-factors/ |
| links | Paid links need `rel="sponsored"` (or `nofollow`), user links `rel="ugc"` | official | https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links |
| links | Link spam includes paid links, link exchanges in excess, guest posts with keyword anchors, widely placed footer links | official | https://developers.google.com/search/docs/essentials/spam-policies |
| links | Ranking gains from spam links that an update removed cannot be won back | official | https://developers.google.com/search/docs/ranking/spam-updates |
| links | Disavow only with many bad links and a manual action or a likely one; remove first; `domain:` lines; not for Domain properties | official | https://support.google.com/webmasters/answer/2648487 |
| links | Referring domains and rank: weak connection of about 0.255 (1 million keywords, Ahrefs, 2025) | study | https://ahrefs.com/blog/links-matter-less-but-still-matter/ |
| links | Expired domain abuse is a named spam policy since March 2024 | official | https://developers.google.com/search/blog/2024/03/core-update-spam-policies |
| links | Google warns against seeking false mentions for AI answers | official | https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| links | Google does not use Domain Authority or other scores of tools | press | https://searchengineland.com/google-search-seo-tools-scores-430771 |
| links | In most cases Google judges links without a disavow file | official | https://support.google.com/webmasters/answer/2648487 |
| traffic | The script finds the day of a fall, names the part that fell, and calls an update a possible cause, not the cause | test | `test/traffic-check.test.mjs` |
| traffic | Impressions, CTR and position from 13 May 2025 to 27 April 2026 are wrong; clicks are not affected | official | https://support.google.com/webmasters/answer/6211453 |
| traffic | FAQ rich results ended on 7 May 2026; the generative AI report counted too little on 9 to 11 November 2026; from 5 December 2026 branded queries are sorted differently | official | https://support.google.com/webmasters/answer/6211453 |
| traffic | The December 2026 core update was announced on 24 November, started on 2 December and was complete on 18 December | official | https://status.search.google.com/incidents.json |
| traffic | 2026 updates: core 27 March to 8 April, 21 May to 2 June, 10 to 24 November, 2 to 18 December; spam 24 to 25 March, 24 to 26 June, 18 to 21 August, 24 September to 8 October, 8 to 9 December; Discover 5 to 27 February; next core announced for January 2027 | official | https://status.search.google.com/incidents.json |
| traffic | A start date named in the text beats the day of the announcement | test | `test/traffic-check.test.mjs` |
| traffic | Wait at least a full week after a core update; a drop from 2 to 4 needs no action; deleting is a last resort; recovery can take months | official | https://developers.google.com/search/docs/ranking/core-updates |
| traffic | Google takes feedback on a named core update (documented since November 2026) | official | https://developers.google.com/search/updates |
| traffic | Manual actions show in Search Console and can get a review | official | https://support.google.com/webmasters/answer/9044175 |
| metrics | Two separate lists cannot say which page showed for which query | test | `test/traffic-check.test.mjs` |
| traffic | The newest data can be preliminary and can change | official | https://support.google.com/webmasters/answer/7576553 |
| traffic | API dates are in Pacific time | official | https://developers.google.com/webmaster-tools/v1/searchanalytics/query |
| metrics | A key event counts each time ("once per event", recommended) or once in a session, and its mark never works backwards | official | https://support.google.com/analytics/answer/13366706, https://support.google.com/analytics/answer/13128484 |
| metrics | `sessionKeyEventRate` is the share of sessions in which any key event was triggered | official | https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema |
| metrics | API: up to 25,000 rows per call | official | https://developers.google.com/webmaster-tools/v1/searchanalytics/query |
| metrics | API: at most 50,000 rows per day and search type, sorted by clicks | official | https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data |
| metrics | Search Console holds 16 months | official | https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops |
| metrics | A daily bulk export to BigQuery can be set up | official | https://support.google.com/webmasters/answer/12918484 |
| traffic | An AI Overview cut organic outbound clicks by 39.8% (field experiment, 1,065 US users, 2026, not peer reviewed) | study | https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6513059 |
| traffic | Desktop position 1 click rate moved from 45.6% (February) to 14.6% (May 2026) in one public table | study | https://www.advancedwebranking.com/seo/organic-ctr |
| traffic | A split test needs about 1,000 organic visits a day on the tested part (SearchPilot rule of thumb) | study | https://www.searchpilot.com/resources/blog/before-you-begin-seo-testing |
| metrics | Rare queries are left out of the table, not out of the total | official | https://developers.google.com/search/blog/2022/10/performance-data-deep-dive |
| moves | Use 301 or 308; do not send many old addresses to one unfitting page | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| moves | A medium site takes a few weeks for most pages to move; larger sites longer | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| moves | Staff slides: a site move typically takes 1 to 3 months, slow cases 6 to 12 months or more | press | https://www.seroundtable.com/google-crawling-indexing-serving-data-42225.html |
| moves | 1,052 domain moves with a traffic drop of 60% or more: median 304 days to recover (SALT, 2026) | study | https://salt.agency/blog/27-of-domain-migrations-recover-in-90-days/ |
| moves | Googlebot follows up to 10 redirects; keep chains short | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| moves | Keep redirects at least 1 year, better for good | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| moves | Change of Address: for domain or subdomain moves, for every old variant including www; not for http to https, www only, or a folder | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes ; https://support.google.com/webmasters/answer/9370220 |
| moves | Ask the sites that link to you to write the new address, those with the most visits first | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| moves | Submit the new sitemap after the move (the old one shows the old addresses dropping) | official | https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes |
| moves | `--redirects` finds lost addresses, moves to the start page, wrong targets and temporary redirects | test | `test/site-crawl.test.mjs` |
| languages | .io, .ai, .co, .me, .tv and others count as neutral | official | https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites |
| languages | A country domain such as .de is a strong tie to that country | official | https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites |
| languages | Googlebot usually comes from the USA and sends no Accept-Language | official | https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites |
| languages | Each version lists itself and all others; pages that do not point to each other are ignored; full addresses | official | https://developers.google.com/search/docs/specialty/international/localized-versions |
| languages | Codes are a language, then an optional region; a region alone is not valid; zh-Hans and zh-Hant exist | official | https://developers.google.com/search/docs/specialty/international/localized-versions |
| languages | Google does not use hreflang or `lang` to find the language of a page | official | https://developers.google.com/search/docs/specialty/international/localized-versions |
| languages | The three methods (HTML, HTTP header, sitemap) are equal; using all three gives no benefit | official | https://developers.google.com/search/docs/specialty/international/localized-versions |
| languages | 67% of 374,756 domains with hreflang had at least one fault (Ahrefs, 2023) | study | https://ahrefs.com/blog/hreflang-study/ |
| languages | Mass translation with little value is scaled content abuse | official | https://developers.google.com/search/docs/essentials/spam-policies |
| languages | A partner without a link back is found | test | `test/page-check.test.mjs` |
| languages | The crawl lists "hreflang without a way back" | test | `test/site-crawl.test.mjs` |
| nextjs | Next.js 16.5.3 is the latest version at the check | official | https://registry.npmjs.org/next/latest |
| nextjs | Since 16, params and the sitemap id are only promises (params were async from 15) | official | https://nextjs.org/docs/app/guides/upgrading/version-16 |
| nextjs | `middleware` is renamed to `proxy` in 16 | official | https://nextjs.org/docs/app/api-reference/file-conventions/proxy |
| nextjs | Once streaming starts the status is 200; loading.js or Suspense starts it | official | https://nextjs.org/docs/app/api-reference/file-conventions/loading |
| nextjs | After streaming, `notFound()` adds noindex and keeps 200 | official | https://nextjs.org/docs/app/api-reference/functions/not-found |
| nextjs | While streaming, `redirect()` becomes a meta tag | official | https://nextjs.org/docs/app/api-reference/functions/redirect |
| nextjs | Metadata is merged shallowly: a nested object such as openGraph or robots replaces the parent's; segments without their own inherit | official | https://nextjs.org/docs/app/api-reference/functions/generate-metadata |
| nextjs | `title.template` applies to child segments, not to the segment that defines it | official | https://nextjs.org/docs/app/api-reference/functions/generate-metadata |
| nextjs | Streamed metadata of dynamic pages goes into the body; Next.js says Googlebot reads it | official | https://nextjs.org/docs/app/api-reference/functions/generate-metadata |
| nextjs | Googlebot is not on the list of HTML-limited bots; Bingbot is | official | https://raw.githubusercontent.com/vercel/next.js/canary/packages/next/src/shared/lib/router/utils/html-bots.ts |
| nextjs | Google accepts a canonical only in the head | official | https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls |
| nextjs | React issue 38164 (open): tags sent after the shell stay in the body | press | https://github.com/react/react/issues/38164 |
| nextjs | `sitemap.ts` writes addresses into XML without escaping | official | https://raw.githubusercontent.com/vercel/next.js/canary/packages/next/src/build/webpack/loaders/metadata/resolve-route-data.ts |
| nextjs | A bare `&` breaks a sitemap file | test | `test/read.test.mjs` |
| nextjs | `generateSitemaps` makes `/.../sitemap/[id].xml`; in 16 the id is a promise of a string | official | https://nextjs.org/docs/app/api-reference/functions/generate-sitemaps |
| nextjs | Google uses `lastmod` only when it is accurate | official | https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap |
| nextjs | The sitemap file is cached by default unless it reads request data or config says so | official | https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap |
| nextjs | A proxy without `matcher` runs on every request, also public files | official | https://nextjs.org/docs/app/api-reference/file-conventions/proxy |
| nextjs | Client components are prerendered; `ssr: false` parts and parts that render only after a click are not in the server HTML | official | https://nextjs.org/docs/app/guides/lazy-loading |
| nextjs | `redirect()` sends 307, `permanentRedirect()` 308 | official | https://nextjs.org/docs/app/api-reference/functions/redirect |
| nextjs | Use a plain script tag for JSON-LD, not next/script | official | https://nextjs.org/docs/app/guides/json-ld |
| nextjs | Pages Router: `getStaticProps` returns `notFound` or `redirect` | official | https://nextjs.org/docs/pages/api-reference/functions/get-static-props |
| frameworks | React Router can prerender with `ssr: false` and `prerender`; other paths get a fallback file | official | https://raw.githubusercontent.com/remix-run/react-router/main/docs/how-to/pre-rendering.md |
| frameworks | Cloudflare Pages with no top-level 404.html answers unknown addresses with the root index.html | official | https://developers.cloudflare.com/pages/configuration/serving-pages/ |
| frameworks | Vercel adds noindex to preview and old deployment addresses, not to the default project domain and not to your own domain on a branch | official | https://vercel.com/docs/headers/response-headers |
| frameworks | Netlify adds noindex to Deploy Previews and older branch deploys, not to the newest branch deploy | official | https://docs.netlify.com/deploy/deploy-overview/ |
| frameworks | Astro 7 uses JSX white space rules by default (`compressHTML`) | official | https://docs.astro.build/en/guides/upgrade-to/v7/ |
| frameworks | `@astrojs/sitemap` needs `site`, writes sitemap-index.xml, and cannot list dynamic routes in SSR mode | official | https://docs.astro.build/en/guides/integrations-guide/sitemap/ |
| frameworks | Astro: set `Astro.response.status = 404` or rewrite for a missing item | official | https://docs.astro.build/en/guides/on-demand-rendering/ |
| frameworks | Astro redirects in a static build are meta refresh pages unless an adapter writes host rules | official | https://docs.astro.build/en/guides/routing/ |
| frameworks | Nuxt SEO: a staging site needs `NUXT_SITE_ENV=staging`; the default is production | official | https://nuxtseo.com/docs/robots/guides/disable-indexing |
| frameworks | Nuxt: `createError` with status 404 for missing data | official | https://nuxt.com/docs/4.x/getting-started/error-handling |
| frameworks | Nitro `routeRules.redirect` sends 307 by default | official | https://nitro.build/docs/routing |
| frameworks | SvelteKit 3: without `paths.origin`, prerendered `url.origin` is `http://sveltekit-prerender` | official | https://raw.githubusercontent.com/sveltejs/kit/main/packages/kit/src/exports/vite/public.d.ts |
| frameworks | SvelteKit 2: the setting is `prerender.origin`, same default | official | https://raw.githubusercontent.com/sveltejs/kit/version-2/packages/kit/types/index.d.ts |
| frameworks | React Router `meta` of the deepest route replaces the parents' list | official | https://raw.githubusercontent.com/remix-run/react-router/main/docs/how-to/meta.md |
| frameworks | React places every `title` in the head (two titles are not merged); a title needs one single string as child | official | https://react.dev/reference/react-dom/components/title |
| frameworks | TanStack Start removes only identical link tags | official | https://raw.githubusercontent.com/TanStack/router/main/packages/router-core/src/manifest.ts |
| frameworks | React Router: `throw data(..., { status: 404 })` in the loader | official | https://raw.githubusercontent.com/remix-run/react-router/main/docs/how-to/status.md |
| frameworks | Angular 22: an unknown Host answers 400; before, it fell back to client rendering | official | https://raw.githubusercontent.com/angular/angular-cli/main/CHANGELOG.md |
| frameworks | Angular server routes can set a status | official | https://angular.dev/guide/ssr |
| frameworks | Hugo aliases are meta refresh pages with a canonical | official | https://gohugo.io/content-management/urls/ |
| frameworks | Gatsby redirects need an adapter or plugin and are temporary unless `isPermanent` | official | https://www.gatsbyjs.com/docs/reference/config-files/actions/ |
| frameworks | Netlify: a rewrite of all addresses to `index.html` with status 200 | official | https://docs.netlify.com/routing/redirects/rewrites-proxies/ |
| frameworks | Vercel: a rewrite of all addresses to `/index.html` | official | https://vercel.com/docs/frameworks/frontend/vite |
| frameworks | Cloudflare Pages without a top-level `404.html` answers every address with `index.html` | official | https://developers.cloudflare.com/pages/configuration/serving-pages/ |
| frameworks | The `pages.dev` address stays open beside the own domain | official | https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/ |
| frameworks | GitHub Pages answers a missing address with 404 and shows `404.html` | official | https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site |
| platforms | Shopify stores answer with the header `powered-by: Shopify` | official | https://shopify.supply/ |
| platforms | Webflow pages carry `data-wf-site` (seen on the maker's page) | official | https://webflow.com/ |
| platforms | Wix pages answer with `x-wix-request-id` (seen on a Wix site) | official | https://www.wix.com/demone2/nicol-rider |
| platforms | Squarespace pages load from static1.squarespace.com (seen on the maker's page) | official | https://www.squarespace.com/ |
| platforms | Framer pages load from framerusercontent.com (seen on the maker's page) | official | https://www.framer.com/ |
| platforms | Ghost pages name Ghost as generator (seen on the maker's page) | official | https://ghost.org/changelog/ |
| platforms | WordPress: a site set to discourage search engines gets noindex | official | https://raw.githubusercontent.com/WordPress/WordPress/master/wp-includes/robots-template.php |
| platforms | WordPress: the same setting switches the core sitemap off | official | https://raw.githubusercontent.com/WordPress/WordPress/master/wp-includes/sitemaps/class-wp-sitemaps.php |
| platforms | WordPress core sitemaps include author archives | official | https://make.wordpress.org/core/2020/07/22/new-xml-sitemaps-functionality-in-wordpress-5-5/ |
| platforms | WordPress 6.4: attachment pages are off for new installs only | official | https://make.wordpress.org/core/2023/10/16/changes-to-attachment-pages/ |
| platforms | Yoast SEO serves its sitemap index at /sitemap_index.xml (seen on the maker's site) | official | https://yoast.com/sitemap_index.xml |
| platforms | Shopify: a new store starts in private mode; make it public on the Online Store page, more settings under Preferences | official | https://help.shopify.com/en/manual/online-store/themes/password-page |
| platforms | Shopify `within: collection` makes a second address for a product | official | https://shopify.dev/docs/api/liquid/filters/within |
| platforms | Shopify Markets adds hreflang by itself | official | https://shopify.dev/docs/storefronts/themes/seo/hreflang |
| platforms | Shopify `robots.txt.liquid` replaces the default; extend the default groups | official | https://shopify.dev/docs/storefronts/themes/seo/robots-txt |
| platforms | Shopify serves /agents.md, mirrored by /llms.txt (May 2026) | official | https://shopify.dev/changelog/posts/customize-llmstxt-llms-fulltxt-and-agentsmd |
| platforms | Shopify has URL redirects for changed addresses | official | https://help.shopify.com/en/manual/online-store/menus-and-links/url-redirect |
| platforms | Webflow: global canonical setting; turning off indexing of webflow.io needs a paid plan | official | https://help.webflow.com/hc/en-us/articles/33961263684115 ; https://help.webflow.com/hc/en-us/articles/33961368603539 |
| platforms | Webflow: a page blocked by robots.txt stays in the sitemap until its own switch is off | official | https://help.webflow.com/hc/en-us/articles/33961368603539 |
| platforms | Wix: URL prefixes of product and blog pages can be changed | official | https://support.wix.com/en/article/customizing-your-pages-url-structure-in-seo-settings |
| platforms | Squarespace: the robots.txt file cannot be edited | official | https://support.squarespace.com/hc/en-us/articles/206543207 |
| platforms | Squarespace: the box that blocks AI crawlers also lists DuckAssistBot and YouBot | official | https://support.squarespace.com/hc/en-us/articles/360022347072 |
| platforms | Squarespace URL mappings work only when the old page is deleted, disabled or has a new address | official | https://support.squarespace.com/hc/en-us/articles/205815308 |
| platforms | Framer: a canonical URL can be set for a site behind a proxy | official | https://www.framer.com/help/articles/setting-up-a-custom-canonical-url-in-framer/ |
| platforms | Ghost creates the sitemap, canonical tags and structured data by itself | official | https://ghost.org/help/seo/ |
| platforms | Shopify: `/products/`, `/collections/`, `/pages/` cannot be changed | press | https://community.shopify.com/t/url-structure/402527 |
| platforms | Framer: an own robots.txt needs the Pro or Enterprise plan | official | https://www.framer.com/help/articles/how-can-i-access-the-robots-txt-file/ |
| local | Google picks the way of verification, names telephone, email, video, live call and mail, and reviews in up to 5 business days | official | https://support.google.com/business/answer/7107242 |
| local | The verification video: one take, 30 seconds or more, on a phone in the profile; street signs, tools, something only the owner can do or show; no faces of others | official | https://support.google.com/business/answer/14271705 |
| local | A suspended profile: correct it, then an appeal that can be sent only once; after a refusal an additional review with new evidence is possible; no second profile | official | https://support.google.com/business/answer/4569145 |
| local | Up to 20 service areas by town or postcode, no radius; the address is removed when customers are not served there | official | https://support.google.com/business/answer/9157481 |
| markup | Types that can have review stars: book, course list, event, film, product, recipe, software app, local business and organization only about others | official | https://developers.google.com/search/docs/appearance/structured-data/review-snippet |
| markup | Free product listings: a switch and "Needs attention" in Merchant Center; shipping costs are required in many countries, India, the USA and most of the EU among them; no promise that a product is shown | official | https://support.google.com/merchants/answer/9199328 |
| indexing | White space before `<?xml` does not stop Google from reading a sitemap; RSS 2.0 and Atom 1.0 count as a sitemap | official | https://support.google.com/webmasters/answer/7451001 ; https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap |
| indexing | An empty sitemap is allowed: a news sitemap can have no entries for days | official | https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap |
| languages | A canonical should name a page in the same language when hreflang is used, or the best substitute if there is none | official | https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls |
| traffic | The API and the exports leave out days without data | official | https://developers.google.com/webmaster-tools/v1/searchanalytics/query |
| traffic | The script finds a fall of 50% that is nine days old in 99% of series with 10% noise, and shows a false step in at most 1 of 400 series without a change | test | `test/traffic-check.test.mjs`, and a run with 400 random series for each noise level, 24 December 2026 |
| metrics | Search Console: a Domain property holds all protocols and subdomains and is proven only by DNS; a URL prefix holds only addresses that begin with it; data begins a few days after the property was added | official | https://support.google.com/webmasters/answer/34592 , https://support.google.com/webmasters/answer/9008080 |
| metrics | Clicks, impressions and position: how they are counted. Places 2, 4 and 6 for one query count as 2 for the property; position only when seen; all links of one AI Overview have the position of the block | official | https://support.google.com/webmasters/answer/7042828 |
| metrics | The chart and the tables of queries count by property, the table of pages counts by page | official | https://support.google.com/webmasters/answer/17011364 |
| metrics | Hidden queries count in the totals and drop out as soon as a query filter is on; `~` and `-` become 0 in the file | official | https://support.google.com/webmasters/answer/17010575 |
| metrics | Search Console has countries but no cities; the type "Web multimodal" (Lens, Circle to Search) has no queries | official | https://support.google.com/webmasters/answer/17011259 ; https://developers.google.com/search/blog/2026/09/web-multimodal-in-sc |
| metrics | About half of all clicks have no query: 46.77% in April 2025 (887,534 properties, 22 billion clicks, Ahrefs, a tool seller) | study | https://ahrefs.com/blog/gsc-anonymized-queries/ |
| metrics | The API returns rows sorted by clicks, 1,000 if nothing is said, at most 25,000; `startRow` reads the next ones; `scope: "generativeAi"` holds data from 18 May 2026 | official | https://developers.google.com/webmaster-tools/v1/searchanalytics/query |
| metrics | A cut list flatters the click rate: 0.95% in the cut list, 0.09% in the full one (one real site with 550,000 impressions, December 2026) | test | Own reading of a real property, and `test/queries-check.test.mjs` |
| metrics | The branded filter is made by AI, only for sites with enough volume; on 5 December 2026 the sorting changed | official | https://developers.google.com/search/blog/2025/11/search-console-branded-filter ; https://support.google.com/webmasters/answer/6211453 |
| metrics | Addresses with `#` in the table of pages are jump links in the results (John Mueller of Google) | press | https://www.seroundtable.com/pounds-in-google-search-console-reports-37583.html |
| metrics | BigQuery: mean position = `SUM(sum_position)/SUM(impressions) + 1` by address, `sum_top_position` by site | official | https://support.google.com/webmasters/answer/12917991 |
| metrics | GA4: a session gets the last source that was not direct, up to 90 days back | official | https://support.google.com/analytics/answer/9191807 ; https://support.google.com/analytics/answer/10596866 |
| metrics | GA4 channel rules use source, medium and campaign; what fits no rule is "Unassigned" | official | https://support.google.com/analytics/answer/9756891 |
| metrics | The channel "AI Assistant" was added on 13 May 2026 | official | https://support.google.com/analytics/answer/9164320 |
| metrics | A key event is any event that somebody marked | official | https://support.google.com/analytics/answer/13128484 |
| metrics | The retention setting (2 or 14 months) does not touch the standard reports, only Explorations and funnels | official | https://support.google.com/analytics/answer/7667196 |
| metrics | Google names causes for the gap between clicks and sessions and gives no normal size | official | https://developers.google.com/search/docs/monitor-debug/google-analytics-search-console |
| metrics | Bing Webmaster Tools shows 24 months | press | https://ppc.land/microsoft-expands-bing-webmaster-tools-data-capabilities-to-24-months/ |
| metrics | The rule for small numbers, the parts brand, other and unknown, and the range for a better place | test | `test/queries-check.test.mjs` |
| metrics | Faults in GA4 set-up: steps marked as results, links without a usable medium, several host names | test | `test/analytics-check.test.mjs` |
| ai-answers | AI Overviews and AI Mode use the normal index and ranking and run related searches; Business Profile and Merchant Center are named for local and shop questions | official | https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| ai-answers | ChatGPT search uses partners and the place of the user | official | https://help.openai.com/en/articles/9237897 |
| ai-answers | ChatGPT Business Hub: shops, offices and online businesses can claim a profile | official | https://help.openai.com/en/articles/20001635 |
| ai-answers | ChatGPT reads a product feed | official | https://developers.openai.com/commerce/specs/file-upload/products |
| ai-answers | Claude uses search partners besides its own bots, and names `noindex` as the way to keep content out | official | https://support.claude.com/en/articles/7996906 |
| ai-answers | In a replay of commercial questions through the API, 97% of the pages that ChatGPT fetched were not in Google's first 50, 99% not in Bing's first 30, 51% came from sites that Google ranks (paper with 158,099 answers in all, authors run a monitoring platform). FAQ boxes, summaries and schema had no effect inside one site; title and paragraph that fit the question did | study | https://arxiv.org/abs/2610.15033 |
| ai-answers | Schema did not bring more citations (1,885 pages, about 4,000 for comparison, Ahrefs, a tool seller) | study | https://ahrefs.com/blog/schema-ai-citations/ |
| ai-answers | In a laboratory the place in the list, the fit, a price in the text and a recent date helped (252,000 trials, 6 models) | study | https://arxiv.org/abs/2605.25517 |
| ai-answers | The first name of a list changes in about a third of the repeats (60,000 answers) | study | https://arxiv.org/abs/2611.30819 |
| ai-answers | 93 answers before and after are needed to prove 30% against 50%; 3 of 10 to 5 of 10 is chance | test | `test/answers-check.test.mjs`, and the usual formula for two shares (5% error, 80% power) |
| ai-answers | Google and the API of OpenAI together found about a quarter of the addresses that ChatGPT cited to its users | study | https://arxiv.org/abs/2610.15382 |
| ai-answers | The place that is declared changes the sources (31,200 answers) | study | https://arxiv.org/abs/2610.24081 |
| ai-answers | News questions in Hindi were answered worst, often from English sources (six chatbots, 2,100 questions) | study | https://arxiv.org/abs/2605.22785 |
| ai-answers | Reddit fell from about 20% of ChatGPT's answers to 3% in August 2026 (Writesonic, a tool seller) | study | https://writesonic.com/blog/ai-citation-sources-shifted |
| ai-answers | Inauthentic mentions are not as helpful as they seem; llms.txt is ignored | official | https://developers.google.com/search/docs/fundamentals/ai-optimization-guide |
| ai-answers | Own list with yourself on place 1: from about 4% to 7% recommended, 63.9% of the answers did not adopt the order (Scrunch, a tool seller) | study | https://scrunch.com/blog/what-happens-when-you-crown-yourself-number-1-listicles-impact-on-ai-answers |
| ai-answers | After a recommendation by an assistant, searches for the name rose by 4.3 points (click panel, no experiment) | study | https://arxiv.org/abs/2606.10907 |
| ai-answers | Merchant Center shows the share in AI answers in Australia, Canada, India, New Zealand and the USA | official | https://blog.google/products-and-platforms/products/shopping/google-shopping-updates-holiday-shopping/ |
| ai-answers | "Favorites" took the place of "Preferred Sources"; only domains and subdomains | official | https://developers.google.com/search/docs/appearance/preferred-sources |
| ai-answers | Perplexity: the flag below an answer reports a mistake | official | https://www.perplexity.ai/help-center/en/articles/10354902-how-can-i-report-incorrect-or-inaccurate-answers |
| ai-answers | ChatGPT's browser signs its visits and firewalls can verify that; it pays in the normal checkout of the shop | official | https://developers.openai.com/commerce/agent-access ; https://developers.openai.com/commerce/guides/accept-payments |
| ai-answers | The script gives the true range of a share and compares by question | test | `test/answers-check.test.mjs` |
| places | India, doctors: guidelines of 6 October 2026 on soliciting, superlatives, praise by patients, fees for leads, steered reviews and rankings; talks, leaflets and plain facts are allowed (points 8.1 to 8.3) | official | National Medical Commission: https://www.nmc.org.in |
| places | India, lawyers: rule 36 forbids advertising; the Madras High Court ordered on 3 July 2024 (W.P. 31281/2019) that such entries on Justdial, Sulekha and Quikr are taken down | official | https://livelaw.in/pdf_upload/press-release-dated-08072024-548486.pdf |
| places | India, chartered accountants: a new code from 1 April 2026 | official | https://www.icai.org/post/prc-icai-press-release-12-12-2025 |
| places | G2 bought Capterra, Software Advice and GetApp in 2026; one set of rules; paid thanks are marked | official | https://company.g2.com/news/g2-acquires-capterra-software-advice-getapp ; https://legal.g2.com/community-guidelines |
| places | Yelp forbids asking for reviews | official | https://www.yelp-support.com/article/Don-t-Ask-for-Reviews |
| places | Kind of link in public entries on 24 December 2026: `nofollow` on GitHub, PyPI, Hugging Face, Wikipedia, WordPress.org, SaaSHub; plain on Docker Hub and dev.to profiles; none on two IndiaMART profiles; `ugc` on Product Hunt (archive copy of 21 December) | test | One public page each, read with a script. One page is one sample |
| places | Google News takes sites without a form | official | https://support.google.com/news/publisher-center/answer/9607025 |
| places | Free listings in Merchant Center | official | https://support.google.com/merchants/answer/9199328 |
| places | Free booking links for hotels | official | https://support.google.com/hotelprices/answer/10472393 |
| places | Show HN is for things that people can try | official | https://news.ycombinator.com/showhn.html |
| places | Wikipedia needs independent, thorough coverage; editing about yourself is strongly discouraged; paid editing must be disclosed | official | https://en.wikipedia.org/wiki/Wikipedia:Notability_(organizations_and_companies) ; https://en.wikipedia.org/wiki/Wikipedia:Conflict_of_interest |
| places | Low-quality directory and bookmark links, and footer links across many sites, are link spam | official | https://developers.google.com/search/docs/essentials/spam-policies |
| places | The list "Links" in Search Console is a sample | official | https://support.google.com/webmasters/answer/9049606 |
| places | Moz: 10 free questions a month | official | https://moz.com/link-explorer |
| places | India AICTE internship portal | official | https://internship.aicte-india.org/ |
| offline | Local help of Google names links and reviews for prominence, and no longer the offline world (the old sentence stood there on 3 June 2025, web.archive.org) | official | https://support.google.com/business/answer/7091 |
| offline | TV and searches for the name: 0.17 (US financial brands) and 0.09 (US pickup brands), so 10% more TV brings about 1 to 2% more | study | https://doi.org/10.1287/mnsc.2013.1741 ; https://doi.org/10.1177/0022242919847192 |
| offline | GA4: medium `banner` is Display, `mobile` or an end in `push` is Mobile Push, campaign names with `shop` can be Organic Shopping, `qr`, `print` and `flyer` fit no rule | official | https://support.google.com/analytics/answer/9756891 |
| offline | goo.gl: links without use were switched off after 25 August 2025 | official | https://blog.google/innovation-and-ai/technology/developers-tools/googl-link-shortening-update/ |
| offline | 301 is permanent, 302 temporary | official | https://developers.google.com/search/docs/crawling-indexing/301-redirects |
| offline | Reviews: no reward, no pressure on the premises; Google offers a link and a QR code | official | https://support.google.com/contributionpolicy/answer/7400114 ; https://support.google.com/business/answer/16816815 |
| offline | India: links in SMS must be whitelisted since 1 October 2024 | official | https://www.trai.gov.in/sites/default/files/2024-10/PR_No.67of2024.pdf |
| offline | Profile name: one script also when the sign has two, no slogan; one main number, up to two more | official | https://support.google.com/business/answer/3038177 ; https://support.google.com/business/answer/16750496 |
| offline | Google Trends shows 0 for rare terms and goes down to cities | official | https://support.google.com/trends/answer/4365533 |
| offline | QR code: a border of 4 squares on all sides; at level M version 3 (29 x 29) holds 42 characters | official | https://www.qrcode.com/en/howto/code.html ; https://www.qrcode.com/en/about/version.html |
| offline | The checks of a printed address: kind of redirect, marks that get lost, length, channel in GA4 | test | `test/link-check.test.mjs` |
| links | Automated queries to Google are against its rules | official | https://developers.google.com/search/docs/essentials/spam-policies |
| links | UK: sole traders and some partnerships count as individuals for marketing mails | official | https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/ |
| links | USA: CAN-SPAM has no exception for mails between firms; true sender and subject, postal address, a way out that works within 10 working days | official | https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business |
| links | EU: consent before mails to natural persons; for legal persons each country decides | official | https://eur-lex.europa.eu/eli/dir/2002/58/2009-12-19/eng |
| links | HARO, Source of Sources and SourceBottle are free; Qwoted and Featured have a small free plan | official | https://www.helpareporter.com ; https://sourceofsources.com ; https://www.sourcebottle.com ; https://www.qwoted.com ; https://featured.com |
| links | Hacker News: no texts written by AI | official | https://news.ycombinator.com/newsguidelines.html |
| links | Stack Overflow: say that you belong to the product | official | https://stackoverflow.com/help/promotion |
| links | The script finds dead pages, lost links, `rel`, noindex and bad neighbors | test | `test/link-check.test.mjs` |
| ai-search | Search partners of Claude can bring a page that its bots may not read; `noindex` is the way that Anthropic names | official | https://support.claude.com/en/articles/7996906 |
| ai-search | Googlebot has names under googlebot.com; googleusercontent.com also belongs to every rented machine of Google Cloud | official, test | https://developers.google.com/crawling/docs/crawlers-fetchers/verify-google-requests, `test/log-check.test.mjs` |
| ai-search | The script tells real bots from false ones by the published addresses and by the name of the host in both directions | test | `test/log-check.test.mjs` |
| metrics | GA4: marks on links inside the site do not change the source of the session, only the credit for events | official | https://support.google.com/analytics/answer/11242841 |
| metrics | GA4: an active data filter drops data for good; a filter can run as a test | official | https://support.google.com/analytics/answer/10104470 |
| metrics | GA4: the report "Generative AI" (10 December 2026) shows impressions, clicks and click rate from AI answers of Google; its numbers do not join with sessions, users or key events | official | https://support.google.com/analytics/answer/9164320, https://support.google.com/analytics/answer/19061024 |
| metrics | A filter for seven words and more shows mostly long names and pasted text, 1.5% of the impressions of one site in 90 days | test | one real site, 25 December 2026 |
| links | A new disavow file replaces the old one | official | https://support.google.com/webmasters/answer/2648487 |
| places | India, real estate: adverts of a promoter name the registration number and the address of the authority (RERA, section 11(2)) | official | https://www.indiacode.nic.in/bitstream/123456789/2158/1/A2016-16.pdf |
| places | Google profile: no single houses for sale or rent, the office of the agency can have one | official | https://support.google.com/business/answer/13763036 |
| places | Event markup needs an address of its own for each event | official | https://developers.google.com/search/docs/appearance/structured-data/event |
| offline | 301 may be kept by the browser | official | https://www.rfc-editor.org/rfc/rfc9110.html#section-15.4.2 |
