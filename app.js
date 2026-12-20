(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[char]);
  const state = { year: "all", subject: "all", mode: "quiz", index: 0, quizAnswers: {}, revealed: {}, essays: loadEssays() };

  function loadEssays() {
    try { return JSON.parse(localStorage.getItem("appraiser-essay-v1") || "{}"); }
    catch { return {}; }
  }
  function saveEssays() {
    try { localStorage.setItem("appraiser-essay-v1", JSON.stringify(state.essays)); }
    catch { /* localStorage may be disabled in private or file mode. */ }
  }
  function filtered() {
    return ESSAYS.filter(item =>
      (state.year === "all" || item.year === Number(state.year)) &&
      (state.subject === "all" || item.subject === state.subject)
    );
  }
  function paperFor(item) { return PAPERS.find(p => p.year === item.year && p.subject === item.subject); }
  function resetPosition() { state.index = 0; state.quizAnswers = {}; render(); }

  function renderYears() {
    $("yearFilters").innerHTML = ["all", "113", "114", "115"].map(year =>
      `<button type="button" class="chip ${state.year === year ? "active" : ""}" data-year="${year}" aria-pressed="${state.year === year}">${year === "all" ? "全部年度" : `${year} 年`}</button>`
    ).join("");
    $("yearFilters").querySelectorAll("button").forEach(button => button.addEventListener("click", () => {
      state.year = button.dataset.year; resetPosition();
    }));
  }
  function renderTabs() {
    for (const [id, mode] of [["quizTab", "quiz"], ["essayTab", "essay"]]) {
      $(id).setAttribute("aria-selected", String(state.mode === mode));
    }
  }
  function commonTop(item, list) {
    return `<div class="panel-top"><div class="meta"><span class="tag">${item.year} 年</span><span class="tag soft">${escapeHtml(item.subject)}</span></div><span class="counter">第 ${state.index + 1} / ${list.length} 題</span></div><div class="progress"><span style="width:${((state.index + 1) / list.length) * 100}%"></span></div>`;
  }
  function renderQuiz(list) {
    const panel = $("practicePanel");
    if (state.index >= list.length) {
      const correct = list.filter(item => state.quizAnswers[item.id] === item.quiz.correct).length;
      const percent = Math.round(correct / list.length * 100);
      panel.innerHTML = `<div class="score-card"><span class="tag">快問快答完成</span><div class="score-big">${percent}<small style="font-size:24px">%</small></div><h3>答對 ${correct} / ${list.length} 題</h3><p>這是本站改編練習題的成績，並非國家考試分數。</p><button type="button" class="action-button" id="againButton">重新練習</button></div>`;
      $("againButton").addEventListener("click", resetPosition);
      return;
    }
    const item = list[state.index];
    const picked = state.quizAnswers[item.id];
    const answered = picked !== undefined;
    panel.innerHTML = `${commonTop(item, list)}<h3 class="question">${escapeHtml(item.quiz.q)}</h3><div class="option-grid">${item.quiz.options.map((option, i) =>
      `<button type="button" class="option ${answered && i === item.quiz.correct ? "correct" : ""} ${answered && i === picked && i !== item.quiz.correct ? "wrong" : ""}" data-option="${i}" ${answered ? "disabled" : ""}><span class="letter">${"ABCD"[i]}</span><span>${escapeHtml(option)}</span></button>`
    ).join("")}</div>${answered ? `<div class="feedback ${picked === item.quiz.correct ? "good" : "bad"}"><strong>${picked === item.quiz.correct ? "答對了" : `再記一次：正確答案是 ${"ABCD"[item.quiz.correct]}`}</strong> · ${escapeHtml(item.quiz.explain)}</div>` : ""}<div class="panel-actions"><span class="counter">由 ${item.year} 年${escapeHtml(item.subject)}第 ${item.number} 題主題改編</span><button type="button" class="action-button" id="nextQuiz" ${answered ? "" : "disabled"}>${state.index === list.length - 1 ? "查看成績" : "下一題 →"}</button></div>`;
    panel.querySelectorAll("[data-option]").forEach(button => button.addEventListener("click", () => {
      state.quizAnswers[item.id] = Number(button.dataset.option);
      renderQuiz(list);
    }));
    $("nextQuiz").addEventListener("click", () => { state.index++; renderQuiz(list); });
  }
  function essayRecord(id) {
    if (!state.essays[id]) state.essays[id] = { text: "", checks: [] };
    return state.essays[id];
  }
  function renderEssay(list) {
    const item = list[state.index];
    const paper = paperFor(item);
    const record = essayRecord(item.id);
    const opened = Boolean(state.revealed[item.id]);
    const score = (record.checks || []).length * 6.25;
    $("practicePanel").innerHTML = `${commonTop(item, list)}<h3 class="question">${escapeHtml(item.question)}</h3><label class="filter-label" for="essayText">你的作答</label><textarea id="essayText" class="essay-answer" placeholder="先寫下你的答案，再開啟參考作答。文字會儲存在這台裝置。"></textarea><div class="panel-actions"><a class="paper-link" href="${paper.local}" target="_blank" rel="noopener">查看官方完整試卷 PDF ↗</a><button type="button" class="${opened ? "secondary-button" : "action-button"}" id="revealButton">${opened ? "隱藏參考答案" : "查看參考答案與評閱要點"}</button></div>${opened ? `<div class="answer-box"><span class="tag soft">本站參考作答 · 非官方標準答案</span><h3>參考作答</h3><p>${escapeHtml(item.answer)}</p><div class="rubric-title"><span>對照要點自評 <small>每項 6.25 分</small></span><strong id="essayScore">${score} / 25 分</strong></div><div class="rubric-list">${item.rubric.map((point, i) => `<label class="rubric-item"><input type="checkbox" data-check="${i}" ${(record.checks || []).includes(i) ? "checked" : ""}><span>${escapeHtml(point)}</span></label>`).join("")}</div><p class="counter" style="margin-top:12px">請依自己的實際作答勾選；這是自評分數，不代表正式閱卷結果。</p></div>` : ""}<div class="panel-actions"><button type="button" class="text-button" id="prevEssay" ${state.index === 0 ? "disabled" : ""}>← 上一題</button><span class="counter">已練習 ${Object.values(state.essays).filter(v => v.text && v.text.trim()).length} 題</span><button type="button" class="action-button" id="nextEssay" ${state.index === list.length - 1 ? "disabled" : ""}>下一題 →</button></div>`;
    $("essayText").value = record.text || "";
    $("essayText").addEventListener("input", event => { record.text = event.target.value; saveEssays(); });
    $("revealButton").addEventListener("click", () => { state.revealed[item.id] = !opened; renderEssay(list); });
    $("prevEssay").addEventListener("click", () => { state.index--; renderEssay(list); });
    $("nextEssay").addEventListener("click", () => { state.index++; renderEssay(list); });
    $("practicePanel").querySelectorAll("[data-check]").forEach(input => input.addEventListener("change", () => {
      const number = Number(input.dataset.check);
      const set = new Set(record.checks || []);
      if (input.checked) set.add(number); else set.delete(number);
      record.checks = [...set].sort(); saveEssays();
      $("essayScore").textContent = `${record.checks.length * 6.25} / 25 分`;
    }));
  }
  function renderPapers() {
    $("paperLibrary").innerHTML = `<div class="paper-years">${[113,114,115].map(year => `<article class="paper-year"><h3>${year} 年</h3><ul>${PAPERS.filter(p => p.year === year).map(p => `<li><span>${escapeHtml(p.subject)}</span><span class="paper-actions"><a href="${p.local}" target="_blank" rel="noopener" aria-label="開啟 ${year} 年${escapeHtml(p.subject)}本機 PDF">PDF</a><a href="${p.url.replace(/&/g,"&amp;")}" target="_blank" rel="noopener" aria-label="開啟 ${year} 年${escapeHtml(p.subject)}考選部原始試卷">來源↗</a></span></li>`).join("")}</ul></article>`).join("")}</div>`;
  }
  function render() {
    renderYears(); renderTabs();
    const list = filtered();
    if (!list.length) {
      $("practicePanel").innerHTML = '<div class="empty">這個條件尚無精選練習題。可在下方開啟該年度的官方試卷。</div>';
      return;
    }
    state.index = Math.min(state.index, list.length - 1);
    if (state.mode === "quiz") renderQuiz(list); else renderEssay(list);
  }
  $("subjectFilter").addEventListener("change", event => { state.subject = event.target.value; resetPosition(); });
  $("quizTab").addEventListener("click", () => { state.mode = "quiz"; state.index = 0; render(); });
  $("essayTab").addEventListener("click", () => { state.mode = "essay"; state.index = 0; render(); });
  renderPapers(); render();
})();
