# Dragon ball Z — GitHub Pages edition

This is a standalone static website, converted from the latest Tableau data app. It includes the Shenron header with blinking red eyes, glass styling, all three combat modes, 3,812 battle records, 58 character profiles, bundled artwork and D3 charts. No Tableau account, API key, build step or external data service is required.

## Publish from your browser

1. Create a new **public** GitHub repository named `dragon-ball-z`. Initialize it with a README so the main branch exists.
2. Extract this ZIP on your computer. Open the extracted folder until you can see `index.html`, `src` and `assets` together.
3. In the GitHub repository choose **Add file → Upload files**. Drag the extracted CONTENTS, including the complete `src` and `assets` folders, into the upload area. Preserve these folders. Do not upload the ZIP or TWBX, and do not flatten the folders into individual images at the repository root.
4. Choose **Commit changes**. The repository root must show `index.html`, `src/` and `assets/` beside each other, not inside another folder.
5. Open **Settings → Pages**. Under **Build and deployment** set **Source = Deploy from a branch**, **Branch = main**, and **Folder = /(root)**. Click **Save**.
6. When deployment completes, return to Settings → Pages and click **Visit site**. GitHub displays your exact published URL there.

The optional `.nojekyll` file disables Jekyll processing. If your file picker hides it, the current asset names also work with the default Pages processing.

## Local preview

The fight renderer and charts use dynamic imports. Serve the files over HTTP for local previews. Run `python -m http.server 8000` from this folder and open http://localhost:8000.

## Battle playback

Choose Auto, Cinematic, Balanced or Performance in the arena. Auto starts at Balanced or Performance and reduces effects during sustained frame pressure. The system reduced-motion setting takes precedence over the in-app toggle. Space controls playback when focus is outside a control. Escape closes the expanded view.

In Scouter, use the slider or click the health chart to inspect individual attacks. Health percentages use each fighter’s starting HP. The readout shows the exact remaining values.

## Updating

Upload replacement files into the SAME paths and commit. Pages republishes from main. Keep src/data.js and assets/characters/ with the application; there are no remote image dependencies.

## Data and simulation

- Dokkan: 2,311 usable Base/EZA variants; HP, Attack and Defense use the last aligned numeric source-array slot. Slot numbers are labeled; source slot meanings were not supplied.
- Pettan: 258 usable cards with numeric HP/Attack. No Defense is invented.
- Saga Power: 1,243 numeric power-level records. The duplicate source CSV is not counted twice.
- Character metadata: 58 profiles. Ki/maxKi are original text, not mixed into combat. Original biographies are Spanish.
- Custom deterministic simulation, not the official games' combat engine. Damage coefficients and optional type multipliers are displayed in the app. Passive/leader/link/transformation descriptions are reference-only.
- Data is a bundled package-time snapshot. To refresh it, rebuild src/data.js from updated source files, then run `node tools/pack-data.cjs` from the repository root. It verifies every field against the original and writes src/roster.bin. Publish both files together and update the roster.bin version in index.html and src/app.js along with the app.js version in index.html. Browsers without gzip streaming support or with a failed snapshot request use src/data.js.

## Credits

Fan-made Dragon Ball data visualization. Dragon Ball characters and related artwork belong to their respective owners; this project is not affiliated with the franchise or the official games. Character artwork was bundled from image URLs provided in dragon_ball_z_characters.csv (dragonball-api.com). The Shenron banner, four stage backgrounds and Goku/Vegeta pose atlas were generated for this project. Other fighters use their existing portraits or fallback illustrations. D3 v7 is bundled locally; see D3-LICENSE.txt.

Data source filenames: dokkan_cards.csv, pettan_cards.csv, Dragon_Ball_Data_Set(1).csv, dragon_ball_z_characters.csv. No upstream dataset URL or redistribution license was supplied with the uploads.

Official Pages setup: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
