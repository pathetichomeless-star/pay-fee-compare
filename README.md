# PayFeeCompare

**Live Demo:** https://pathetichomeless-star.github.io/pay-fee-compare/

A free, zero-dependency, 100% client-side reverse invoice gross-up and cross-border payout fee calculator for freelancers, agencies, and indie software sellers. Runs completely locally in your browser with no signup and no backend.

## Features

- **Reverse Gross-Up Mode (Target Net → Invoice Amount):** Solves the exact algebraic gross-up formula so you receive an exact target net payout after percentage fees, international surcharges, FX markups, and fixed fees:
  $$\text{Gross Invoice} = \frac{\text{Target Net} + \text{Fixed Fee}}{1 - r_{\text{total}}}$$
- **Forward Payout Mode (Invoice Amount → Net Received):** Computes exact net payout and effective fee percentage from a gross payment.
- **7 Cross-Border Gateways Side by Side:** Wise (Local Receiving), Payoneer (Local ACH / Bank), Payoneer (Payment Link / Card), Stripe (Standard Card), PayPal (Commercial Invoice), Paddle (Merchant of Record), and Upwork (Freelancer Fee).
- **Independent Cross-Border & FX Toggles:** Toggle international card surcharges and currency conversion markups separately, or pick quick scenario presets (`$500`, `$1,000 FX`, `$499 Software License`, `$2,500 Retainer`).
- **Editable Fee Schedules:** Customize any gateway's Base %, Fixed Fee, Intl %, or FX Markup % directly in the drawer—saved locally in `localStorage`.
- **1-Click Invoice Notes:** Copy a clean client-ready fee breakdown sentence for any row.

## Run Locally & Verify

No build step or package installation is required:

```bash
# Serve locally
python3 -m http.server 4323 --bind 127.0.0.1

# Verify reverse gross-up algebraic precision in Node.js
node -e 'const e = require("./engine.js"); console.log(e.compareGateways(e.DEFAULT_GATEWAYS, { mode: "reverse", amount: 1000, isIntl: true, needsFx: true }).best);'
```

## Architecture

- `index.html` — Semantic static markup with reverse fee guide and FAQ schema
- `styles.css` — Responsive light-mode dashboard stylesheet (`tabular-nums`, zero external CDNs)
- `engine.js` — Pure, testable UMD fee comparison engine with safe rate-clamping bounds
- `app.js` — Browser UI bindings and `localStorage` persistence
