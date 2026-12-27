# Audit

Read with `common.md`. Other sections create entries through the shared audit service, so recording is built first and this screen later.

## Purpose

See everything that has been done in the app, and note things to follow up.

## Requirements

- **AUD-1** Every add, edit, delete, move, import, reset and automatic dividend or split creates an entry.
- **AUD-2** An entry has a time, type, related holding if there is one, and a description a person can understand.
- **AUD-3** Automatic entries can't be edited or deleted, in the app or through the API.
- **AUD-4** I can add my own notes, with an optional holding, follow-up date and done mark. Notes can be edited and deleted.
- **AUD-5** Search, sort, and filter by type, holding, dates and open follow-ups.
- **AUD-6** "Follow up" on an automatic entry creates a note linked to it, so the original stays unchanged.
- **AUD-7** Entries stay after the record they describe is deleted.

## Design

### Screen

```text
Audit                                                     [Add note]
[ All | Follow-ups (3) ]  Search [......]  Type [All]  Dates [Last 30 days]

When              Type       Holding   What happened
27 Dec, 10:42     Holding    AAPL      Bought 10 shares at $345.67
27 Dec, 10:40     Portfolio  ITC       Moved from India Core to Dividend Income
26 Dec, 18:05     Goal                 Changed Mortgage Backup rate from 12% to 14%
26 Dec, 09:00     Note       TCS       Check dividend against broker   Due 2 Jan [ ]
```

Overdue follow-ups have an alert label. The Audit link in the navigation shows how many are due.

### Types

| Type | Covers |
|---|---|
| Portfolio | Portfolios, and moving holdings |
| Goal | Goals, assigned shares and reinvest settings |
| Holding | Holdings, transactions, dividends, splits and manual prices |
| Note | Entries I write |
| System | Imports, resets and failed updates |

Note and System are additions to the three types in the intent.

### Rules

- An entry is saved together with the change it describes. If one fails, neither is saved.
- An edit lists each changed field with its old and new value.
- The holding's symbol is stored as text as well as a link, so it can still be read after a delete.
- An import creates one entry with its counts, and each transaction keeps its import source.
- A reset replaces the log along with the rest of the data. The old log is in the backup, and the new one starts with an entry naming the backup file.

### API

| Route | Purpose |
|---|---|
| `GET /api/audit` | List with search and filters |
| `/api/audit/notes` | Add, edit, delete |

There is no route that changes an automatic entry.

## Edge cases

- Saving a form with no changes creates no entry.
- Opening the app with thousands of entries stays fast: the backend searches and sends 50 at a time.

## Done when

- Each action in AUD-1 has been done in the browser and its entry read.
- Trying to edit or delete an automatic entry through the API is refused.
- A deleted holding's history can still be found by its symbol.
