# Season trends update checklist

A "season trends update" means ALL of the applicable steps below, across BOTH
published sites, in one session. Do not stop at whichever step the request
happened to mention — check every line and report every line (see bottom).
This file exists because past sessions only ran the MHR refresh three times
in a row (Dec 9, 16, 30) and silently left the OWHA standings refresh stale
since Dec 9.

## 1. Regenerate data (only for sources with new input)

| Source | Needs from James | Command | Produces |
|---|---|---|---|
| MyHockeyRankings | fresh `ranks.txt`, `ids.txt`, `games.txt` extracts from the MHR pages | `python3 tools/mhr_build.py <in_dir> <out_dir> <season_start_year>` | `mhr.csv`, `mhr_games.csv` |
| OWHA standings/schedule | fresh `st.txt`, `games.txt` extracts from the OWHA standings page | `python3 tools/owha_build.py <in_dir> <out_dir>` | `standings.csv`, `owha_games.csv` |
| Per-game Ravens stats | InStat export(s) for each newly completed game | manual edit (no build script) of `raw.games` (and `raw.splits` in RavensU18AA) | updated game log / splits |

Before claiming this step is "not needed," check: has a game been played, or
has the OWHA/MHR source page likely changed, since the last commit touching
that data? If unsure, ask James rather than assuming nothing changed.

## 2. Patch + publish — U18AA-Coaches (password-gated, `jcraig138/u18aa-coaches`)

```
python3 tools/lockutil.py dec index.html <passfile> plain.html
python3 tools/patch_raw.py plain.html mhr.csv mhr_games.csv "<D Mon label>"   # if MHR refreshed
python3 tools/patch_csvs.py plain.html standings=standings.csv owha_games=owha_games.csv   # if OWHA refreshed
# hand-edit plain.html raw.games / raw.splits here if new games were added
python3 tools/lockutil.py relock index.html <passfile> plain.html index.html
```
Then commit and push `index.html`. `<passfile>` is a local temp file holding
the page passphrase James gives each session — never commit it, never write
the passphrase itself into this repo, a commit message, or any memory file.

## 3. Patch + publish — RavensU18AA (public, no password, `jcraig138/ravensu18aa`)

Same embedded-data pattern, no lock/relock step. Its `var raw = {...}` object
holds keys: `games`, `mhr`, `mhr_games`, `owha_games`, `splits`, `standings`.
Run the matching `patch_raw.py` / `patch_csvs.py` calls directly against this
repo's `index.html` using the same CSVs built in step 1, then commit and push.
Note: `tools/` isn't vendored into this repo — copy/reference the scripts
from `u18aa-coaches/tools/` or run them against both files from one checkout.

## 4. Report back (mandatory — never a bare "done")

End every update session with this checklist filled in, not a summary:

```
✅/⬜/❌ MHR refresh      — <date label used, or "no new source data given">
✅/⬜/❌ OWHA refresh     — <date, or "no new source data given">
✅/⬜/❌ New-game entries — <games added, or "no new games since last commit">
✅/⬜/❌ U18AA-Coaches pushed  — <commit SHA>
✅/⬜/❌ RavensU18AA pushed    — <commit SHA>
```
⬜ means "legitimately nothing to do" (no new source data) — say so explicitly,
don't just omit the line. ❌ means it was supposed to happen and didn't; say why.
