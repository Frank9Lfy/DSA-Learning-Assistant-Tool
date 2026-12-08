/* ========================================
   quiz/index.js - Quiz Module Entry Point
   Initializes quiz engine and view
   ======================================== */

const QuizModule = (() => {
  return {
    /**
     * Get quiz history from storage
     * @returns {Object[]}
     */
    getHistory() {
      return Storage.get(APP_CONSTANTS.STORAGE_KEYS.QUIZ_HISTORY, []);
    },

    /**
     * Clear quiz history
     */
    clearHistory() {
      Storage.set(APP_CONSTANTS.STORAGE_KEYS.QUIZ_HISTORY, []);
      Store.set('quiz.history', []);
      DOM.toast('测验历史已清空', 'success');
    },

    /**
     * Get average score from history
     * @returns {number|null}
     */
    getAverageScore() {
      const history = this.getHistory();
      if (history.length === 0) return null;
      const total = history.reduce((sum, r) => sum + (r.percentage || r.score || 0), 0);
      return Math.round(total / history.length);
    },

    /**
     * Get total quizzes taken
     * @returns {number}
     */
    getTotalQuizzes() {
      return this.getHistory().length;
    }
  };
})();

Router.register(APP_CONSTANTS.ROUTES.QUIZ, QuizView.init);
