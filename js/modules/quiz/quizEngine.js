/* ========================================
   quizEngine.js - Quiz Generation & Scoring Logic
   Handles question selection, answer checking, scoring
   ======================================== */

const QuizEngine = (() => {
  // ─── State ─────────────────────────────────────────────────────
  let currentQuiz = [];    // Array of question objects for active quiz
  let userAnswers = Object.create(null);
  let quizStartTime = 0;
  const defaultSeconds = { easy: 45, medium: 75, hard: 135 };

  function getSuggestedSeconds(question) {
    if (Number.isInteger(question.seconds) && question.seconds >= 15 && question.seconds <= 300) {
      return question.seconds;
    }
    return Object.prototype.hasOwnProperty.call(defaultSeconds, question.difficulty)
      ? defaultSeconds[question.difficulty] : defaultSeconds.medium;
  }

  function getTimeLimit(questions) {
    return questions.reduce((total, question) => total + getSuggestedSeconds(question), 0);
  }

  // ─── Fisher-Yates Shuffle ─────────────────────────────────────
  function shuffleArray(arr) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  // ─── Generate Quiz ────────────────────────────────────────────
  /**
   * Generate a quiz with filtered questions
   * @param {string} chapter - Chapter ID ('all' or 'ch1', 'ch2', etc.)
   * @param {number} count - Number of questions (5, 10, 20)
   * @param {string} difficulty - 'all', 'easy', 'medium', 'hard'
   * @returns {Object[]} Array of question objects
   */
  function generateQuiz(chapter = 'all', count = 10, difficulty = 'all') {
    if (!Number.isInteger(count) || count < 1) return [];
    const selected = shuffleArray(getPool(chapter, difficulty)).slice(0, count);
    return setCustomQuiz(selected, chapter, difficulty);
  }

  // ─── Sync External Question Set ──────────────────────────────
  /**
   * Sync the engine's question set with an externally-built quiz
   * (e.g. mistake-book re-practice). checkAnswer / calculateScore
   * read the engine's internal currentQuiz, so any quiz started
   * outside generateQuiz MUST go through here first.
   * @param {Object[]} questions
   */
  function setCustomQuiz(questions, chapter = 'mistakes', difficulty = 'all') {
    if (!Array.isArray(questions) || !questions.length) return [];
    currentQuiz = questions.slice();
    userAnswers = Object.create(null);
    quizStartTime = Date.now();

    Store.update('quiz', {
      active: true, questions: currentQuiz, currentIndex: 0, answers: {},
      chapter, difficulty, timeRemaining: getTimeLimit(currentQuiz),
    });
    return currentQuiz;
  }

  function endQuiz() {
    currentQuiz = [];
    userAnswers = Object.create(null);
    Store.update('quiz', { active: false, questions: [], currentIndex: 0, answers: {}, timeRemaining: 0 });
  }

  // ─── Check Answer ─────────────────────────────────────────────
  /**
   * Check if a selected answer is correct
   * @param {string} questionId - The question ID
   * @param {number} selectedAnswer - The selected option index
   * @returns {{correct: boolean, explanation: string, correctAnswer: number}}
   */
  function checkAnswer(questionId, selectedAnswer) {
    const question = currentQuiz.find(q => q.id === questionId);
    if (!question || !Number.isInteger(selectedAnswer) || selectedAnswer < 0 || selectedAnswer >= question.options.length) {
      return { correct: false, explanation: '题目未找到', correctAnswer: -1 };
    }

    const correct = selectedAnswer === question.answer;

    // Save user answer
    userAnswers[questionId] = selectedAnswer;
    Store.set('quiz.answers', { ...userAnswers });

    return {
      correct,
      explanation: question.explanation || '',
      correctAnswer: question.answer
    };
  }

  // ─── Calculate Score ──────────────────────────────────────────
  /**
   * Calculate quiz score from answers
   * @param {Object} answers - { questionId: selectedOptionIndex }
   * @returns {{correct: number, total: number, percentage: number,
   *            diffStats: Object, details: Object[]}}
   *  diffStats: { easy:{correct,total}, medium:{...}, hard:{...} }
   */
  function calculateScore(answers = userAnswers) {
    let correctCount = 0;
    const details = [];
    const diffStats = { easy: { correct: 0, total: 0 }, medium: { correct: 0, total: 0 }, hard: { correct: 0, total: 0 } };

    currentQuiz.forEach(question => {
      const userAns = Object.prototype.hasOwnProperty.call(answers, question.id) ? answers[question.id] : undefined;
      const isCorrect = userAns === question.answer;
      const isAnswered = userAns !== undefined;

      if (isCorrect) correctCount++;

      const diff = Object.prototype.hasOwnProperty.call(diffStats, question.difficulty) ? question.difficulty : 'medium';
      diffStats[diff].total++;
      if (isCorrect) diffStats[diff].correct++;

      details.push({
        question,
        userAnswer: userAns,
        correct: isCorrect,
        answered: isAnswered
      });
    });

    const total = currentQuiz.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const timeTaken = Math.floor((Date.now() - quizStartTime) / 1000);

    return {
      correct: correctCount,
      total,
      percentage,
      timeTaken,
      diffStats,
      details
    };
  }

  // ─── Get Question by Index ─────────────────────────────────────
  function getQuestion(index) {
    return currentQuiz[index] || null;
  }

  // ─── Get Total Count ───────────────────────────────────────────
  function getQuestionCount() {
    return currentQuiz.length;
  }

  // ─── Check if Question is Answered ────────────────────────────
  function isAnswered(questionId) {
    return Object.prototype.hasOwnProperty.call(userAnswers, questionId);
  }

  // ─── Get User's Answer for a Question ─────────────────────────
  function getUserAnswer(questionId) {
    return userAnswers[questionId];
  }

  // ─── Get Answered Count ───────────────────────────────────────
  function getAnsweredCount() {
    return Object.keys(userAnswers).length;
  }

  // ─── Get Chapter Title ────────────────────────────────────────
  function getChapterTitle(chapterId) {
    const chapter = CHAPTERS.find(c => c.id === chapterId);
    return chapter ? chapter.title : chapterId;
  }

  // ─── Get Available Count ──────────────────────────────
  /**
   * Get the number of available questions for a chapter/difficulty
   * @param {string} chapter - Chapter ID or 'all'
   * @param {string} difficulty - 'all', 'easy', 'medium', 'hard'
   * @returns {number}
   */
  function getPool(chapter, difficulty) {
    return QUESTIONS.filter(question => (chapter === 'all' || question.chapter === chapter)
      && (difficulty === 'all' || question.difficulty === difficulty));
  }

  function getAvailableCount(chapter = 'all', difficulty = 'all') {
    return getPool(chapter, difficulty).length;
  }

  // ─── Save to History ──────────────────────────────────────────
  function saveToHistory(report) {
    const history = Storage.get(APP_CONSTANTS.STORAGE_KEYS.QUIZ_HISTORY, []);
    const record = {
      date: new Date().toISOString(),
      score: report.percentage,
      correct: report.correct,
      total: report.total,
      timeTaken: report.timeTaken,
      chapter: Store.get('quiz.chapter') || 'all',
      difficulty: Store.get('quiz.difficulty') || 'all'
    };
    history.unshift(record);
    // Keep last 50 records
    if (history.length > 50) history.length = 50;
    Storage.set(APP_CONSTANTS.STORAGE_KEYS.QUIZ_HISTORY, history);
    Store.set('quiz.history', history);
  }  // ─── Public API ───────────────────────────────────────────────
  return {
    generateQuiz,
    setCustomQuiz,
    endQuiz,
    getSuggestedSeconds,
    getTimeLimit,
    checkAnswer,
    calculateScore,
    shuffleArray,
    getQuestion,
    getQuestionCount,
    isAnswered,
    getUserAnswer,
    getAnsweredCount,
    getChapterTitle,
    getAvailableCount,
    saveToHistory,
  };
})();
