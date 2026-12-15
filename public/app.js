/**
 * CEH Master Study Portal - Interactive Application Engine
 * Supports all 20 modules dynamically via JSON feeds.
 */

let modulesData = [];
let activeModuleId = 1;
let currentModule = null;
let currentQIndex = 0;
let userAnswers = {}; // { qIndex: selectedOptIndex }
let flaggedQuestions = new Set();
let isExamSubmitted = false;
let currentMode = "practice"; // "practice" or "exam"
let timerSeconds = 45 * 60; // 45 min
let timerInterval = null;

// Initialize on Load
window.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  setupGlossaryTooltips();
  setupSwipeNavigation();
  await loadModulesIndex();
  await loadModule(1);
  setupKeyboardShortcuts();
});

// Theme Management (Dark / Light Mode)
function initTheme() {
  const savedTheme = localStorage.getItem("ceh_theme");
  const isDark = savedTheme === "dark";
  if (isDark) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
  updateThemeIcon(isDark);
}

function toggleDarkMode() {
  const isDark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("ceh_theme", isDark ? "dark" : "light");
  updateThemeIcon(isDark);
}

function updateThemeIcon(isDark) {
  const iconEl = document.getElementById("themeToggleIcon");
  if (iconEl) {
    iconEl.textContent = isDark ? "☀️" : "🌙";
  }
}

// LocalStorage Progress Persistence (No Login Required)
function getProgressKey(moduleId) {
  return `ceh_progress_m${moduleId}`;
}

function saveProgress() {
  if (!activeModuleId) return;
  try {
    const payload = {
      currentQIndex,
      userAnswers,
      flaggedQuestions: Array.from(flaggedQuestions),
      isExamSubmitted,
      currentMode
    };
    localStorage.setItem(getProgressKey(activeModuleId), JSON.stringify(payload));
  } catch (e) {
    console.warn("Could not save progress to localStorage:", e);
  }
}

function loadProgress(moduleId) {
  try {
    const raw = localStorage.getItem(getProgressKey(moduleId));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function clearProgress(moduleId) {
  try {
    localStorage.removeItem(getProgressKey(moduleId));
  } catch (e) {
    console.warn("Could not clear progress from localStorage:", e);
  }
}

// Load the 20 Modules Index
async function loadModulesIndex() {
  try {
    const res = await fetch("modules/modules-index.json");
    modulesData = await res.json();
    renderSidebar();
  } catch (err) {
    console.error("Failed to load modules list:", err);
  }
}

// Render the 20-Module Sidebar
function renderSidebar() {
  const container = document.getElementById("moduleNavList");
  container.innerHTML = "";

  modulesData.forEach((mod) => {
    const isActive = mod.id === activeModuleId;
    const isReady = mod.status === "ready";

    const item = document.createElement("button");
    item.className = `w-full text-left p-2.5 rounded-xl transition flex items-center justify-between gap-2.5 ${
      isActive
        ? "bg-indigo-50 border border-indigo-200/80 text-indigo-900 font-bold shadow-2xs"
        : isReady
        ? "hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
        : "opacity-60 text-slate-400 hover:bg-slate-50 cursor-pointer"
    }`;

    item.onclick = () => {
      if (isReady) {
        loadModule(mod.id);
        if (window.innerWidth < 1024) toggleSidebar();
      } else {
        alert(`${mod.title} questions will be added soon! Currently Module 1 is fully active.`);
      }
    };

    item.innerHTML = `
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="text-base shrink-0">${mod.icon}</span>
        <div class="truncate">
          <div class="text-[10px] font-mono uppercase tracking-wider text-slate-400">${mod.code}</div>
          <div class="text-xs truncate ${isActive ? 'text-indigo-950 font-bold' : 'text-slate-700'}">${mod.title}</div>
        </div>
      </div>
      <div class="shrink-0 text-right">
        ${
          isReady
            ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">${mod.questionsCount} Qs</span>`
            : `<span class="text-[9px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-400">Soon</span>`
        }
      </div>
    `;

    container.appendChild(item);
  });
}

// Load a Specific Module (e.g. Module 1)
async function loadModule(moduleId) {
  try {
    activeModuleId = moduleId;
    const padId = moduleId.toString().padStart(2, "0");
    const res = await fetch(`modules/module-${padId}.json`);
    currentModule = await res.json();

    // Restore saved progress from localStorage if available
    const saved = loadProgress(moduleId);
    if (saved) {
      currentQIndex = typeof saved.currentQIndex === "number" ? saved.currentQIndex : 0;
      userAnswers = saved.userAnswers || {};
      flaggedQuestions = new Set(saved.flaggedQuestions || []);
      isExamSubmitted = Boolean(saved.isExamSubmitted);
      if (saved.currentMode) currentMode = saved.currentMode;
    } else {
      currentQIndex = 0;
      userAnswers = {};
      flaggedQuestions.clear();
      isExamSubmitted = false;
    }
    timerSeconds = (currentModule.durationMinutes || 45) * 60;

    // Update Header tags
    document.getElementById("moduleCodeTag").textContent = currentModule.code || currentModule.moduleCode || `M${moduleId.toString().padStart(2, '0')}`;
    document.getElementById("moduleTitleTag").textContent = currentModule.title;

    // Update Passing Threshold Card dynamically
    const totalQ = currentModule.questions.length;
    const passingThreshold = Math.ceil(totalQ * 0.7);
    const passLabel = document.getElementById("passingMarkLabel");
    if (passLabel) passLabel.textContent = `70% (${passingThreshold}/${totalQ})`;

    renderSidebar();
    renderQuestionPalette();
    loadQuestion(currentQIndex);
    startTimer();
    updateAnsweredSummary();
  } catch (err) {
    console.error("Failed to load module questions:", err);
  }
}

// Load Question into Card
function loadQuestion(idx) {
  if (!currentModule || !currentModule.questions[idx]) return;
  currentQIndex = idx;
  const q = currentModule.questions[idx];
  if (currentMode === "practice" && userAnswers[idx] !== undefined) {
    document.getElementById("explanationContainer").setAttribute("data-revealed", "true");
  }
  saveProgress();

  // Update Metadata
  document.getElementById("qNumberDisplay").textContent = `Question ${String(idx + 1).padStart(2, "0")} of ${currentModule.questions.length}`;
  document.getElementById("currentCategoryTag").textContent = q.category;
  document.getElementById("qPromptDisplay").innerHTML = highlightGlossaryTerms(escapeHtml(q.prompt));

  // Flag state
  const isFlagged = flaggedQuestions.has(idx);
  const flagIcon = document.getElementById("flagIcon");
  const flagText = document.getElementById("flagText");
  flagIcon.setAttribute("fill", isFlagged ? "#f59e0b" : "none");
  flagIcon.setAttribute("stroke", isFlagged ? "#d97706" : "currentColor");
  flagText.textContent = isFlagged ? "Flagged" : "Flag";
  flagText.className = isFlagged ? "text-amber-600 font-bold" : "text-slate-600";

  // Options List
  const optionsList = document.getElementById("optionsList");
  optionsList.innerHTML = "";
  const letters = ["A", "B", "C", "D"];

  q.options.forEach((optText, optIdx) => {
    const isSelected = userAnswers[idx] === optIdx;
    const optCard = document.createElement("div");
    optCard.className = getOptionCardClass(idx, optIdx);
    optCard.onclick = () => selectOption(optIdx);

    optCard.innerHTML = `
      <div class="flex items-start gap-3.5">
        <div class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 mt-0.5 border transition ${
          isSelected
            ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
            : "bg-slate-100 border-slate-200 text-slate-600 group-hover:bg-slate-200"
        }">
          ${letters[optIdx]}
        </div>
        <div class="text-xs sm:text-sm font-medium leading-relaxed pt-0.5">${highlightGlossaryTerms(escapeHtml(optText))}</div>
      </div>
    `;

    optionsList.appendChild(optCard);
  });

  // Handle Explanation Box
  const expBox = document.getElementById("explanationContainer");
  const shouldShowExp = isExamSubmitted || (currentMode === "practice" && expBox.getAttribute("data-revealed") === "true");

  if (shouldShowExp) {
    showExplanationContent(idx);
  } else {
    expBox.classList.add("hidden");
  }

  // Update Prev / Next Buttons
  document.getElementById("prevBtn").disabled = idx === 0;
  document.getElementById("nextBtn").innerHTML =
    idx === currentModule.questions.length - 1
      ? `<span>Finish Exam</span> <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>`
      : `<span>Next</span> <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>`;

  renderQuestionPalette();
}

// Option Styling based on State
function getOptionCardClass(qIdx, optIdx) {
  let base = "group p-4 rounded-xl border text-left transition cursor-pointer ";
  const isSelected = userAnswers[qIdx] === optIdx;

  if (isExamSubmitted) {
    const isCorrect = optIdx === currentModule.questions[qIdx].answer;
    if (isCorrect) {
      return base + "border-emerald-300 bg-emerald-50/80 text-emerald-950 ring-1 ring-emerald-400 font-semibold";
    }
    if (isSelected && !isCorrect) {
      return base + "border-rose-300 bg-rose-50/80 text-rose-950 ring-1 ring-rose-400 font-semibold";
    }
    return base + "border-slate-200/80 bg-white text-slate-400 opacity-60";
  }

  if (isSelected) {
    return base + "border-indigo-600 bg-indigo-50/60 text-indigo-950 ring-1 ring-indigo-500 shadow-xs";
  }

  return base + "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70 text-slate-700";
}

// Select an Option
function selectOption(optIdx) {
  if (isExamSubmitted) return;
  userAnswers[currentQIndex] = optIdx;
  updateAnsweredSummary();

  // If in practice mode, auto reveal explanation on answer
  if (currentMode === "practice") {
    document.getElementById("explanationContainer").setAttribute("data-revealed", "true");
  }

  loadQuestion(currentQIndex);
}

// Toggle Explanation Manually
function toggleExplanation() {
  const expBox = document.getElementById("explanationContainer");
  if (expBox.classList.contains("hidden")) {
    expBox.setAttribute("data-revealed", "true");
    showExplanationContent(currentQIndex);
  } else {
    expBox.removeAttribute("data-revealed");
    expBox.classList.add("hidden");
  }
}

// Helper to escape HTML characters safely
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Generate Rich, Multi-Section Explanation UI
function formatExplanation(q, letters) {
  if (!q.explanation) {
    return "<p class='text-slate-500 italic p-3 bg-white rounded-xl border border-slate-200'>No explanation provided for this question.</p>";
  }

  // If structured explanation object
  if (typeof q.explanation === "object" && q.explanation !== null) {
    const exp = q.explanation;
    let html = '<div class="space-y-3.5">';

    // 1. Executive Summary
    if (exp.summary) {
      html += `
        <div class="p-3.5 bg-white rounded-xl border border-slate-200/90 font-medium text-slate-800 text-xs sm:text-sm shadow-2xs leading-relaxed flex items-start gap-2.5">
          <span class="text-indigo-600 font-bold text-base mt-[-2px]">🎯</span>
          <div>${escapeHtml(exp.summary)}</div>
        </div>`;
    }

    // 2. Core Concept (Plain English)
    if (exp.concept) {
      html += `
        <div class="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-xl">
          <div class="flex items-center gap-1.5 text-blue-900 font-bold text-xs uppercase tracking-wider mb-1.5">
            <span>💡</span> <span>Core Concept (Plain English)</span>
          </div>
          <p class="text-blue-950/90 text-xs sm:text-sm leading-relaxed whitespace-pre-line">${escapeHtml(exp.concept)}</p>
        </div>`;
    }

    // 3. Real-World & Software / Game Dev Analogy
    if (exp.analogy) {
      html += `
        <div class="p-3.5 bg-purple-50/70 border border-purple-200/80 rounded-xl">
          <div class="flex items-center gap-1.5 text-purple-900 font-bold text-xs uppercase tracking-wider mb-1.5">
            <span>🎮</span> <span>Real-World & Software Analogy</span>
          </div>
          <p class="text-purple-950/90 text-xs sm:text-sm leading-relaxed whitespace-pre-line">${escapeHtml(exp.analogy)}</p>
        </div>`;
    }

    // 4. Why Option X is Correct
    if (exp.whyCorrect) {
      html += `
        <div class="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl">
          <div class="flex items-center gap-1.5 text-emerald-900 font-bold text-xs uppercase tracking-wider mb-1.5">
            <span>✅</span> <span>Why Option ${letters[q.answer]} is Correct</span>
          </div>
          <p class="text-emerald-950/90 text-xs sm:text-sm leading-relaxed">${escapeHtml(exp.whyCorrect)}</p>
        </div>`;
    }

    // 5. Why Other Options are Traps
    if (exp.whyIncorrect) {
      let wrongItems = "";
      if (typeof exp.whyIncorrect === "object") {
        wrongItems = Object.entries(exp.whyIncorrect)
          .map(([optKey, optText]) => `
            <li class="leading-relaxed">
              <strong class="font-bold text-amber-900">Option ${escapeHtml(optKey)}:</strong> 
              <span class="text-amber-950/90">${escapeHtml(optText)}</span>
            </li>`)
          .join("");
      } else {
        wrongItems = `<li>${escapeHtml(exp.whyIncorrect)}</li>`;
      }
      html += `
        <div class="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-xl">
          <div class="flex items-center gap-1.5 text-amber-900 font-bold text-xs uppercase tracking-wider mb-2">
            <span>⚠️</span> <span>Exam Traps: Why the Other Options are Wrong</span>
          </div>
          <ul class="text-xs sm:text-sm space-y-2 list-disc list-inside leading-relaxed">${wrongItems}</ul>
        </div>`;
    }

    // 6. CEH Exam Tip / Memory Hook
    if (exp.examTip) {
      html += `
        <div class="p-3.5 bg-indigo-50/90 border border-indigo-200/90 rounded-xl flex items-start gap-2.5 shadow-2xs">
          <span class="text-base leading-none mt-0.5">📌</span>
          <div class="text-indigo-950 text-xs sm:text-sm leading-relaxed">
            <strong class="font-bold text-indigo-900">CEH Exam Memory Hook:</strong> ${escapeHtml(exp.examTip)}
          </div>
        </div>`;
    }

    html += '</div>';
    return html;
  }

  // Fallback for simple string
  return `<div class="p-3.5 bg-white rounded-xl border border-slate-200 text-slate-700 text-xs sm:text-sm leading-relaxed">${escapeHtml(q.explanation)}</div>`;
}

// Populate Explanation Content
function showExplanationContent(idx) {
  const q = currentModule.questions[idx];
  const expBox = document.getElementById("explanationContainer");
  const userAns = userAnswers[idx];
  const isCorrect = userAns === q.answer;
  const letters = ["A", "B", "C", "D"];

  const header = document.getElementById("explanationHeader");
  if (userAns !== undefined) {
    header.innerHTML = isCorrect
      ? `<span class="text-emerald-700 flex items-center gap-1.5 font-bold"><svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg> Correct! Option ${letters[q.answer]}: ${escapeHtml(q.options[q.answer])}</span>`
      : `<span class="text-rose-700 flex items-center gap-1.5 font-bold"><svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/></svg> Incorrect (You chose ${letters[userAns]}). Correct answer is Option ${letters[q.answer]}: ${escapeHtml(q.options[q.answer])}</span>`;
  } else {
    header.innerHTML = `<span class="text-indigo-700 font-bold flex items-center gap-1.5"><span>📘</span> Official Correct Answer: Option ${letters[q.answer]} — ${escapeHtml(q.options[q.answer])}</span>`;
  }

  document.getElementById("explanationBody").innerHTML = highlightGlossaryTerms(formatExplanation(q, letters));
  document.getElementById("examObjectiveRef").textContent = q.ref || "Official CEH Blueprint";
  expBox.classList.remove("hidden");
}

// Render the 30-Question Grid
function renderQuestionPalette() {
  const grid = document.getElementById("paletteGrid");
  if (!currentModule || !grid) return;
  grid.innerHTML = "";

  currentModule.questions.forEach((q, idx) => {
    const btn = document.createElement("button");
    btn.textContent = idx + 1;
    btn.className = getPaletteBtnClass(idx);
    btn.onclick = () => loadQuestion(idx);
    grid.appendChild(btn);
  });

  const answeredCount = Object.keys(userAnswers).length;
  document.getElementById("gridProgressText").textContent = `${answeredCount}/${currentModule.questions.length}`;

  // Update progress bar
  const pct = (answeredCount / currentModule.questions.length) * 100;
  const bar = document.getElementById("thresholdBar");
  if (bar) bar.style.width = `${pct}%`;
}

function getPaletteBtnClass(idx) {
  let base = "h-8 text-xs font-mono font-bold rounded-lg border transition cursor-pointer flex items-center justify-center ";

  if (idx === currentQIndex) {
    return base + "border-indigo-600 bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-200";
  }

  if (isExamSubmitted) {
    const isCorrect = userAnswers[idx] === currentModule.questions[idx].answer;
    if (isCorrect) return base + "border-emerald-300 bg-emerald-100 text-emerald-800";
    return base + "border-rose-300 bg-rose-100 text-rose-800";
  }

  if (flaggedQuestions.has(idx)) {
    return base + "border-amber-300 bg-amber-100 text-amber-800 font-extrabold";
  }

  if (userAnswers[idx] !== undefined) {
    return base + "border-indigo-200 bg-indigo-50 text-indigo-700 font-extrabold";
  }

  return base + "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50";
}

// Flag Toggle
function toggleFlag() {
  if (flaggedQuestions.has(currentQIndex)) {
    flaggedQuestions.delete(currentQIndex);
  } else {
    flaggedQuestions.add(currentQIndex);
  }
  loadQuestion(currentQIndex);
}

// Jump to Flagged
function jumpToFlagged() {
  for (let i = 0; i < currentModule.questions.length; i++) {
    if (flaggedQuestions.has(i)) {
      loadQuestion(i);
      return;
    }
  }
  alert("No questions are currently flagged for review.");
}

// Navigate Next / Prev
function navigate(step) {
  const target = currentQIndex + step;
  if (target >= currentModule.questions.length) {
    submitExam();
  } else if (target >= 0) {
    document.getElementById("explanationContainer").removeAttribute("data-revealed");
    loadQuestion(target);
  }
}

// Set Study Mode
function setMode(mode) {
  currentMode = mode;
  const pBtn = document.getElementById("modePracticeBtn");
  const eBtn = document.getElementById("modeExamBtn");
  const tBox = document.getElementById("timerContainer");

  if (mode === "practice") {
    pBtn.className = "px-3 py-1 rounded-lg bg-white text-indigo-700 shadow-xs transition cursor-pointer";
    eBtn.className = "px-3 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition cursor-pointer";
    tBox.classList.add("hidden");
  } else {
    eBtn.className = "px-3 py-1 rounded-lg bg-white text-indigo-700 shadow-xs transition cursor-pointer";
    pBtn.className = "px-3 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition cursor-pointer";
    tBox.classList.remove("hidden");
  }

  loadQuestion(currentQIndex);
}

// Start Timer
function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (currentMode === "practice") return;

    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      submitExam();
      return;
    }

    timerSeconds--;
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    const display = document.getElementById("timerDisplay");
    display.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    if (timerSeconds < 300) {
      display.classList.add("text-rose-600");
    }
  }, 1000);
}

function updateAnsweredSummary() {
  const answered = Object.keys(userAnswers).length;
  document.getElementById("answeredBadge").textContent = `${answered} / ${currentModule.questions.length} Answered`;
}

// Submit Exam
function submitExam() {
  if (!isExamSubmitted) {
    const answered = Object.keys(userAnswers).length;
    if (answered < currentModule.questions.length) {
      const confirmSubmit = confirm(`You have answered ${answered} of ${currentModule.questions.length} questions. Are you ready to submit and calculate your grade?`);
      if (!confirmSubmit) return;
    }
  }

  isExamSubmitted = true;
  clearInterval(timerInterval);

  let correctCount = 0;
  const categoryStats = {};

  currentModule.questions.forEach((q, idx) => {
    if (!categoryStats[q.category]) {
      categoryStats[q.category] = { total: 0, correct: 0 };
    }
    categoryStats[q.category].total++;

    if (userAnswers[idx] === q.answer) {
      correctCount++;
      categoryStats[q.category].correct++;
    }
  });

  const percentage = ((correctCount / currentModule.questions.length) * 100).toFixed(1);
  const isPass = percentage >= currentModule.passingScore;

  // Update Modal Content
  document.getElementById("finalScoreText").textContent = `${correctCount}/${currentModule.questions.length}`;
  document.getElementById("finalPercentText").textContent = `${percentage}%`;

  const statusText = document.getElementById("finalStatusText");
  const resultTitle = document.getElementById("resultTitle");
  const resultIcon = document.getElementById("resultIcon");

  if (isPass) {
    statusText.textContent = "PASSED";
    statusText.className = "text-2xl font-black text-emerald-600";
    resultTitle.textContent = "Congratulations! You Passed!";
    resultIcon.innerHTML = "🏆";
    resultIcon.className = "w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-4 bg-emerald-50 border border-emerald-100 text-emerald-600 shadow-sm";
  } else {
    statusText.textContent = "FAILED";
    statusText.className = "text-2xl font-black text-rose-600";
    resultTitle.textContent = "Study Review Required";
    resultIcon.innerHTML = "⚠️";
    resultIcon.className = "w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-4 bg-rose-50 border border-rose-100 text-rose-600 shadow-sm";
  }

  // Render Domain Breakdown
  const catContainer = document.getElementById("categoryBreakdown");
  catContainer.innerHTML = "<div class='font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-1'>Domain Performance</div>";
  for (const [cat, data] of Object.entries(categoryStats)) {
    const catPct = Math.round((data.correct / data.total) * 100);
    catContainer.innerHTML += `
      <div class="flex items-center justify-between py-1 border-b border-slate-50 last:border-0">
        <span class="text-slate-600 truncate max-w-[200px]">${cat}</span>
        <span class="font-mono font-bold ${catPct >= 70 ? 'text-emerald-600' : 'text-rose-600'}">${data.correct}/${data.total} (${catPct}%)</span>
      </div>
    `;
  }

  document.getElementById("resultsModal").classList.remove("hidden");
  renderQuestionPalette();
  loadQuestion(currentQIndex);
}

function closeResultsAndReview() {
  document.getElementById("resultsModal").classList.add("hidden");
  loadQuestion(0);
}

function resetCurrentQuiz() {
  if (confirm("Reset the current module test and clear all responses?")) {
    userAnswers = {};
    flaggedQuestions.clear();
    isExamSubmitted = false;
    clearProgress(activeModuleId);
    timerSeconds = (currentModule.durationMinutes || 45) * 60;
    document.getElementById("resultsModal").classList.add("hidden");
    document.getElementById("explanationContainer").removeAttribute("data-revealed");
    startTimer();
    loadQuestion(0);
  }
}

// Keyboard Controls
function setupKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    const modalHidden = document.getElementById("resultsModal").classList.contains("hidden");
    if (modalHidden) {
      if (e.key === "ArrowRight") navigate(1);
      if (e.key === "ArrowLeft") navigate(-1);
      if (["1", "a", "A"].includes(e.key)) selectOption(0);
      if (["2", "b", "B"].includes(e.key)) selectOption(1);
      if (["3", "c", "C"].includes(e.key)) selectOption(2);
      if (["4", "d", "D"].includes(e.key)) selectOption(3);
      if (["f", "F"].includes(e.key)) toggleFlag();
    }
  });
}

// Mobile Sidebar Toggle
function toggleSidebar() {
  const sb = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const isClosed = sb.classList.contains("-translate-x-full");

  if (isClosed) {
    sb.classList.remove("-translate-x-full");
    overlay.classList.remove("hidden");
  } else {
    sb.classList.add("-translate-x-full");
    overlay.classList.add("hidden");
  }
}


// =========================================================================
// Interactive Hover Glossary Dictionary & Tooltip Engine
// =========================================================================
const GLOSSARY_TERMS = {
  "CIA Triad": "The three core pillars of cybersecurity: Confidentiality (privacy), Integrity (accuracy), and Availability (uptime).",
  "Confidentiality": "Keeping sensitive data secret so only authorized people can read or view it.",
  "Integrity": "Ensuring data stays accurate, complete, and untampered with—nobody secretly changed it.",
  "Availability": "Making sure systems, servers, and data stay online and accessible whenever real users need them.",
  "Non-repudiation": "Proof that someone definitely sent a message or signed a file, so they cannot deny it later.",
  "Asymmetric": "Encryption that uses two linked keys: a public key anyone can see, and a secret private key.",
  "Private Key": "A secret cryptographic key kept only by its owner to decrypt data or create digital signatures.",
  "Digital Signature": "A mathematical stamp created with a private key that proves who sent a file and that it wasn't altered.",
  "DDoS": "Distributed Denial of Service—flooding a server with traffic from many bots at once to crash it.",
  "SYN-flood": "A flood attack that sends tons of half-open connection requests to exhaust a server's memory.",
  "Load Balancer": "A server or device that distributes incoming network traffic evenly across multiple backend servers.",
  "VLAN": "Virtual Local Area Network—a way to logically split one physical network into isolated segments.",
  "Active Directory": "Microsoft's central directory service that manages all users, computers, and permissions in a corporate network.",
  "Domain Controller": "The master Windows server in Active Directory that verifies logins and enforces security rules.",
  "Pivoting": "Using one hacked computer as a stepping stone to attack other hidden computers inside the same network.",
  "Lateral Movement": "Moving deeper from one compromised machine to other systems inside a network to find high-value targets.",
  "Zero-Day": "A brand-new software bug that hackers know about before the vendor has created or released a patch.",
  "Payload": "The actual malicious code (like ransomware or a backdoor) delivered and run after an exploit succeeds.",
  "Shellcode": "A tiny piece of machine code used as a payload to give an attacker a command-line shell on a target.",
  "Buffer Overflow": "Writing more data into a memory buffer than it can hold, spilling over and hijacking program execution.",
  "PII": "Personally Identifiable Information—any data that can identify a real person (name, SSN, address, phone).",
  "Doxing": "Publicly posting someone's private personal information online to harass or intimidate them.",
  "Passive Reconnaissance": "Gathering public info about a target (via Google, WHOIS, LinkedIn) without sending a single packet to their servers.",
  "Active Reconnaissance": "Directly probing a target's servers or network to gather info, which can leave footprints in their logs.",
  "Reconnaissance": "The first phase of hacking: gathering as much intelligence about a target as possible before attacking.",
  "Google Dorks": "Advanced Google search operators (like site: or filetype:) used to find exposed files and sensitive info.",
  "WHOIS": "A public database lookup that shows who owns a domain name, when it was registered, and their contact info.",
  "Metasploit": "A popular penetration testing framework packed with ready-to-use exploits and payloads.",
  "SMB": "Server Message Block—a Windows network protocol used for sharing files, printers, and ports (port 445).",
  "Rootkit": "Stealthy malware that hides deep inside an OS to give an attacker secret permanent admin access.",
  "Timestomp": "A technique that alters file creation/modification dates so malicious files blend in with old system files.",
  "Advanced Persistent Threat": "A highly skilled, often state-sponsored hacking group that stays hidden inside a network for months or years.",
  "APT": "Advanced Persistent Threat—an elite, well-funded hacking group focused on long-term espionage or sabotage.",
  "Operational Security": "OPSEC—strict habits and practices used to hide your identity, tools, and intentions from defenders.",
  "OPSEC": "Operational Security—practices used to avoid leaving clues or getting caught during an operation.",
  "Script Kiddie": "An unskilled attacker who runs pre-made hacking tools downloaded from the internet without understanding how they work.",
  "Cyberterrorist": "An attacker who uses cyberattacks to cause mass fear, physical destruction, or harm to critical infrastructure.",
  "Supply Chain": "Attacking an organization by compromising a trusted third-party vendor, library, or software update they use.",
  "Remote Code Execution": "RCE—a critical flaw that lets an attacker run their own commands on your server from anywhere in the world.",
  "RCE": "Remote Code Execution—running arbitrary commands on a remote machine without authorization.",
  "Security Misconfiguration": "Leaving systems insecure due to default passwords, unnecessary open ports, or sloppy settings.",
  "Black-Box": "Testing a system with zero inside knowledge—simulating a real external hacker starting from scratch.",
  "White-Box": "Testing a system with full inside knowledge, including source code, network maps, and credentials.",
  "Grey-Box": "Testing a system with partial knowledge, like having a standard user login to test privilege escalation.",
  "Rules of Engagement": "RoE—the signed legal contract defining exact IPs, hours, and limits for an authorized penetration test.",
  "Single Loss Expectancy": "SLE—the exact dollar amount lost if a single security incident happens once (Asset Value × Exposure Factor).",
  "SLE": "Single Loss Expectancy—how much money you lose in one single incident.",
  "Annualized Rate of Occurrence": "ARO—how many times a specific security incident is expected to happen in one year.",
  "ARO": "Annualized Rate of Occurrence—the estimated yearly frequency of an attack or failure.",
  "Annualized Loss Expectancy": "ALE—the expected yearly financial loss from a risk (SLE × ARO).",
  "ALE": "Annualized Loss Expectancy—the average amount of money a risk will cost you per year.",
  "Risk Transference": "Shifting the financial burden of a risk to someone else, such as buying cyber insurance.",
  "PCI-DSS": "Payment Card Industry Data Security Standard—mandatory security rules for any business handling credit/debit cards.",
  "GDPR": "General Data Protection Regulation—strict European Union privacy law with a 72-hour breach reporting rule.",
  "HIPAA": "US law that strictly protects patient medical and healthcare records.",
  "SUID": "Set User ID—a Linux permission ('s' bit) that lets a program run with the file owner's (often root) privileges.",
  "Large Language Model": "LLM—an AI model (like GPT or Gemini) trained on massive text to understand and generate human language.",
  "LLM": "Large Language Model—an AI system trained on huge text datasets to understand and generate language.",
  "Indirect Prompt Injection": "Hiding malicious AI instructions inside an external file or webpage so the AI executes them when reading it.",
  "Prompt Injection": "Tricking an AI model into ignoring its safety rules and following an attacker's hidden instructions.",
  "Model Inversion": "Repeatedly querying an AI API to reverse-engineer and reconstruct its private training data.",
  "Membership Inference": "Figuring out whether a specific person's record was used inside an AI model's private training dataset.",
  "Insecure Output Handling": "Passing raw, unchecked AI-generated text straight into a shell, database, or browser where it can run malicious code.",
  "Data Poisoning": "Sneaking corrupted or rigged examples into an AI's training data so it learns a hidden backdoor.",
  "NIST AI RMF": "A US government framework (GOVERN, MAP, MEASURE, MANAGE) for managing Artificial Intelligence risks.",
  "Cyber Kill Chain": "Lockheed Martin's 7-step linear model of a cyberattack—break any single step to stop the attack.",
  "MITRE ATT&CK": "A massive, real-world matrix mapping out the exact tactics and techniques hackers use.",
  "Diamond Model": "An incident analysis framework connecting four corners: Adversary, Capability, Infrastructure, and Victim.",
  "GAN": "Generative Adversarial Network—two neural networks competing against each other to create ultra-realistic fakes.",
  "Deepfake": "AI-generated fake audio, video, or images that realistically impersonate a real person.",
  "Vishing": "Voice Phishing—scamming people over a phone call (now often using AI-cloned voices).",
  "Polymorphic": "Malware that automatically rewrites its own code every time it spreads so antivirus signatures can't catch it.",
  "Obfuscates": "Intentionally scrambles or hides code so humans and security scanners can't easily read it.",
  "Excessive Agency": "Giving an AI agent too many permissions or dangerous tools without requiring human approval.",
  "Exfiltrate": "Secretly stealing and transferring data out of a compromised network to an attacker's server.",
  "Vulnerability": "A weakness or bug in software, hardware, or processes that an attacker can exploit.",
  "Exploit": "A piece of code or technique that takes advantage of a vulnerability to break into a system.",
  "Motive": "The reason or incentive (money, politics, revenge) driving an attacker to target an organization.",
  "Attack Surface": "All the exposed entry points (open ports, APIs, forms) where an attacker could try to break in.",
  "Enumeration": "Actively pulling detailed lists of usernames, shares, and services from a target system.",
  "Phishing": "Sending fake emails or messages pretending to be trusted to steal passwords or trick users into clicking links.",
  "Typosquatting": "Registering misspelled domain names (like goolge.com) to catch people who type a URL wrong.",
  "Defacement": "Hacking a website to replace its homepage with the attacker's own message or graffiti.",
  "Bluejacking": "Sending unsolicited messages to nearby devices over Bluetooth.",
  "DNS Amplification": "A DDoS trick that sends tiny requests to public DNS servers so they blast huge replies at a victim.",
  "Session Hijacking": "Stealing a user's active session cookie or token to take over their logged-in account.",
  "Cross-Site Scripting": "XSS—injecting malicious JavaScript into a website so it runs in other users' browsers.",
  "SQL Injection": "Tricking a database into running attacker SQL commands by typing malicious code into an input field.",
  "Biometric": "Authentication using unique physical traits like fingerprints, face scans, or iris patterns."
};

const _sortedGlossaryKeys = Object.keys(GLOSSARY_TERMS).sort((a, b) => b.length - a.length);
const _glossaryRegex = new RegExp(
  "\\b(" + _sortedGlossaryKeys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b",
  "gi"
);

function highlightGlossaryTerms(htmlText) {
  if (!htmlText) return "";
  // Split by HTML tags so we only replace inside plain text segments
  const parts = String(htmlText).split(/(<[^>]+>)/g);
  return parts.map(part => {
    if (part.startsWith("<")) return part;
    return part.replace(_glossaryRegex, (match) => {
      const canonical = _sortedGlossaryKeys.find(k => k.toLowerCase() === match.toLowerCase());
      if (!canonical) return match;
      return `<span class="glossary-term" data-term="${escapeHtml(canonical)}">${match}</span>`;
    });
  }).join("");
}

function setupGlossaryTooltips() {
  const tooltip = document.getElementById("glossaryTooltip");
  const termEl = document.getElementById("glossaryTooltipTerm");
  const defEl = document.getElementById("glossaryTooltipDef");
  if (!tooltip || !termEl || !defEl) return;

  let activeTarget = null;

  document.addEventListener("mouseover", (e) => {
    const target = e.target.closest(".glossary-term");
    if (!target) return;

    const termKey = target.getAttribute("data-term");
    const definition = GLOSSARY_TERMS[termKey];
    if (!definition) return;

    activeTarget = target;
    termEl.textContent = termKey;
    defEl.textContent = definition;
    tooltip.classList.remove("hidden");

    // Position smartly near the hovered word
    const rect = target.getBoundingClientRect();
    const tipRect = tooltip.getBoundingClientRect();
    const margin = 10;

    let top = rect.bottom + margin;
    if (top + tipRect.height > window.innerHeight - 12) {
      top = rect.top - tipRect.height - margin;
    }
    let left = rect.left;
    if (left + tipRect.width > window.innerWidth - 12) {
      left = window.innerWidth - tipRect.width - 12;
    }
    if (left < 12) left = 12;

    tooltip.style.top = `${Math.max(8, top)}px`;
    tooltip.style.left = `${left}px`;
  });

  document.addEventListener("mouseout", (e) => {
    const target = e.target.closest(".glossary-term");
    if (target && target === activeTarget) {
      activeTarget = null;
      tooltip.classList.add("hidden");
    }
  });

  window.addEventListener("scroll", () => {
    if (activeTarget) {
      activeTarget = null;
      tooltip.classList.add("hidden");
    }
  }, true);
}

// =========================================================================
// Mobile Touch Swipe Navigation (Swipe Left = Next, Swipe Right = Previous)
// =========================================================================
function setupSwipeNavigation() {
  let touchStartX = 0;
  let touchStartY = 0;

  document.addEventListener("touchstart", (e) => {
    if (e.changedTouches && e.changedTouches.length > 0) {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    }
  }, { passive: true });

  document.addEventListener("touchend", (e) => {
    const modal = document.getElementById("resultsModal");
    if (modal && !modal.classList.contains("hidden")) return;
    if (!e.changedTouches || e.changedTouches.length === 0) return;

    const deltaX = e.changedTouches[0].screenX - touchStartX;
    const deltaY = e.changedTouches[0].screenY - touchStartY;

    // Only trigger on clear horizontal swipes (>60px) that aren't vertical scrolls
    if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      if (deltaX < 0) {
        navigate(1); // Swipe left -> Next question
      } else {
        navigate(-1); // Swipe right -> Previous question
      }
    }
  }, { passive: true });
}
