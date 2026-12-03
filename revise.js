const REVISE_SUBJECTS = {
  islamiyat: {
    title: "Islamiyat",
    viewHash: "subject-islamiyat",
    sets: [
      { id: "set-01", label: "Set 01", url: "Islamiyat/set-01.json" },
      { id: "set-02", label: "Set 02", url: "Islamiyat/set-02.json" },
      { id: "set-03", label: "Set 03", url: "Islamiyat/set-03.json" },
      { id: "set-04", label: "Set 04", url: "Islamiyat/set-04.json" },
      { id: "set-05", label: "Set 05", url: "Islamiyat/set-05.json" },
      { id: "set-06", label: "Set 06", url: "Islamiyat/set-06.json" },
    ],
  },
  computer: {
    title: "Computer",
    viewHash: "subject-computer",
    sets: [
      { id: "set-01", label: "Set 01", url: "Computer/set-01.json" },
      { id: "set-02", label: "Set 02", url: "Computer/set-02.json" },
      { id: "set-03", label: "Set 03", url: "Computer/set-03.json" },
      { id: "set-04", label: "Set 04", url: "Computer/set-04.json" },
      { id: "set-05", label: "Set 05", url: "Computer/set-05.json" },
      { id: "set-06", label: "Set 06", url: "Computer/set-06.json" },
      { id: "set-07", label: "Set 07", url: "Computer/set-07.json" },
      { id: "set-08", label: "Set 08", url: "Computer/set-08.json" },
      { id: "set-09", label: "Set 09", url: "Computer/set-09.json" },
      { id: "set-10", label: "Set 10", url: "Computer/set-10.json" },
      { id: "set-11", label: "Set 11", url: "Computer/set-11.json" },
      { id: "set-12", label: "Set 12", url: "Computer/set-12.json" },
      { id: "set-13", label: "Set 13", url: "Computer/set-13.json" },
    ],
  },
  gk: {
    title: "General Knowledge",
    viewHash: "subject-gk",
    sets: [],
  },
  science: {
    title: "Science",
    viewHash: "subject-science",
    sets: [],
  },
  english: {
    title: "English",
    viewHash: "subject-english",
    sets: [],
  },
};

const SET_TILE_COLORS = [
  "tile-blue",
  "tile-green",
  "tile-orange",
  "tile-purple",
  "tile-teal",
  "tile-slate",
  "tile-rose",
];

const params = new URLSearchParams(window.location.search);
const requestedSubject = params.get("subject") || "islamiyat";
const requestedSet = params.get("set") || "";

const reviseState = {
  subject: REVISE_SUBJECTS[requestedSubject] ? requestedSubject : "islamiyat",
  setId: "",
  sets: [],
  items: [],
};

const reviseEls = {
  backLink: document.querySelector("#revise-back-link"),
  exploreLink: document.querySelector("#revise-explore-link"),
  eyebrow: document.querySelector("#revise-eyebrow"),
  title: document.querySelector("#revise-title"),
  count: document.querySelector("#revise-count"),
  setsCard: document.querySelector("#revise-sets-card"),
  setsGrid: document.querySelector("#revise-sets"),
  list: document.querySelector("#revise-list"),
  empty: document.querySelector("#revise-empty"),
};

function extractReviseItem(item) {
  if (!item || typeof item !== "object") return null;
  const question = String(item.Question ?? item.question ?? "").trim();
  if (!question) return null;

  let answer = "";
  const rawCorrect = item.correct;

  if (item.options && typeof item.options === "object") {
    if (
      rawCorrect !== undefined &&
      rawCorrect !== null &&
      Object.prototype.hasOwnProperty.call(item.options, rawCorrect)
    ) {
      answer = String(item.options[rawCorrect] ?? "").trim();
    } else if (rawCorrect !== undefined && rawCorrect !== null) {
      answer = String(rawCorrect).trim();
    }
  } else {
    const optionMap = {};
    for (let i = 1; i <= 4; i += 1) {
      const val = item[`option${i}`] ?? item[`option_${i}`];
      if (val !== undefined) {
        optionMap[`option${i}`] = val;
        optionMap[`option_${i}`] = val;
      }
    }
    if (rawCorrect !== undefined && rawCorrect !== null) {
      const key = String(rawCorrect).trim();
      if (Object.prototype.hasOwnProperty.call(optionMap, key)) {
        answer = String(optionMap[key] ?? "").trim();
      } else {
        answer = key;
      }
    }
  }

  if (!answer) return null;
  return { question, answer };
}

async function fetchSetItems(url) {
  const res = await fetch(url);
  if (!res.ok) return [];
  const text = await res.text();
  const raw = text.trim() ? JSON.parse(text) : [];
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.questions)
      ? raw.questions
      : [];
  return list.map(extractReviseItem).filter(Boolean);
}

function renderSetPicker(config, setsWithCounts) {
  reviseEls.backLink.href = "index.html";
  reviseEls.backLink.textContent = "← Dashboard";
  reviseEls.exploreLink.href = `index.html#${config.viewHash}`;
  reviseEls.eyebrow.textContent = "Subject Wise · Revise";
  reviseEls.title.textContent = `${config.title} — Revise`;
  document.title = `Revise ${config.title}`;

  reviseEls.list.replaceChildren();
  reviseEls.list.classList.add("hidden");

  if (!setsWithCounts.length) {
    reviseEls.count.textContent = "0 sets";
    reviseEls.setsCard.classList.add("hidden");
    reviseEls.empty.textContent =
      "No question sets have been added for this subject yet.";
    reviseEls.empty.classList.remove("hidden");
    return;
  }

  reviseEls.empty.classList.add("hidden");
  reviseEls.count.textContent = `${setsWithCounts.length} ${setsWithCounts.length === 1 ? "set" : "sets"}`;
  reviseEls.setsGrid.replaceChildren();
  reviseEls.setsGrid.setAttribute("aria-label", `${config.title} revise sets`);

  setsWithCounts.forEach((setInfo, index) => {
    const tile = document.createElement("a");
    tile.className = `quiz-tile ${SET_TILE_COLORS[index % SET_TILE_COLORS.length]}`;
    tile.href = `revise.html?subject=${reviseState.subject}&set=${setInfo.id}`;

    const content = document.createElement("span");
    content.className = "tile-content";

    const tag = document.createElement("span");
    tag.className = "tile-tag";
    tag.textContent = "Revise";

    const strong = document.createElement("strong");
    strong.textContent = `${config.title} ${setInfo.label}`;

    const meta = document.createElement("span");
    meta.className = "tile-meta";
    meta.textContent = `${setInfo.count} questions`;

    content.append(tag, strong, meta);

    const badge = document.createElement("span");
    badge.className = "tile-progress";
    badge.textContent = "Revise →";

    tile.append(content, badge);
    reviseEls.setsGrid.append(tile);
  });

  reviseEls.setsCard.classList.remove("hidden");
}

function renderSingleSet(config, setInfo, items) {
  const quizSubject = `${reviseState.subject}-${setInfo.id.replace(/^set-/, "")}`;
  reviseEls.backLink.href = `index.html#${config.viewHash}`;
  reviseEls.backLink.textContent = `← ${config.title}`;
  reviseEls.exploreLink.href = `quiz.html?subject=${quizSubject}`;
  reviseEls.exploreLink.textContent = "Attempt Quiz →";
  reviseEls.eyebrow.textContent = `${config.title} · Read`;
  reviseEls.title.textContent = `${config.title} ${setInfo.label}`;
  reviseEls.count.textContent = `${items.length} questions`;
  document.title = `${config.title} ${setInfo.label} — Read`;

  reviseEls.setsGrid.replaceChildren();
  reviseEls.setsCard.classList.add("hidden");
  reviseEls.list.replaceChildren();

  if (!items.length) {
    reviseEls.list.classList.add("hidden");
    reviseEls.empty.textContent = "No questions have been added to this set yet.";
    reviseEls.empty.classList.remove("hidden");
    return;
  }

  reviseEls.empty.classList.add("hidden");

  const headerRow = document.createElement("div");
  headerRow.className = "revise-sheet-head";

  const headNum = document.createElement("span");
  headNum.textContent = "#";
  const headQuestion = document.createElement("span");
  headQuestion.textContent = "Question";
  const headAnswer = document.createElement("span");
  headAnswer.textContent = "Correct Answer";
  headerRow.append(headNum, headQuestion, headAnswer);
  reviseEls.list.append(headerRow);

  items.forEach((entry, index) => {
    const row = document.createElement("div");
    row.className = "revise-row";

    const num = document.createElement("span");
    num.className = "revise-num";
    num.textContent = String(index + 1).padStart(2, "0");

    const questionEl = document.createElement("span");
    questionEl.className = "revise-question";
    questionEl.textContent = entry.question;

    const answerEl = document.createElement("span");
    answerEl.className = "revise-answer";
    answerEl.textContent = entry.answer;

    row.append(num, questionEl, answerEl);
    reviseEls.list.append(row);
  });

  reviseEls.list.classList.remove("hidden");
}

async function loadRevisePage() {
  const config = REVISE_SUBJECTS[reviseState.subject];
  const matchedSet = config.sets.find((s) => s.id === requestedSet);

  try {
    if (matchedSet) {
      reviseState.setId = matchedSet.id;
      const items = await fetchSetItems(matchedSet.url);
      reviseState.items = items;
      renderSingleSet(config, matchedSet, items);
      return;
    }

    const setsWithCounts = await Promise.all(
      config.sets.map(async (setInfo) => {
        try {
          const items = await fetchSetItems(setInfo.url);
          return { ...setInfo, count: items.length };
        } catch (err) {
          console.warn(`Unable to load ${setInfo.url}:`, err);
          return { ...setInfo, count: 0 };
        }
      })
    );

    reviseState.sets = setsWithCounts;
    renderSetPicker(config, setsWithCounts);
  } catch (err) {
    console.error("Revise loading failed:", err);
    reviseEls.count.textContent = "Error";
    reviseEls.setsCard.classList.add("hidden");
    reviseEls.list.classList.add("hidden");
    reviseEls.empty.textContent = "Questions could not be loaded. Please try again.";
    reviseEls.empty.classList.remove("hidden");
  }
}

loadRevisePage();
