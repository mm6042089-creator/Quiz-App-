export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);

    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);

    this.category = this.decodeHtml(this.questionData.category);

    this.wrongAnswers = this.questionData.incorrect_answers.map((answer) =>
      this.decodeHtml(answer)
    );

    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;

    this.keyHandler = null;
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");

    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];

    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [answers[i], answers[j]] = [answers[j], answers[i]];
    }

    return answers;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  displayQuestion() {
    this.container.innerHTML = `
      <div class="game-card question-card">

        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label">
              <i class="fa-solid fa-bolt"></i>
              Progress
            </span>

            <span class="xp-value">
              Question ${this.index + 1}/${this.quiz.numberOfQuestions}
            </span>
          </div>

          <div class="xp-bar">
            <div
              class="xp-bar-fill"
              style="width:${this.getProgress()}%"
            ></div>
          </div>
        </div>

        <div class="stats-row">

          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>

          <div class="stat-badge difficulty ${this.quiz.difficulty}">
            <span>${this.quiz.difficulty}</span>
          </div>

          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">
              ${this.timeRemaining}
            </span>s
          </div>

          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>
              ${this.index + 1}/${this.quiz.numberOfQuestions}
            </span>
          </div>

        </div>

        <h2 class="question-text">
          ${this.question}
        </h2>

        <div class="answers-grid">

          ${this.allAnswers
            .map(
              (answer, index) => `
              <button
                class="answer-btn"
                data-answer="${answer}"
              >
                <span class="answer-key">
                  ${index + 1}
                </span>

                <span class="answer-text">
                  ${answer}
                </span>
              </button>
            `
            )
            .join("")}

        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i>
          Press 1-4 to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">
              Score
            </div>

            <div class="score-item-value">
              ${this.quiz.score}
            </div>
          </div>
        </div>

      </div>
    `;

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const buttons = document.querySelectorAll(".answer-btn");

    buttons.forEach((button) => {
      button.addEventListener("click", () => this.checkAnswer(button));
    });

    this.keyHandler = (e) => {
      const keys = ["1", "2", "3", "4"];

      if (keys.includes(e.key) && buttons[e.key - 1]) {
        buttons[e.key - 1].click();
      }
    };

    document.addEventListener("keydown", this.keyHandler);
  }

  removeEventListeners() {
    if (this.keyHandler) {
      document.removeEventListener("keydown", this.keyHandler);
    }
  }

  startTimer() {
    const timerValue = document.querySelector(".timer-value");
    const timerBadge = timerValue.closest(".timer");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;

      timerValue.textContent = this.timeRemaining;

      if (this.timeRemaining <= 10) {
        timerBadge.classList.add("warning");
      }

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        this.quiz.sound.playWarning();
      }
      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }
  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    this.answered = true;

    this.removeEventListeners();

    // Time ran out without an answer -> treat like a wrong answer
    this.quiz.sound.playWrong();

    this.highlightCorrectAnswer();

    const card = document.querySelector(".question-card");

    card.insertAdjacentHTML(
      "beforeend",
      `
      <div class="time-up-message">
        <i class="fa-solid fa-clock"></i>
        TIME'S UP!
      </div>
      `
    );

    this.animateQuestion(500);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;

    this.answered = true;

    this.stopTimer();

    const selectedAnswer = choiceElement.dataset.answer;

    const isCorrect =
      selectedAnswer.toLowerCase() === this.correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add("correct");

      this.quiz.incrementScore();

      this.quiz.sound.playCorrect();
    } else {
      choiceElement.classList.add("wrong");

      this.quiz.sound.playWrong();

      this.highlightCorrectAnswer();
    }

    document.querySelectorAll(".answer-btn").forEach((btn) => {
      if (btn !== choiceElement) {
        btn.classList.add("disabled");
      }
    });

    this.removeEventListeners();

    this.animateQuestion(500);
  }

  highlightCorrectAnswer() {
    const buttons = document.querySelectorAll(".answer-btn");

    buttons.forEach((button) => {
      if (button.dataset.answer === this.correctAnswer) {
        button.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    const hasMore = this.quiz.nextQuestion();

    if (hasMore) {
      const question = new Question(this.quiz, this.container, this.onQuizEnd);

      question.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();

      const restartBtn = document.querySelector(".btn-restart");

      if (restartBtn) {
        restartBtn.addEventListener("click", this.onQuizEnd);
      }
    }
  }

  animateQuestion(duration = 500) {
    setTimeout(() => {
      const card = document.querySelector(".question-card");

      if (card) {
        card.classList.add("exit");
      }

      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }
}
