const STORAGE_KEY = "academic-quiz-progress-v1";

const DATA_URLS = {
  pakistan: "data/Pakistan_Studies_MCQs_200.json",
  geography: "data/Geography_of_Pakistan_MCQs.json",
  dailydose: "data/dailydose.json",
  pastpapers: "data/Pastpapers.json",
  motorway: "data/Motorway.json",
  computer: "data/Computer.json",
  mixmcqs: "data/MixMcqs.json",
  "asf-01": "ASF_bank/asf-01.json",
  "asf-02": "ASF_bank/asf-02.json",
  "asf-03": "ASF_bank/asf-03.json",
  "asf-04": "ASF_bank/asf-04.json",
  "asf-05": "ASF_bank/asf-05.json",
  "asf-06": "ASF_bank/asf-06.json",
  "asf-07": "ASF_bank/asf-07.json",
  "asf-08": "ASF_bank/asf-08.json",
  "asf-09": "ASF_bank/asf-09.json",
  "asf-most-repeated": "ASF_bank/asf_most_repeated.json",
  "asf-repeated-02": "ASF_bank/repeated-02.json",
  "asf-repeated-03": "ASF_bank/repeated-03.json",
  "asf-repeated-04": "ASF_bank/repeated-04.json",
  "islamiyat-01": "Islamiyat/set-01.json",
  "islamiyat-02": "Islamiyat/set-02.json",
  "islamiyat-03": "Islamiyat/set-03.json",
  "islamiyat-04": "Islamiyat/set-04.json",
  "islamiyat-05": "Islamiyat/set-05.json",
  "islamiyat-06": "Islamiyat/set-06.json",
  "computer-01": "Computer/set-01.json",
  "computer-02": "Computer/set-02.json",
  "computer-03": "Computer/set-03.json",
  "computer-04": "Computer/set-04.json",
  "computer-05": "Computer/set-05.json",
  "computer-06": "Computer/set-06.json",
  "computer-07": "Computer/set-07.json",
  "computer-08": "Computer/set-08.json",
  "computer-09": "Computer/set-09.json",
  "computer-10": "Computer/set-10.json",
  "computer-11": "Computer/set-11.json",
  "computer-12": "Computer/set-12.json",
  "computer-13": "Computer/set-13.json",
};

const state = {
  quizzes: {},
  subject: new URLSearchParams(window.location.search).get("subject") || "pakistan",
  currentIndex: 0,
  indices: {},
  answers: {},
};

const elements = {
  progressLabel: document.querySelector("#progress-label"),
  progressPercent: document.querySelector("#progress-percent"),
  progressFill: document.querySelector("#progress-fill"),
  correctCount: document.querySelector("#correct-count"),
  wrongCount: document.querySelector("#wrong-count"),
  remainingCount: document.querySelector("#remaining-count"),
  questionNumber: document.querySelector("#question-number"),
  topicPill: document.querySelector("#topic-pill"),
  questionText: document.querySelector("#question-text"),
  options: document.querySelector("#options"),
  feedback: document.querySelector("#feedback"),
  previousButton: document.querySelector("#previous-button"),
  nextButton: document.querySelector("#next-button"),
  resetButton: document.querySelector("#reset-button"),
  questionCard: document.querySelector("#question-card"),
  completeCard: document.querySelector("#complete-card"),
  completionSummary: document.querySelector("#completion-summary"),
  restartButton: document.querySelector("#restart-button"),
  loadingError: document.querySelector("#loading-error"),
  subjectButtons: document.querySelectorAll(".subject-button"),
  backLink: document.querySelector(".back-link"),
};

function saveProgress() {
  try {
    state.indices[state.subject] = state.currentIndex;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        indices: state.indices,
        answers: state.answers,
        savedAt: new Date().toISOString(),
      })
    );
  } catch (_) {}
}

function updateBackLink() {
  if (!elements.backLink) return;
  if (state.subject.startsWith("asf-")) {
    elements.backLink.href = "index.html#asf-prep";
    elements.backLink.textContent = "← ASF Prep";
    elements.backLink.setAttribute("aria-label", "Back to ASF Prep sets");
  } else if (state.subject.startsWith("islamiyat-")) {
    elements.backLink.href = "index.html#subject-islamiyat";
    elements.backLink.textContent = "← Islamiyat";
    elements.backLink.setAttribute("aria-label", "Back to Islamiyat sets");
  } else if (state.subject.startsWith("computer-")) {
    elements.backLink.href = "index.html#subject-computer";
    elements.backLink.textContent = "← Computer";
    elements.backLink.setAttribute("aria-label", "Back to Computer sets");
  } else {
    elements.backLink.href = "index.html#academic";
    elements.backLink.textContent = "← Academic";
    elements.backLink.setAttribute("aria-label", "Back to Academic subjects");
  }
}

function restoreProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved) return;
    if (saved.indices && typeof saved.indices === "object") {
      state.indices = { ...state.indices, ...saved.indices };
    }
    if (saved.answers && typeof saved.answers === "object") {
      Object.keys(state.quizzes).forEach((subject) => {
        if (Array.isArray(saved.answers[subject])) {
          const total = state.quizzes[subject].questions.length;
          state.answers[subject] = Array.from(
            { length: total },
            (_, idx) => saved.answers[subject][idx] || null
          );
        }
      });
    }
  } catch (_) {}
}

async function loadQuiz() {
  try {
    const responses = await Promise.all(
      Object.entries(DATA_URLS).map(async ([subject, url]) => {
        try {
          const response = await fetch(url);
          if (!response.ok) throw new Error(`Unable to load ${subject} data: ${response.status}`);
          const text = await response.text();
          const rawData = text.trim() ? JSON.parse(text) : [];
          return [subject, normalizeQuiz(subject, rawData)];
        } catch (err) {
          if (subject === state.subject) throw err;
          console.warn(`Skipping ${subject} data:`, err);
          return [subject, normalizeQuiz(subject, [])];
        }
      })
    );
    state.quizzes = Object.fromEntries(responses);
    Object.keys(state.quizzes).forEach((subject) => {
      state.answers[subject] = Array(state.quizzes[subject].questions.length).fill(null);
      state.indices[subject] = 0;
    });
    if (!state.quizzes[state.subject]) state.subject = "pakistan";
    restoreProgress();
    updateBackLink();
    elements.subjectButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.subject === state.subject);
    });
    if (!state.quizzes[state.subject].questions.length) {
      elements.questionCard.classList.add("hidden");
      elements.loadingError.textContent = "No questions have been added to this set yet.";
      elements.loadingError.classList.remove("hidden");
      return;
    }
    state.currentIndex = Math.max(
      0,
      Math.min(
        state.indices[state.subject] || 0,
        state.quizzes[state.subject].questions.length - 1
      )
    );
    render();
  } catch (error) {
    console.error("Quiz loading failed:", error);
    elements.questionCard.classList.add("hidden");
    elements.loadingError.classList.remove("hidden");
  }
}

function normalizeQuiz(subject, rawData) {
  if (subject === "pakistan" || subject === "dailydose") return rawData;
  const titles = {
    geography: "Geography of Pakistan MCQs",
    pastpapers: "Past Papers MCQs",
    motorway: "Motorway MCQs",
    computer: "Computer Science MCQs",
    mixmcqs: "Mix MCQs",
    "asf-01": "ASF Prep — Set 01",
    "asf-02": "ASF Prep — Set 02",
    "asf-03": "ASF Prep — Set 03",
    "asf-04": "ASF Prep — Set 04",
    "asf-05": "ASF Prep — Set 05",
    "asf-06": "ASF Prep — Set 06",
    "asf-07": "ASF Prep — Set 07",
    "asf-08": "ASF Prep — Set 08",
    "asf-09": "ASF Prep — Set 09",
    "asf-most-repeated": "ASF Prep — Most Repeated",
    "asf-repeated-02": "ASF Prep — Most Repeated 02",
    "asf-repeated-03": "ASF Prep — Most Repeated 03",
    "asf-repeated-04": "ASF Prep — Most Repeated 04",
    "islamiyat-01": "Islamiyat — Set 01",
    "islamiyat-02": "Islamiyat — Set 02",
    "islamiyat-03": "Islamiyat — Set 03",
    "islamiyat-04": "Islamiyat — Set 04",
    "islamiyat-05": "Islamiyat — Set 05",
    "islamiyat-06": "Islamiyat — Set 06",
    "computer-01": "Computer — Set 01",
    "computer-02": "Computer — Set 02",
    "computer-03": "Computer — Set 03",
    "computer-04": "Computer — Set 04",
    "computer-05": "Computer — Set 05",
    "computer-06": "Computer — Set 06",
    "computer-07": "Computer — Set 07",
    "computer-08": "Computer — Set 08",
    "computer-09": "Computer — Set 09",
    "computer-10": "Computer — Set 10",
    "computer-11": "Computer — Set 11",
    "computer-12": "Computer — Set 12",
    "computer-13": "Computer — Set 13",
  };
  const topics = {
    geography: "Geography of Pakistan",
    pastpapers: "Past Papers",
    motorway: "Motorway",
    computer: "Computer Science",
    mixmcqs: "Mix MCQs",
    "asf-01": "ASF Prep · Set 01",
    "asf-02": "ASF Prep · Set 02",
    "asf-03": "ASF Prep · Set 03",
    "asf-04": "ASF Prep · Set 04",
    "asf-05": "ASF Prep · Set 05",
    "asf-06": "ASF Prep · Set 06",
    "asf-07": "ASF Prep · Set 07",
    "asf-08": "ASF Prep · Set 08",
    "asf-09": "ASF Prep · Set 09",
    "asf-most-repeated": "ASF Prep · Most Repeated",
    "asf-repeated-02": "ASF Prep · Most Repeated 02",
    "asf-repeated-03": "ASF Prep · Most Repeated 03",
    "asf-repeated-04": "ASF Prep · Most Repeated 04",
    "islamiyat-01": "Islamiyat · Set 01",
    "islamiyat-02": "Islamiyat · Set 02",
    "islamiyat-03": "Islamiyat · Set 03",
    "islamiyat-04": "Islamiyat · Set 04",
    "islamiyat-05": "Islamiyat · Set 05",
    "islamiyat-06": "Islamiyat · Set 06",
    "computer-01": "Computer · Set 01",
    "computer-02": "Computer · Set 02",
    "computer-03": "Computer · Set 03",
    "computer-04": "Computer · Set 04",
    "computer-05": "Computer · Set 05",
    "computer-06": "Computer · Set 06",
    "computer-07": "Computer · Set 07",
    "computer-08": "Computer · Set 08",
    "computer-09": "Computer · Set 09",
    "computer-10": "Computer · Set 10",
    "computer-11": "Computer · Set 11",
    "computer-12": "Computer · Set 12",
    "computer-13": "Computer · Set 13",
  };
  const items = Array.isArray(rawData) ? rawData : [];
  return {
    title: titles[subject] || "Academic MCQs",
    topics: [topics[subject] || "Academic"],
    questions: items.map((question, index) => {
      let options = question.options;
      let correct = question.correct;

      if (!options) {
        const letters = ["A", "B", "C", "D"];
        options = {};
        const keyMap = {};
        letters.forEach((letter, optionIndex) => {
          const idx = optionIndex + 1;
          const value = question[`option${idx}`] ?? question[`option_${idx}`];
          if (value !== undefined) {
            options[letter] = value;
            keyMap[`option${idx}`] = letter;
            keyMap[`option_${idx}`] = letter;
          }
        });
        const rawCorrect = String(correct ?? "").trim();
        if (Object.prototype.hasOwnProperty.call(keyMap, rawCorrect)) {
          correct = keyMap[rawCorrect];
        } else {
          const matchedEntry =
            Object.entries(options).find(([, text]) => text === correct) ||
            Object.entries(options).find(
              ([, text]) => String(text).trim() === rawCorrect
            );
          if (matchedEntry) {
            correct = matchedEntry[0];
          }
        }
      }

      return {
        id: index + 1,
        question: question.Question ?? question.question,
        options,
        correct,
        explanation: question.explanation,
      };
    }),
  };
}

function getQuiz() {
  return state.quizzes[state.subject];
}

function getAnswers() {
  return state.answers[state.subject];
}

function getScore() {
  const quiz = getQuiz();
  return getAnswers().reduce(
    (score, answer, index) => {
      if (!answer) return score;
      return {
        correct: score.correct + (answer === quiz.questions[index].correct ? 1 : 0),
        wrong: score.wrong + (answer !== quiz.questions[index].correct ? 1 : 0),
      };
    },
    { correct: 0, wrong: 0 }
  );
}

function render() {
  const quiz = getQuiz();
  const { questions } = quiz;
  const question = questions[state.currentIndex];
  const selectedAnswer = getAnswers()[state.currentIndex];
  const score = getScore();
  const answered = score.correct + score.wrong;
  const percent = Math.round((answered / questions.length) * 100);

  elements.progressLabel.textContent = `Question ${Math.min(state.currentIndex + 1, questions.length)} of ${questions.length}`;
  elements.progressPercent.textContent = `${percent}%`;
  elements.progressFill.style.width = `${percent}%`;
  elements.correctCount.textContent = score.correct;
  elements.wrongCount.textContent = score.wrong;
  elements.remainingCount.textContent = questions.length - answered;
  elements.questionNumber.textContent = `Question ${String(state.currentIndex + 1).padStart(2, "0")}`;
  elements.topicPill.textContent = quiz.topics?.[0] || "Academic";
  elements.questionText.textContent = question.question;
  elements.options.replaceChildren();

  Object.entries(question.options).forEach(([letter, text]) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "option";
    option.disabled = Boolean(selectedAnswer);
    option.innerHTML = `<span class="option-letter">${letter}</span><span>${text}</span>`;
    option.addEventListener("click", () => selectAnswer(letter));
    if (selectedAnswer) {
      if (letter === question.correct) option.classList.add("correct");
      if (letter === selectedAnswer && selectedAnswer !== question.correct) option.classList.add("wrong");
    }
    elements.options.append(option);
  });

  elements.feedback.replaceChildren();
  if (selectedAnswer) {
    const lead = document.createElement("strong");
    if (selectedAnswer === question.correct) {
      lead.textContent = "Correct!";
      elements.feedback.append(lead, document.createTextNode(` ${question.explanation || ""}`));
    } else {
      lead.textContent = "Not quite.";
      elements.feedback.append(
        lead,
        document.createTextNode(` The correct answer is ${question.correct}. ${question.explanation || ""}`)
      );
    }
  }
  elements.previousButton.disabled = state.currentIndex === 0;
  elements.nextButton.disabled = !selectedAnswer;
  elements.nextButton.textContent =
    state.currentIndex === questions.length - 1
      ? "See results"
      : selectedAnswer
        ? "Next question →"
        : "Choose an answer";
}

function selectAnswer(letter) {
  if (getAnswers()[state.currentIndex]) return;
  getAnswers()[state.currentIndex] = letter;
  saveProgress();
  render();
}

function focusOption(offset) {
  const options = [...elements.options.querySelectorAll(".option:not(:disabled)")];
  if (!options.length) return;

  const currentIndex = options.indexOf(document.activeElement);
  const nextIndex =
    currentIndex === -1
      ? offset > 0
        ? 0
        : options.length - 1
      : (currentIndex + offset + options.length) % options.length;
  options[nextIndex].focus();
}

function handleKeyboard(event) {
  if (elements.questionCard.classList.contains("hidden")) return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    focusOption(event.key === "ArrowDown" ? 1 : -1);
    return;
  }

  if (event.key === " " && document.activeElement?.classList.contains("option")) {
    event.preventDefault();
    document.activeElement.click();
    return;
  }

  if (event.key === "Enter" && getAnswers()[state.currentIndex]) {
    event.preventDefault();
    nextQuestion();
  }
}

function nextQuestion() {
  if (!getAnswers()[state.currentIndex]) return;
  if (state.currentIndex === getQuiz().questions.length - 1) {
    showResults();
    return;
  }
  state.currentIndex += 1;
  saveProgress();
  render();
}

function previousQuestion() {
  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    saveProgress();
    render();
  }
}

function showResults() {
  const score = getScore();
  const total = getQuiz().questions.length;
  const percent = Math.round((score.correct / total) * 100);
  elements.questionCard.classList.add("hidden");
  elements.completeCard.classList.remove("hidden");
  elements.completionSummary.textContent = `You scored ${score.correct} out of ${total} (${percent}%). ${score.wrong} ${score.wrong === 1 ? "answer was" : "answers were"} incorrect.`;
}

function resetQuiz() {
  if (!window.confirm("Reset your saved progress for this subject?")) return;
  state.currentIndex = 0;
  state.answers[state.subject] = Array(getQuiz().questions.length).fill(null);
  saveProgress();
  elements.completeCard.classList.add("hidden");
  elements.questionCard.classList.remove("hidden");
  render();
}

function switchSubject(subject) {
  state.subject = subject;
  updateBackLink();
  elements.subjectButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.subject === subject);
  });
  elements.completeCard.classList.add("hidden");
  if (!state.quizzes[subject].questions.length) {
    elements.questionCard.classList.add("hidden");
    elements.loadingError.textContent = "No questions have been added to this set yet.";
    elements.loadingError.classList.remove("hidden");
    return;
  }
  elements.loadingError.classList.add("hidden");
  elements.questionCard.classList.remove("hidden");
  state.currentIndex = Math.max(
    0,
    Math.min(
      state.indices[subject] || 0,
      state.quizzes[subject].questions.length - 1
    )
  );
  render();
}

elements.nextButton.addEventListener("click", nextQuestion);
elements.previousButton.addEventListener("click", previousQuestion);
elements.resetButton.addEventListener("click", resetQuiz);
elements.restartButton.addEventListener("click", resetQuiz);
elements.subjectButtons.forEach((button) => {
  button.addEventListener("click", () => switchSubject(button.dataset.subject));
});
document.addEventListener("keydown", handleKeyboard);
loadQuiz();
