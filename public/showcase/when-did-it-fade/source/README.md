# When did it fade?

A year slider for three technologies: the telegram, the audio cassette and Adobe Flash. SurrealDB runs in the page, works out each thing's level for every year and finds its milestones.

- `app/`: the page's script and SurrealQL. `when-did-it-fade.js` is its bundle.
- `scripts/pilot.ts`: samples Flash on front pages in the Wayback Machine and writes `results.json`. It needs a `cache/` folder beside `results.json`, which is not committed.
- `telegrams.csv`: US message counts, from Historical Statistics of the United States to 1970, chapter R, and a reported figure for 2005.
- `cassettes.csv`: US unit sales to 2003, measured from the bar heights of an RIAA chart republished by Project SCOPE.

The page loads the SurrealDB engine from `../who-decides/engine.wasm`, so the `@surrealdb/wasm-native` version used to bundle it has to match that file (3.3.4).

To bundle, with `surrealdb` 2.1.1, `@surrealdb/wasm` 3.1.0 and `@surrealdb/wasm-native` 3.3.4 installed:

```bash
bun build app/main.js --outfile ../when-did-it-fade.js --target browser --minify
```
