(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.PayFeeEngine = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const DEFAULT_GATEWAYS = [
    {
      id: "wise_local",
      name: "Wise (Local Receiving)",
      note: "Local bank details free; low transparent FX spread",
      basePct: 0.0,
      fixedFee: 0.0,
      intlPct: 0.43,
      fxPct: 0.55
    },
    {
      id: "payoneer_ach",
      name: "Payoneer (Local ACH / Bank)",
      note: "Local receiving transfer (~1%); ~2% FX on currency withdrawal",
      basePct: 1.0,
      fixedFee: 0.0,
      intlPct: 0.0,
      fxPct: 2.0
    },
    {
      id: "payoneer_card",
      name: "Payoneer (Payment Link / Card)",
      note: "Direct credit/debit card payment request link",
      basePct: 3.0,
      fixedFee: 0.0,
      intlPct: 0.99,
      fxPct: 2.0
    },
    {
      id: "stripe_card",
      name: "Stripe (Standard Card)",
      note: "Standard online card + international card & FX add-ons",
      basePct: 2.9,
      fixedFee: 0.3,
      intlPct: 1.5,
      fxPct: 1.0
    },
    {
      id: "paypal_invoice",
      name: "PayPal (Commercial Invoice)",
      note: "Commercial invoice + cross-border surcharge & FX spread",
      basePct: 3.49,
      fixedFee: 0.49,
      intlPct: 1.5,
      fxPct: 3.5
    },
    {
      id: "paddle_mor",
      name: "Paddle (Merchant of Record)",
      note: "5% + $0.50 includes global VAT / GST / sales tax handling",
      basePct: 5.0,
      fixedFee: 0.5,
      intlPct: 0.0,
      fxPct: 0.0
    },
    {
      id: "upwork_fee",
      name: "Upwork (Freelancer Fee)",
      note: "Standard 10% platform service fee baseline",
      basePct: 10.0,
      fixedFee: 0.0,
      intlPct: 0.0,
      fxPct: 0.0
    }
  ];

  function safeNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    if (min !== undefined && n < min) return min;
    if (max !== undefined && n > max) return max;
    return n;
  }

  function cloneGateways(list) {
    return (list || DEFAULT_GATEWAYS).map(function (g) {
      return Object.assign({}, g);
    });
  }

  function computeSingle(gw, options) {
    const mode = options.mode === "forward" ? "forward" : "reverse";
    const amount = safeNum(options.amount, 0.01, 1e9, 1000);
    const isIntl = Boolean(options.isIntl);
    const needsFx = Boolean(options.needsFx);

    const basePct = safeNum(gw.basePct, 0, 95, 0);
    const fixedFee = safeNum(gw.fixedFee, 0, 10000, 0);
    const intlPct = isIntl ? safeNum(gw.intlPct, 0, 95, 0) : 0;
    const fxPct = needsFx ? safeNum(gw.fxPct, 0, 95, 0) : 0;

    // Clamp combined percentage strictly below 95% so reverse gross-up never divides by 0 or negative.
    const rawPctSum = basePct + intlPct + fxPct;
    const clampedPctSum = Math.min(95, Math.max(0, rawPctSum));
    const rate = clampedPctSum / 100;

    let gross;
    let net;
    let totalFee;

    if (mode === "reverse") {
      net = amount;
      gross = (amount + fixedFee) / (1 - rate);
      totalFee = gross - net;
    } else {
      gross = amount;
      totalFee = gross * rate + fixedFee;
      net = Math.max(0, gross - totalFee);
    }

    const effectivePct = gross > 0 ? (totalFee / gross) * 100 : 0;

    return {
      id: gw.id,
      name: gw.name,
      note: gw.note,
      basePct,
      intlPct,
      fxPct,
      fixedFee,
      appliedPctSum: clampedPctSum,
      gross,
      net,
      totalFee,
      effectivePct
    };
  }

  function compareGateways(gateways, options) {
    const mode = options.mode === "forward" ? "forward" : "reverse";
    const list = (gateways && gateways.length ? gateways : DEFAULT_GATEWAYS).map(function (gw) {
      return computeSingle(gw, options);
    });

    list.sort(function (a, b) {
      if (mode === "reverse") {
        return a.gross - b.gross;
      }
      return b.net - a.net;
    });

    const best = list[0];
    const worst = list[list.length - 1];
    const savingSingle =
      mode === "reverse"
        ? Math.max(0, worst.gross - best.gross)
        : Math.max(0, best.net - worst.net);

    return {
      mode,
      rows: list,
      best,
      worst,
      savingSingle,
      savingAnnual12: savingSingle * 12
    };
  }

  return {
    DEFAULT_GATEWAYS,
    cloneGateways,
    computeSingle,
    compareGateways
  };
});
