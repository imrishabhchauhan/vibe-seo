# Evals

Small public cases for `claude plugin eval`. Each one runs with and without the skill and shows the difference.

```bash
claude plugin eval . --runs 5 --no-publish
```

They are small examples and not the test of 50 jobs in the [README](../README.md#does-it-help): those jobs stay private, because a model that has read them would only repeat the answers.

They cost usage of your own account, about $4 for all four. A case belongs here when a strong model without the skill gets it wrong at least once, or when it shows that the skill does no harm.

## Last result

24 December 2026, Claude Opus 5.6, 5 runs each way. The score goes from 0 to 1.

| Case                    | Without | With |
| ----------------------- | ------- | ---- |
| canonical-in-the-layout | 0.67    | 1.00 |
| favicon-svg             | 0.00    | 1.00 |
| nothing-is-wrong        | 1.00    | 1.00 |
| leaves-an-ad-alone      | 1.00    | 1.00 |

- `canonical-in-the-layout`: the layout has the canonical `/`, so every page without its own tells Google that it is a copy of the home page. Without the skill, Opus gave the new page its own canonical and mostly warned about the other pages. In four of five runs it did not say how to repair the layout.
- `favicon-svg`: without the skill, all five answers said that Google accepts SVG. [Google's list](https://developers.google.com/search/docs/appearance/favicon-in-search) has BMP, GIF, ICO, PNG, JPEG, PPM and TIFF.
- The two cases with 1.00 on both sides check that the skill does no harm: it does not invent work on a healthy page, and it stays out of a text for a paid ad.

We changed the rules of the judge for the first two cases after we read the answers. For `favicon-svg` it had marked a right answer as wrong. For `canonical-in-the-layout` it gave 0.00 without the skill, which was too hard, so now each of the three points counts alone. After that we ran both cases again in full.

We tried one more case, an update of Google that ran after a fall in traffic. Opus did well without the skill in all three runs, so we did not keep it.
