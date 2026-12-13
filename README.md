# Tip Calculator

A mobile-first, offline-capable PWA for calculating US restaurant tips from a receipt total. It uses Vite, TypeScript, and the browser DOM, with light and dark themes that follow the system setting.

- Enter the receipt amount. With **Total includes tax** on by default, the calculator estimates the pre-tax subtotal and tax using the editable rate, initially **8.25%**. Turn the toggle off to tip directly on the entered amount. The tax rate field and estimated tax are hidden while tax is off.
- Choose 15%, **18% (default)**, 20%, 22%, 25%, or a custom percentage. Tip and tax percentages accept 0 to 100 with up to two decimal places. An empty or invalid tax rate keeps the last valid rate in use.
- The selected tip, last valid custom tip, round-up toggle, tax toggle, and last valid tax rate are stored on the device. The receipt amount starts blank on reload.
- The receipt field accepts up to nine whole-dollar digits and two decimal places, including comma grouping such as `1,234.56`. Empty or invalid amounts count as zero.

The results receipt shows the tip and its percentage first, then the total. Below those lines are the pre-tax subtotal, estimated tax when applicable, and any extra amount added by rounding up.

## Rounding

Money calculations use integer cents. If the total includes tax, divide the receipt amount by one plus the tax rate and round half up to get the pre-tax subtotal. Estimated tax is the receipt amount minus that subtotal. Apply the tip percentage to the pre-tax subtotal and round half up again. The total with tip is the entered receipt amount plus the tip.

With round-up enabled, the total rounds up to a whole dollar and the increase goes to the tip. A total already on a dollar boundary stays there.

For example, a $93.60 receipt at 8.25% tax shows an $86.47 pre-tax subtotal and $7.13 estimated tax. At 20%, the tip is $17.29 and the total is $110.89. Round-up changes the tip to $17.40 and the total to $111.00.

## GitHub Pages

Site URL: [attilapapai.github.io/us-tip-calculator/](https://attilapapai.github.io/us-tip-calculator/). After making the repository public, select **GitHub Actions** under **Settings → Pages → Build and deployment → Source**.

## Run and test

```sh
npm install
npm run dev
npm test
npx playwright install chromium
npm run e2e
```

Run `npm run build` and `npm run preview` to try the production PWA locally. The end-to-end suite builds and starts its own production preview. The service worker precaches the production bundle and supports installation and offline use after the first online visit on HTTPS or localhost. The production build uses relative URLs for sub-path hosting.
