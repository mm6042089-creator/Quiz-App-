import Quiz from "./quiz.js";
import Question from "./question.js";

// ============================================
// DOM Elements
// ============================================

const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.getElementById("questionsContainer");

// ============================================
// Current Quiz
// ============================================

let currentQuiz = null;

// ============================================
// Loading
// ============================================

function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
}

function hideLoading() {
  const loading = document.querySelector(".loading-overlay");

  if (loading) {
    loading.remove();
  }
}

// ============================================
// Error Screen
// ============================================

function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>

      <h3 class="error-title">
        Oops! Something went wrong
      </h3>

      <p class="error-message">
        ${message}
      </p>

      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i>
        Try Again
      </button>
    </div>
  `;

  document.querySelector(".retry-btn").addEventListener("click", resetToStart);
}

// ============================================
// Validation
// ============================================

function validateForm() {
  const value = Number(questionsNumber.value);

  if (!value) {
    return {
      isValid: false,
      error: "Please enter the number of questions.",
    };
  }

  if (value < 1) {
    return {
      isValid: false,
      error: "Minimum number of questions is 1.",
    };
  }

  if (value > 50) {
    return {
      isValid: false,
      error: "Maximum number of questions is 50.",
    };
  }

  return {
    isValid: true,
    error: null,
  };
}

// ============================================
// Form Error
// ============================================

function showFormError(message) {
  const oldError = document.querySelector(".form-error");

  if (oldError) {
    oldError.remove();
  }

  const errorDiv = document.createElement("div");

  errorDiv.className = "form-error";

  errorDiv.innerHTML = `
    <i class="fa-solid fa-circle-exclamation"></i>
    ${message}
  `;

  startQuizBtn.before(errorDiv);

  setTimeout(() => {
    errorDiv.style.opacity = "0";

    setTimeout(() => {
      errorDiv.remove();
    }, 300);
  }, 3000);
}

// ============================================
// Reset
// ============================================

function resetToStart() {
  questionsContainer.innerHTML = "";

  quizOptionsForm.reset();

  categoryInput.value = "";
  difficultyOptions.value = "easy";

  quizOptionsForm.classList.remove("hidden");

  currentQuiz = null;
}

// ============================================
// Start Quiz
// ============================================

async function startQuiz() {
  const validation = validateForm();

  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  const playerName = playerNameInput.value.trim() || "Player";

  const category = categoryInput.value;

  const difficulty = difficultyOptions.value;

  const numberOfQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numberOfQuestions, playerName);

  quizOptionsForm.classList.add("hidden");

  showLoading();

  try {
    await currentQuiz.getQuestions();

    hideLoading();

    if (!currentQuiz.questions || currentQuiz.questions.length === 0) {
      throw new Error("No questions found.");
    }

    const question = new Question(
      currentQuiz,
      questionsContainer,
      resetToStart
    );

    question.displayQuestion();
  } catch (error) {
    hideLoading();

    showError(error.message || "Failed to load questions.");
  }
}

// ============================================
// Event Listeners
// ============================================

startQuizBtn.addEventListener("click", startQuiz);

questionsNumber.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    startQuiz();
  }
});
