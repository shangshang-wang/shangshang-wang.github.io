(function () {
  const records = window.MUSIC_RECORDS || [];
  let currentIdx = 0;
  let isFlipped = false;

  const deck = document.getElementById("music-deck");
  const deckStage = document.getElementById("music-deck-stage");
  const prevBtn = document.getElementById("music-prev");
  const nextBtn = document.getElementById("music-next");

  const metaEl = document.getElementById("music-meta");
  const titleEl = document.getElementById("music-title");
  const albumEl = document.getElementById("music-album");
  const noteEl = document.getElementById("music-note");
  const flipBtn = document.getElementById("music-flip-btn");
  const readBtn = document.getElementById("music-read-btn");
  const dotsEl = document.getElementById("music-dots");

  const unfoldOverlay = document.getElementById("unfold-overlay");
  const unfoldKickerText = document.getElementById("unfold-kicker-text");
  const unfoldClose = document.getElementById("unfold-close");
  const unfoldTitle = document.getElementById("unfold-title");
  const unfoldMeta = document.getElementById("unfold-meta");
  const unfoldBody = document.getElementById("unfold-body");

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderRecords() {
    if (!records.length) return;
    deck.innerHTML = "";
    dotsEl.innerHTML = "";

    records.forEach((rec, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vinyl-card";
      btn.setAttribute("aria-label", `${rec.subject} — ${rec.creator}`);

      const tracksHtml = (rec.tracks || [])
        .map((t) => `<li>${escapeHtml(t)}</li>`)
        .join("");

      btn.innerHTML = `
        <div class="vinyl-disc" style="--disc-label:${escapeHtml(rec.labelTint || "var(--accent)")}" aria-hidden="true"></div>
        <div class="vinyl-sleeve-flipper">
          <div class="sleeve-face sleeve-front" style="--cover-tint:${escapeHtml(rec.tint || "var(--paper-deep)")}">
            <div class="sleeve-front-top">
              <span>${escapeHtml(rec.catalog)}</span>
              <span>${escapeHtml(rec.year)}</span>
            </div>
            <div class="sleeve-front-body">
              <div class="sleeve-front-title">${escapeHtml(rec.subject)}</div>
              <div class="sleeve-front-artist">${escapeHtml(rec.creator)}</div>
            </div>
            <div class="sleeve-front-label">${escapeHtml(rec.label)}</div>
          </div>
          <div class="sleeve-face sleeve-back">
            <div class="sleeve-back-head">
              <span>Liner Notes</span>
              <span>${escapeHtml(rec.catalog)}</span>
            </div>
            <ol class="sleeve-back-tracks">${tracksHtml}</ol>
            <div class="sleeve-back-personnel">${escapeHtml(rec.personnel)}</div>
          </div>
        </div>
      `;

      btn.addEventListener("click", () => {
        if (didDrag) return;
        if (idx !== currentIdx) {
          goToRecord(idx);
        } else {
          toggleFlip();
        }
      });

      deck.appendChild(btn);

      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "music-dot";
      dot.setAttribute("aria-label", `Select ${rec.subject}`);
      dot.addEventListener("click", () => goToRecord(idx));
      dotsEl.appendChild(dot);
    });

    const counter = document.createElement("span");
    counter.className = "music-counter";
    counter.id = "music-counter";
    dotsEl.appendChild(counter);

    updateView();
  }

  function goToRecord(idx) {
    if (idx < 0 || idx >= records.length) return;
    currentIdx = idx;
    isFlipped = false;
    updateView();
  }

  function toggleFlip() {
    isFlipped = !isFlipped;
    const nodes = deck.querySelectorAll(".vinyl-card");
    if (nodes[currentIdx]) {
      nodes[currentIdx].classList.toggle("is-flipped", isFlipped);
    }
    flipBtn.textContent = isFlipped ? "Front cover ↻" : "Flip sleeve ↻";
  }

  function updateView() {
    const nodes = deck.querySelectorAll(".vinyl-card");
    nodes.forEach((node, idx) => {
      const offset = idx - currentIdx;
      node.classList.toggle("is-flipped", idx === currentIdx && isFlipped);
      if (Math.abs(offset) <= 2) {
        delete node.dataset.hidden;
        node.dataset.offset = String(offset);
      } else {
        delete node.dataset.offset;
        node.dataset.hidden = "true";
      }
    });

    dotsEl.querySelectorAll(".music-dot").forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === currentIdx);
    });

    const cur = records[currentIdx];
    if (!cur) return;

    metaEl.textContent = `${cur.label} · ${cur.year}`;
    titleEl.textContent = cur.title;
    albumEl.textContent = `${cur.subject} — ${cur.creator}`;
    noteEl.textContent = cur.excerpt;
    flipBtn.textContent = isFlipped ? "Front cover ↻" : "Flip sleeve ↻";

    const counter = document.getElementById("music-counter");
    if (counter) {
      counter.textContent = `${String(currentIdx + 1).padStart(2, "0")} / ${String(records.length).padStart(2, "0")}`;
    }

    prevBtn.disabled = currentIdx <= 0;
    nextBtn.disabled = currentIdx >= records.length - 1;
  }

  // ---------- Essay Modal ----------
  function openEssay() {
    const item = records[currentIdx];
    if (!item) return;
    const num = String(currentIdx + 1).padStart(2, "0");
    unfoldKickerText.textContent = `Music · Record ${num}`;
    unfoldTitle.textContent = item.title;
    unfoldMeta.textContent = `${item.subject} · ${item.creator} (${item.year}) · ${item.date}`;
    unfoldBody.innerHTML = item.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    unfoldOverlay.hidden = false;
    unfoldOverlay.scrollTop = 0;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        unfoldOverlay.classList.add("is-open");
      });
    });
  }

  function closeEssay() {
    unfoldOverlay.classList.remove("is-open");
    setTimeout(() => {
      if (!unfoldOverlay.classList.contains("is-open")) {
        unfoldOverlay.hidden = true;
      }
    }, 320);
  }

  prevBtn.addEventListener("click", () => goToRecord(currentIdx - 1));
  nextBtn.addEventListener("click", () => goToRecord(currentIdx + 1));
  flipBtn.addEventListener("click", toggleFlip);
  readBtn.addEventListener("click", openEssay);
  unfoldClose.addEventListener("click", closeEssay);
  unfoldOverlay.addEventListener("click", (e) => {
    if (e.target === unfoldOverlay) closeEssay();
  });

  // ---------- Pointer Drag & Wheel Browsing ----------
  let dragStartX = 0;
  let pointerActive = false;
  let didDrag = false;

  deckStage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".music-nav-btn")) return;
    pointerActive = true;
    didDrag = false;
    dragStartX = e.clientX;
    deckStage.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (e) => {
    if (!pointerActive) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 42) {
      didDrag = true;
      pointerActive = false;
      deckStage.classList.remove("is-dragging");
      if (dx < 0) goToRecord(currentIdx + 1);
      else goToRecord(currentIdx - 1);
      setTimeout(() => {
        didDrag = false;
      }, 60);
    }
  });

  window.addEventListener("pointerup", () => {
    if (!pointerActive) return;
    pointerActive = false;
    deckStage.classList.remove("is-dragging");
  });

  let wheelLock = false;
  deckStage.addEventListener(
    "wheel",
    (e) => {
      if (wheelLock || Math.abs(e.deltaX) < 24) return;
      e.preventDefault();
      wheelLock = true;
      if (e.deltaX > 0) goToRecord(currentIdx + 1);
      else goToRecord(currentIdx - 1);
      setTimeout(() => {
        wheelLock = false;
      }, 360);
    },
    { passive: false }
  );

  // ---------- Keyboard Controls ----------
  document.addEventListener("keydown", (e) => {
    if (!unfoldOverlay.hidden) {
      if (e.key === "Escape") closeEssay();
      return;
    }
    if (e.key === "ArrowLeft") goToRecord(currentIdx - 1);
    else if (e.key === "ArrowRight") goToRecord(currentIdx + 1);
    else if (e.code === "Space") {
      e.preventDefault();
      toggleFlip();
    } else if (e.key === "Enter" && !e.target.closest("button, a")) {
      openEssay();
    }
  });

  renderRecords();
})();
