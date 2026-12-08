/* ========================================
   index.js - Code Judge Module Entry Point
   Registers route and initializes on first visit
   ======================================== */

(() => {
  let initialized = false;

  /**
   * Initialize the code judge module
   * @param {string[]} params - Route parameters
   */
  function initModule(params) {
    const problemId = params[0];
    if (!initialized) {
      JudgeView.init(problemId);
      initialized = true;
    } else if (problemId) {
      JudgeView.loadProblem(problemId);
    }

    // Refresh editor after view becomes visible
    setTimeout(() => {
      if (Router.current() !== APP_CONSTANTS.ROUTES.CODE_JUDGE) return;
      CodeEditor.refresh();
      CodeEditor.focus();
    }, 100);
  }

  // Register with router
  if (typeof Router !== 'undefined') {
    Router.register(APP_CONSTANTS.ROUTES.CODE_JUDGE, initModule);
  } else {
    // Fallback: listen to route:change event
    EventBus.on('route:change', ({ route, params }) => {
      if (route === APP_CONSTANTS.ROUTES.CODE_JUDGE) {
        initModule(params);
      }
    });
  }

})();
