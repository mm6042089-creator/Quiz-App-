import SoundManager from "./sound.js";

export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;

    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;

    // One SoundManager per quiz session — shared by every Question instance
    this.sound = new SoundManager();
  }

  async getQuestions() {
    const url = this.buildApiUrl();

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Failed to fetch questions.");
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      throw new Error("No questions available.");
    }

    this.questions = data.results;

    return this.questions;
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });

    if (this.category) {
      params.append("category", this.category);
    }

    return `https://opentdb.com/api.php?${params}`;
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex < this.questions.length) {
      return this.questions[this.currentQuestionIndex];
    }

    return null;
  }

  nextQuestion() {
    this.currentQuestionIndex++;

    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const highScores = this.getHighScores();

    const scoreData = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString(),
    };

    highScores.push(scoreData);

    highScores.sort((a, b) => b.percentage - a.percentage);

    const topTen = highScores.slice(0, 10);

    localStorage.setItem("quizHighScores", JSON.stringify(topTen));
  }

  getHighScores() {
    try {
      const scores = localStorage.getItem("quizHighScores");

      return scores ? JSON.parse(scores) : [];
    } catch {
      return [];
    }
  }

  isHighScore() {
    const highScores = this.getHighScores();

    const currentPercentage = this.getScorePercentage();

    if (highScores.length < 10) {
      return true;
    }

    const lowestScore = highScores[highScores.length - 1];

    return currentPercentage > lowestScore.percentage;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();

    const newRecord = this.isHighScore();

    if (newRecord) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();

    const leaderboard = highScores
      .map((player, index) => {
        let medal = "";

        if (index === 0) {
          medal = "gold";
        } else if (index === 1) {
          medal = "silver";
        } else if (index === 2) {
          medal = "bronze";
        }

        return `
          <li class="leaderboard-item ${medal}">
            <span class="leaderboard-rank">
              #${index + 1}
            </span>

            <span class="leaderboard-name">
              ${player.name}
            </span>

            <span class="leaderboard-score">
              ${player.percentage}%
            </span>
          </li>
        `;
      })
      .join("");

    return `
      <div class="game-card results-card">

        <h2 class="results-title">
          Quiz Complete!
        </h2>

        <p class="results-score-display">
          ${this.score}/${this.numberOfQuestions}
        </p>

        <p class="results-percentage">
          ${percentage}% Accuracy
        </p>

        ${
          newRecord
            ? `
          <div class="new-record-badge">
            <i class="fa-solid fa-star"></i>
            New High Score!
          </div>
        `
            : ""
        }

        <div class="leaderboard">

          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i>
            Leaderboard
          </h4>

          <ul class="leaderboard-list">
            ${leaderboard}
          </ul>

        </div>

        <div class="action-buttons">

          <button class="btn-restart">

            <i class="fa-solid fa-rotate-right"></i>

            Play Again

          </button>

        </div>

      </div>
    `;
  }
}
