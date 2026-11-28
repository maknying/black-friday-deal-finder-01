// DealHound front end: reads the deal book from data.js, renders the cards,
// and keeps search, filters, sorting and the stats bar in sync with the URL.
//
// Runs entirely from local files — it never fetches anything, so the page
// works offline. All store links are plain <a href> links out to the store.

(function () {
  "use strict";

  var ALL = typeof DEALS !== "undefined" && Array.isArray(DEALS) ? DEALS : [];
  var grid = document.getElementById("deal-grid");
  if (ALL.length === 0) {
    if (grid) grid.innerHTML = '<p class="no-results">Deal data failed to load. Please reload the page.</p>';
    return;
  }

  var VERDICT_WORDS = {
    "new-low": "New low",
    strong: "Strong price",
    routine: "Routine sale",
  };

  // ---------- number helpers ----------

  function discountOf(d) {
    return Math.round((1 - d.price / d.was) * 100);
  }

  function savedOf(d) {
    return d.was - d.price;
  }

  function usd(n) {
    return "$" + n.toLocaleString("en-US", {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2,
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------- filter state, seeded from the URL ----------

  var query = new URLSearchParams(window.location.search);

  var filters = {
    q: query.get("q") || "",
    cat: query.get("cat") || "All",
    store: query.get("store") || "All",
    minoff: parseInt(query.get("minoff") || "0", 10) || 0,
    sort: query.get("sort") || "pct",
    lows: query.get("lows") === "1",
  };

  var searchBox = document.getElementById("search-box");
  var catPick = document.getElementById("filter-cat");
  var storePick = document.getElementById("filter-store");
  var offPick = document.getElementById("filter-off");
  var sortPick = document.getElementById("filter-sort");
  var lowsPick = document.getElementById("only-lows");
  var summary = document.getElementById("result-summary");
  var spotlight = document.getElementById("spotlight");

  function distinctValues(field) {
    var seen = Object.create(null);
    var out = ["All"];
    ALL.forEach(function (d) {
      if (!seen[d[field]]) {
        seen[d[field]] = true;
        out.push(d[field]);
      }
    });
    return out;
  }

  function fillOptions(select, values, current) {
    select.innerHTML = values
      .map(function (v) {
        return '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + "</option>";
      })
      .join("");
    select.value = current;
  }

  fillOptions(catPick, distinctValues("category"), filters.cat);
  fillOptions(storePick, distinctValues("store"), filters.store);
  searchBox.value = filters.q;
  offPick.value = String(filters.minoff);
  sortPick.value = filters.sort;
  lowsPick.checked = filters.lows;

  // ---------- stats bar ----------

  function paintStats() {
    var deepest = 0;
    var totalSaved = 0;
    var newLows = 0;
    ALL.forEach(function (d) {
      deepest = Math.max(deepest, discountOf(d));
      totalSaved += savedOf(d);
      if (d.signal === "new-low") newLows += 1;
    });
    document.getElementById("stat-total").textContent = String(ALL.length);
    document.getElementById("stat-deep").textContent = deepest + "% off";
    document.getElementById("stat-save").textContent = usd(Math.round(totalSaved));
    document.getElementById("stat-new").textContent = String(newLows);
  }

  // ---------- spotlight: deepest genuine cut ----------

  function paintSpotlight() {
    var best = null;
    ALL.forEach(function (d) {
      if (d.signal === "routine") return;
      if (!best || discountOf(d) > discountOf(best)) best = d;
    });
    if (!best) {
      spotlight.hidden = true;
      return;
    }
    spotlight.hidden = false;
    spotlight.innerHTML =
      '<span class="spotlight-label">Best deal right now</span> ' +
      "<strong>" + escapeHtml(best.name) + "</strong> — " +
      usd(best.price) + " at " + escapeHtml(best.store) +
      " (was " + usd(best.was) + ", " + discountOf(best) + "% off, save " +
      usd(savedOf(best)) + "). " +
      '<a href="' + escapeHtml(best.url) + '" target="_blank" rel="noopener">View at ' +
      escapeHtml(best.store) + " &rarr;</a>";
  }

  // ---------- deal cards ----------

  function dealCardHtml(d) {
    var endsBit = d.ends ? " &middot; Ends " + escapeHtml(d.ends) : "";
    return (
      '<article class="deal-card signal-' + d.signal + '">' +
      '<div class="deal-top"><span class="deal-cat">' + escapeHtml(d.category) +
      '</span><span class="deal-store">' + escapeHtml(d.store) + "</span></div>" +
      '<h3 class="deal-name">' + escapeHtml(d.name) + "</h3>" +
      '<p class="deal-price"><span class="now">' + usd(d.price) + "</span> " +
      "<s>" + usd(d.was) + "</s> " +
      '<span class="off-badge">' + discountOf(d) + "% off</span></p>" +
      '<p class="deal-save">You save ' + usd(savedOf(d)) + " vs the usual price.</p>" +
      '<p class="deal-verdict"><span class="verdict-chip verdict-' + d.signal + '">' +
      escapeHtml(VERDICT_WORDS[d.signal] || d.signal) + "</span> " +
      escapeHtml(d.evidence) + "</p>" +
      '<p class="deal-meta">Checked ' + escapeHtml(d.checked) + " &middot; Source: " +
      escapeHtml(d.source) + endsBit + "</p>" +
      '<a class="deal-link" href="' + escapeHtml(d.url) + '" target="_blank" rel="noopener">View at ' +
      escapeHtml(d.store) + " &rarr;</a>" +
      "</article>"
    );
  }

  // ---------- filtering + sorting ----------

  var SORTERS = {
    pct: function (a, b) {
      return discountOf(b) - discountOf(a) || savedOf(b) - savedOf(a);
    },
    save: function (a, b) {
      return savedOf(b) - savedOf(a);
    },
    price: function (a, b) {
      return a.price - b.price;
    },
    name: function (a, b) {
      return a.name.localeCompare(b.name);
    },
  };

  function visibleDeals() {
    var needle = filters.q.trim().toLowerCase();
    var list = ALL.filter(function (d) {
      if (filters.cat !== "All" && d.category !== filters.cat) return false;
      if (filters.store !== "All" && d.store !== filters.store) return false;
      if (discountOf(d) < filters.minoff) return false;
      if (filters.lows && d.signal !== "new-low") return false;
      if (needle && (d.name + " " + d.store + " " + d.category).toLowerCase().indexOf(needle) === -1) return false;
      return true;
    });
    list.sort(SORTERS[filters.sort] || SORTERS.pct);
    return list;
  }

  function paintGrid() {
    var list = visibleDeals();
    if (list.length === 0) {
      grid.innerHTML =
        '<p class="no-results">No deals match those filters. Try clearing the search or lowering the discount.</p>';
    } else {
      grid.innerHTML = list.map(dealCardHtml).join("");
    }
    var bits = [list.length + " of " + ALL.length + " deals"];
    if (filters.cat !== "All") bits.push("in " + filters.cat);
    if (filters.store !== "All") bits.push("at " + filters.store);
    if (filters.minoff > 0) bits.push(filters.minoff + "% off or more");
    if (filters.lows) bits.push("new lows only");
    if (filters.q.trim()) bits.push('matching \u201C' + filters.q.trim() + "\u201D");
    summary.textContent = bits.join(" \u00B7 ") + ".";
  }

  // ---------- keep the URL in step with the controls ----------

  function writeParams() {
    var p = new URLSearchParams();
    if (filters.q.trim()) p.set("q", filters.q.trim());
    if (filters.cat !== "All") p.set("cat", filters.cat);
    if (filters.store !== "All") p.set("store", filters.store);
    if (filters.minoff > 0) p.set("minoff", String(filters.minoff));
    if (filters.sort !== "pct") p.set("sort", filters.sort);
    if (filters.lows) p.set("lows", "1");
    var qs = p.toString();
    history.replaceState(null, "", qs ? "?" + qs : window.location.pathname);
  }

  function readControls() {
    filters.q = searchBox.value;
    filters.cat = catPick.value;
    filters.store = storePick.value;
    filters.minoff = parseInt(offPick.value, 10) || 0;
    filters.sort = sortPick.value;
    filters.lows = lowsPick.checked;
    writeParams();
    paintGrid();
  }

  searchBox.addEventListener("input", readControls);
  catPick.addEventListener("change", readControls);
  storePick.addEventListener("change", readControls);
  offPick.addEventListener("change", readControls);
  sortPick.addEventListener("change", readControls);
  lowsPick.addEventListener("change", readControls);

  // "Clear filters" button: back to the full, unfiltered list.
  var resetBtn = document.getElementById("reset-filters");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      filters.q = "";
      filters.cat = "All";
      filters.store = "All";
      filters.minoff = 0;
      filters.sort = "pct";
      filters.lows = false;
      searchBox.value = "";
      catPick.value = "All";
      storePick.value = "All";
      offPick.value = "0";
      sortPick.value = "pct";
      lowsPick.checked = false;
      writeParams();
      paintGrid();
      searchBox.focus();
    });
  }

  // Press "/" anywhere to jump to the search box; Escape clears it.
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== searchBox) {
      e.preventDefault();
      searchBox.focus();
    } else if (e.key === "Escape" && document.activeElement === searchBox && searchBox.value) {
      searchBox.value = "";
      readControls();
    }
  });

  paintStats();
  paintSpotlight();
  paintGrid();
})();
