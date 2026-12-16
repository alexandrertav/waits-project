# Developing WAITS Explorer

## Start the application

Install Node.js 22.12 or later with npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

Open [the local Explorer](http://127.0.0.1:4174/). The repository includes the station dashboard and the simulator it uses for calibration. To serve an optimized build, stop the development server, run `npm run build`, then `npm start`.

## Find the code

The pages and navigation are in [app](../app). Next.js and React serve the interface, and Three.js renders the station and workbench. The [component catalog](../src/catalog/component-catalog.ts) connects parts to their detail pages. The [device simulator](../scripts/sender-device.ts) supplies readings to the embedded phone dashboard.

## Refresh the embedded sender dashboard

From the Explorer root, pass the sender's exported dashboard directory to the importer. The bundled copy comes from `frontend/out` at WAITS revision `fc89c10e446b7168b6b54c36e96d8df31e418b6f`.

```sh
npm run import:sender-panel -- ../WAITS/frontend/out
```

The importer rebases the dashboard assets under `/sender-panel/assets/` and loads the simulator before the dashboard scripts. Keep `practice.css`, `LICENSE.txt` and `THIRD-PARTY-NOTICES.txt` with the imported files. Check the notices against the source when changing the dashboard version.

After editing the simulator, run `npm run build:sender-device` to refresh `public/sender-panel/device.js`. Starting development, building the Explorer and importing the panel also regenerate this classic script. Commit the generated script alongside its TypeScript source.

## Build the PostCSS configuration

Edit [the TypeScript configuration](../scripts/postcss.config.mts) and run `npm run build:postcss-config` to regenerate `postcss.config.mjs`. Commit both files together. The development and build commands also regenerate it. Both Turbopack and the Next.js Webpack loader recognize the ESM output.

## Run the checks

Stop any Explorer server on port 4174 first. Playwright builds and starts its own server on that port.

```sh
npm run typecheck
npx playwright install chromium webkit
npm test
```

The default suite tests the preview, which also includes guided lessons, a parts and tools inventory, and a page about the research project. To test the pages available on the public site, set `VERCEL_ENV` to `production` for the test run. In PowerShell, use the following commands.

```powershell
$env:VERCEL_ENV = 'production'
npm test
Remove-Item Env:VERCEL_ENV
```

## Report a problem

Include the page URL, browser and steps that reproduce the problem. For a correction to the station model, name the component and include the photograph, measurement or technical reference that supports the change.

## Licenses

The original Explorer code uses the [MIT License](../LICENSE). Copies of the embedded dashboard must retain the [WAITS dashboard license](../public/sender-panel/LICENSE.txt) and its [third-party notices](../public/sender-panel/THIRD-PARTY-NOTICES.txt).

The adapted [React Bits components](../app/_components/glass/react-bits/LICENSE.md), [Instrument Sans font](../licenses/Instrument-Sans-OFL.txt) and [runtime packages](../licenses/explorer-packages.txt) have their own terms. The software license excludes photographs, rendered images and marks.
