
/* ---------- /resources §01 search/filter state ----------
   Holds the real combined state the §02 listing uses:
   one selected category (single-select, "All" is the
   reset) plus the search text, normalised for matching.
   Every change updates the toggle buttons' aria-pressed,
   the section's data-fg1-category / data-fg1-query, the
   polite status line and the Clear button, and fires a
   bubbling "clarimeld:field-guide-filter" event whose
   detail is {category, query} - §02 listens and applies
   both together.
   Clear resets search and category together and returns
   focus to the search field; Escape clears the search
   text alone. No hash is written, so the #resources
   route, Back and aria-current are untouched. */
(function(){
  "use strict";
  var section = document.querySelector(".fg1");
  var input = document.getElementById("fg1-search");
  var clear = document.getElementById("fg1-clear");
  var status = document.getElementById("fg1-status");
  if(!section || !input || !clear || !status) return;
  var cats = Array.prototype.slice.call(
    section.querySelectorAll("[data-fg1-cat]"));
  var category = "all";
  var query = "";
  function normalise(value){
    return value.replace(/\s+/g, " ").trim().toLowerCase();
  }
  function categoryLabel(){
    var label = "All categories";
    cats.forEach(function(btn){
      if(btn.getAttribute("data-fg1-cat") === category &&
         category !== "all"){
        label = btn.textContent.replace(/\s+/g, " ").trim();
      }
    });
    return label;
  }
  function render(announce){
    cats.forEach(function(btn){
      btn.setAttribute("aria-pressed",
        String(btn.getAttribute("data-fg1-cat") === category));
    });
    section.setAttribute("data-fg1-category", category);
    section.setAttribute("data-fg1-query", query);
    clear.hidden = !(query || category !== "all");
    status.textContent = "Selected: ";
    var strong = document.createElement("strong");
    strong.textContent = categoryLabel();
    status.appendChild(strong);
    if(query){
      status.appendChild(document.createTextNode(
        " · search \u201C" + query + "\u201D"));
    }
    if(announce){
      section.dispatchEvent(new CustomEvent(
        "clarimeld:field-guide-filter",
        {bubbles: true,
         detail: {category: category, query: query}}));
    }
  }
  input.addEventListener("input", function(){
    query = normalise(input.value);
    render(true);
  });
  input.addEventListener("keydown", function(e){
    if(e.key === "Escape" && input.value){
      e.preventDefault();
      input.value = "";
      query = "";
      render(true);
    }
  });
  cats.forEach(function(btn){
    btn.addEventListener("click", function(){
      category = btn.getAttribute("data-fg1-cat");
      render(true);
    });
  });
  clear.addEventListener("click", function(){
    input.value = "";
    query = "";
    category = "all";
    render(true);
    input.focus();
  });
  render(false);
})();


/* ---------- /resources §02 combined filtering ----------
   Listens for the §01 panel's existing
   clarimeld:field-guide-filter event and applies the
   selected category and the normalised search together
   to the nine §02 cards. Search is case-insensitive and
   multiword: every word must match the card's title,
   benefit, category or its role/problem keywords.
   Updates the result count and the empty state; hidden
   cards stay in the DOM, so clearing restores all nine.
   The empty state's Clear filters reuses the §01 Clear
   button, which resets search and category together
   and returns focus to the search field. */
(function(){
  "use strict";
  var grid = document.getElementById("fg2-grid");
  var count = document.getElementById("fg2-count");
  var empty = document.getElementById("fg2-empty");
  var emptyClear = document.getElementById("fg2-empty-clear");
  var section = document.querySelector(".fg1");
  if(!grid || !count || !empty || !section) return;
  function normalise(value){
    return value.toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").trim();
  }
  var cards = Array.prototype.slice.call(
    grid.querySelectorAll(".fg2-card")).map(function(card){
      return {
        el: card,
        cats: (card.getAttribute("data-fg2-cats") || "")
          .split(/\s+/),
        haystack: " " + normalise(card.textContent + " " +
          (card.getAttribute("data-fg2-search") || "")) + " "
      };
    });
  function apply(category, query){
    var tokens = normalise(query || "").split(" ")
      .filter(function(token){ return token; });
    var shown = 0;
    cards.forEach(function(card){
      var match = (category === "all" ||
          card.cats.indexOf(category) !== -1) &&
        tokens.every(function(token){
          return card.haystack.indexOf(token) !== -1;
        });
      card.el.hidden = !match;
      if(match) shown++;
    });
    grid.hidden = shown === 0;
    empty.hidden = shown !== 0;
    count.textContent = "Showing ";
    var strong = document.createElement("strong");
    strong.textContent = shown + " of " + cards.length;
    count.appendChild(strong);
    count.appendChild(document.createTextNode(
      shown === 1 ? " guide" : " guides"));
  }
  document.addEventListener(
    "clarimeld:field-guide-filter", function(e){
      apply(e.detail.category, e.detail.query);
    });
  if(emptyClear){
    emptyClear.addEventListener("click", function(){
      var clear = document.getElementById("fg1-clear");
      if(clear){ clear.click(); }
    });
  }
  apply(section.getAttribute("data-fg1-category") || "all",
        section.getAttribute("data-fg1-query") || "");
})();
