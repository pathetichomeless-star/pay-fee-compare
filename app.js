(function () {
  "use strict";

  const Engine = window.PayFeeEngine;
  const STORAGE_KEY = "payfeecompare_custom_rates_v1";

  function loadGateways() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === Engine.DEFAULT_GATEWAYS.length) {
          return parsed;
        }
      }
    } catch (_) {}
    return Engine.cloneGateways();
  }

  function saveGateways(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  let gateways = loadGateways();
  let state = {
    mode: "reverse",
    amount: 1000,
    currency: "$",
    isIntl: true,
    needsFx: true
  };

  const el = {
    modeBtns: document.querySelectorAll(".mode-btn"),
    presetChips: document.querySelectorAll(".preset-chip"),
    amountLabel: document.getElementById("amount-label"),
    currencySelect: document.getElementById("currency-select"),
    amountInput: document.getElementById("amount-input"),
    toggleIntl: document.getElementById("toggle-intl"),
    toggleFx: document.getElementById("toggle-fx"),
    winnerEyebrow: document.getElementById("winner-eyebrow"),
    winnerTitle: document.getElementById("winner-title"),
    winnerDesc: document.getElementById("winner-desc"),
    winnerSaveOne: document.getElementById("winner-save-one"),
    winnerSaveYear: document.getElementById("winner-save-year"),
    tableSubtitle: document.getElementById("table-subtitle"),
    formulaPill: document.getElementById("formula-pill"),
    compareTbody: document.getElementById("compare-tbody"),
    ratesEditorTbody: document.getElementById("rates-editor-tbody"),
    btnResetRates: document.getElementById("btn-reset-rates")
  };

  function fmtMoney(n) {
    return (
      state.currency +
      n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    );
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (_) {}
    document.body.removeChild(ta);
  }

  function copyText(button, text) {
    const orig = button.textContent;
    const done = function () {
      button.textContent = "Copied!";
      setTimeout(function () {
        button.textContent = orig;
      }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }

  function buildInvoiceNote(row) {
    if (state.mode === "reverse") {
      return (
        "Invoice breakdown (" +
        row.name +
        "): Target net " +
        fmtMoney(row.net) +
        " + estimated processing/FX fee " +
        fmtMoney(row.totalFee) +
        " (" +
        row.effectivePct.toFixed(2) +
        "%) = Total payable " +
        fmtMoney(row.gross) +
        "."
      );
    }
    return (
      "Payout estimate (" +
      row.name +
      "): Gross invoice " +
      fmtMoney(row.gross) +
      " minus estimated fee " +
      fmtMoney(row.totalFee) +
      " (" +
      row.effectivePct.toFixed(2) +
      "%) = Net received " +
      fmtMoney(row.net) +
      "."
    );
  }

  function renderComparison() {
    const res = Engine.compareGateways(gateways, state);

    el.amountLabel.textContent =
      state.mode === "reverse"
        ? "Target Net Payout You Want to Keep"
        : "Gross Invoice Amount Client Pays";
    el.tableSubtitle.textContent =
      state.mode === "reverse"
        ? "Sorted from lowest required invoice gross-up to highest. Reference schedules only — verify live rates in your account."
        : "Sorted from highest net payout received to lowest. Reference schedules only — verify live rates in your account.";
    el.formulaPill.textContent =
      state.mode === "reverse"
        ? "Gross = (Net + Fixed) / (1 − Rate)"
        : "Net = Gross − (Gross × Rate + Fixed)";

    const b = res.best;
    el.winnerEyebrow.textContent =
      state.mode === "reverse" ? "Lowest Invoice Gross-Up" : "Highest Net Payout";
    el.winnerTitle.textContent = b.name;
    el.winnerDesc.textContent =
      state.mode === "reverse"
        ? "Invoice " +
          fmtMoney(b.gross) +
          " to keep " +
          fmtMoney(b.net) +
          " net (" +
          b.effectivePct.toFixed(2) +
          "% effective fee, " +
          fmtMoney(b.totalFee) +
          " total cost)."
        : "Keep " +
          fmtMoney(b.net) +
          " from a " +
          fmtMoney(b.gross) +
          " invoice (" +
          b.effectivePct.toFixed(2) +
          "% effective fee, " +
          fmtMoney(b.totalFee) +
          " total cost).";

    el.winnerSaveOne.textContent = fmtMoney(res.savingSingle);
    el.winnerSaveYear.textContent = fmtMoney(res.savingAnnual12);

    el.compareTbody.innerHTML = res.rows
      .map(function (row, idx) {
        const isBest = idx === 0;
        const rateDetail =
          row.appliedPctSum.toFixed(2) +
          "%" +
          (row.fixedFee > 0 ? " + " + fmtMoney(row.fixedFee) : "");
        return (
          '<tr class="' +
          (isBest ? "best-row" : "") +
          '">' +
          "<td>" +
          '<div class="gw-name">' +
          "<span>" +
          escapeHtml(row.name) +
          "</span>" +
          (isBest ? '<span class="best-badge">Lowest Fee</span>' : "") +
          "</div>" +
          '<span class="gw-note">' +
          escapeHtml(row.note) +
          "</span>" +
          "</td>" +
          '<td class="num-col mono"><strong>' +
          escapeHtml(fmtMoney(row.gross)) +
          "</strong></td>" +
          '<td class="num-col mono">' +
          escapeHtml(fmtMoney(row.totalFee)) +
          '<span class="fee-sub">' +
          escapeHtml(rateDetail) +
          "</span>" +
          "</td>" +
          '<td class="num-col mono">' +
          row.effectivePct.toFixed(2) +
          "%</td>" +
          '<td class="num-col mono"><strong>' +
          escapeHtml(fmtMoney(row.net)) +
          "</strong></td>" +
          '<td class="action-col">' +
          '<button type="button" class="btn ' +
          (isBest ? "btn-copy-best" : "") +
          '" data-copy-id="' +
          escapeHtml(row.id) +
          '">Copy Note</button>' +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    // Wire row copy buttons
    el.compareTbody.querySelectorAll("button[data-copy-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const row = res.rows.find(function (r) {
          return r.id === btn.dataset.copyId;
        });
        if (row) {
          copyText(btn, buildInvoiceNote(row));
        }
      });
    });
  }

  function renderRatesEditor() {
    el.ratesEditorTbody.innerHTML = gateways
      .map(function (gw, idx) {
        return (
          "<tr>" +
          "<td><strong>" +
          escapeHtml(gw.name) +
          "</strong></td>" +
          '<td class="num-col"><input type="number" step="0.01" min="0" max="50" class="rate-cell-input" data-idx="' +
          idx +
          '" data-field="basePct" value="' +
          gw.basePct +
          '"></td>' +
          '<td class="num-col"><input type="number" step="0.01" min="0" max="500" class="rate-cell-input" data-idx="' +
          idx +
          '" data-field="fixedFee" value="' +
          gw.fixedFee +
          '"></td>' +
          '<td class="num-col"><input type="number" step="0.01" min="0" max="50" class="rate-cell-input" data-idx="' +
          idx +
          '" data-field="intlPct" value="' +
          gw.intlPct +
          '"></td>' +
          '<td class="num-col"><input type="number" step="0.01" min="0" max="50" class="rate-cell-input" data-idx="' +
          idx +
          '" data-field="fxPct" value="' +
          gw.fxPct +
          '"></td>' +
          "</tr>"
        );
      })
      .join("");

    el.ratesEditorTbody.querySelectorAll(".rate-cell-input").forEach(function (inp) {
      inp.addEventListener("input", function () {
        const idx = Number(inp.dataset.idx);
        const field = inp.dataset.field;
        const val = Number(inp.value);
        if (Number.isFinite(val) && val >= 0) {
          gateways[idx][field] = val;
          saveGateways(gateways);
          renderComparison();
        }
      });
    });
  }

  // Wire top controls
  el.modeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.mode = btn.dataset.mode;
      el.modeBtns.forEach(function (b) {
        const active = b.dataset.mode === state.mode;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      renderComparison();
    });
  });

  el.presetChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      state.amount = Number(chip.dataset.amount);
      state.isIntl = chip.dataset.intl === "1";
      state.needsFx = chip.dataset.fx === "1";
      el.amountInput.value = String(state.amount);
      el.toggleIntl.checked = state.isIntl;
      el.toggleFx.checked = state.needsFx;
      renderComparison();
    });
  });

  el.amountInput.addEventListener("input", function () {
    const v = Number(el.amountInput.value);
    if (Number.isFinite(v) && v > 0) {
      state.amount = v;
      renderComparison();
    }
  });

  el.currencySelect.addEventListener("change", function () {
    state.currency = el.currencySelect.value;
    renderComparison();
  });

  el.toggleIntl.addEventListener("change", function () {
    state.isIntl = el.toggleIntl.checked;
    renderComparison();
  });

  el.toggleFx.addEventListener("change", function () {
    state.needsFx = el.toggleFx.checked;
    renderComparison();
  });

  el.btnResetRates.addEventListener("click", function () {
    gateways = Engine.cloneGateways();
    saveGateways(gateways);
    renderRatesEditor();
    renderComparison();
  });

  renderRatesEditor();
  renderComparison();
})();
