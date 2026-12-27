# News

Read with `common.md` and `live-data.md`.

## Purpose

Show recent news about the stocks I hold, with a rough idea of whether each story is positive or negative.

## Requirements

- **NEWS-1** Show recent stories for holdings I own, newest first, with headline, source, time and the holdings mentioned.
- **NEWS-2** Mark each story positive, neutral or negative, worked out on this computer.
- **NEWS-3** Search stories, and filter by holding, portfolio, market and marking.
- **NEWS-4** Selecting a story opens the original in a new tab.
- **NEWS-5** Leave out stories that don't mention the holding.
- **NEWS-6** Say that the marking is a rough guide.

## Design

### Screen

```text
News       Search [.........]  Market [All]  Portfolio [All]  Marking [All]

Today
  Reliance joins ONGC and Repsol in deal to boost Venezuelan oil output
  Source, 2 hours ago      RELIANCE  ONGC                      Positive
Yesterday
  ...
Marked by a simple word score. Read the story before acting on it.
```

Positive uses `#04795B`, neutral `#4A6B78` and negative `#C01F48`, each with an icon and word.

### Matching

- A story is kept if its headline or summary contains the holding's name, short name or symbol as a whole word.
- Symbols of one or two letters are ignored, since they match ordinary words. The name must appear instead.
- The short name, such as "Reliance", is suggested when a holding is added and can be edited.
- The same story found for several holdings is saved once and linked to each. Stories are compared by web address.

### Marking

- `vaderSentiment` scores the headline and summary together, from -1 to 1.
- 0.05 and above is positive, -0.05 and below is negative, and anything between is neutral.
- It was last released in 2020 and is a general word list, so a small file of finance words is added, such as "beats", "upgrade", "downgrade", "misses" and "recall".
- Scoring runs once, when the story is saved. It is replaceable, so AI scoring could be added in a later phase.

### Data and API

- `news`: web address, headline, summary, source, time published, score, marking.
- `news_holding`: story and holding.
- Stories are deleted after 90 days.
- `GET /api/news` takes search, holding, portfolio, market, marking and page.

## Edge cases

- **No stories for a holding**: "No recent news found for ITC". This is common for Indian stocks.
- **Offline**: saved stories show, and a note says that opening one needs internet.
- Only web addresses starting with `http` or `https` are saved, and headlines are shown as plain text.
- Stories for a holding with no shares left are hidden.

## Done when

- A story about another company supplied for TCS is left out, and one naming TCS is kept.
- 20 real headlines have been read by a person and compared with their marking, and the result noted in `docs/STATUS.md`.
- Every filter works together with search.
