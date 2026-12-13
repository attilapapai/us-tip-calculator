# Tip Calculator

A mobile-first, offline-capable PWA for calculating and splitting US restaurant tips. It uses Vite, TypeScript, and the browser DOM, with light and dark themes that follow the system setting.

- Enter the bill total and optional sales tax. The tip defaults to the pre-tax amount, with a zero minimum if tax exceeds the bill. Choose **Tip on total including tax** to use the full bill.
- Choose 15%, **18% (default)**, 20%, 22%, 25%, or a custom percentage from 0 to 100 with up to two decimal places.
- Split among 1 to 99 people. The selected tip, last valid custom value, tax toggle, round-up toggle, and split count are stored on the device. Bill and tax amounts start blank on reload.
- Currency inputs accept up to nine whole-dollar digits and two decimal places, including comma grouping such as `1,234.56`. Empty or invalid money fields count as zero.

## Rounding

Money calculations use integer cents. The percentage tip rounds half up to the nearest cent. The displayed tip and total per person each round up to the next cent when needed. Collecting every displayed share can exceed the group amount by at most N − 1 cents for N people.

With round-up enabled, a single person's total rounds up to a whole dollar. When splitting, everyone pays the same whole-dollar share. The group total becomes the sum of those shares, and the increase goes to the tip. Whole-dollar totals or shares already on a dollar boundary stay there. For example, an $86.40 bill with $7.20 tax, a 20% pre-tax tip, and three people comes to $105.00 with round-up enabled, including an $18.60 tip and a $35.00 total per person.

## Run and test

```sh
npm install
npm run dev
npm test
npx playwright install chromium
npm run e2e
```

Run `npm run build` and `npm run preview` to try the production PWA locally. The end-to-end suite builds and starts its own production preview. The service worker precaches the production bundle and supports installation and offline use after the first online visit on HTTPS or localhost. The production build uses relative URLs for sub-path hosting.
