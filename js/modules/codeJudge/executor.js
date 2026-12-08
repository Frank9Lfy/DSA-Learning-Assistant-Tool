/* ========================================
   executor.js - Code execution via public APIs
   主通道：Piston API（emkc.org）
   回退通道：Godbolt (Compiler Explorer) 公共执行 API
   ── 2026-02 起 emkc 公共 API 改为白名单制（execute 返回 401），
   ── 因此请求失败时自动切换到 Godbolt，对上层透明。
   ======================================== */

const CodeExecutor = (() => {
  const PISTON_API = 'https://emkc.org/api/v2/piston/execute';
  const GODBOLT_API = 'https://godbolt.org/api/compiler/g122/compile'; // GCC 12.2, C++17
  let pistonRequiresAuthorization = false;

  /**
   * Execute code (auto fallback: Piston → Godbolt)
   * @param {string} code - Source code
   * @param {string} stdin - Standard input
   * @param {string} language - Language (default: cpp)
   * @returns {Promise<Object>} Execution result
   */
  async function execute(code, stdin = '', language = 'cpp', signal) {
    // ── 通道 1：Piston ──
    const piston = pistonRequiresAuthorization ? null : await executeViaPiston(code, stdin, signal);
    // 返回 null 表示"此通道不可用"（认证/限流/服务端/网络问题），走回退；
    // 若代码真的被执行了（哪怕编译错误/运行错误），直接返回其结果。
    if (piston) return piston;
    if (signal?.aborted) return failed('代码执行请求超时');

    // ── 通道 2：Godbolt ──
    return executeViaGodbolt(code, stdin, signal);
  }

  // ─── Piston 通道 ────────────────────────────────────────────────
  async function executeViaPiston(code, stdin, signal) {
    const payload = {
      language: 'cpp',
      version: '10.2.0',
      files: [{ name: 'main.cpp', content: code }],
      stdin: stdin,
      compile_timeout: 10000,
      run_timeout: 5000,
    };

    try {
      const response = await fetch(PISTON_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          pistonRequiresAuthorization = true;
          console.warn('[Executor] Piston 需要白名单/API Key（HTTP ' + response.status + '），自动切换 Godbolt。');
        } else if (response.status === 429) {
          console.warn('[Executor] Piston 限流（HTTP 429），自动切换 Godbolt。');
        } else {
          console.warn('[Executor] Piston HTTP ' + response.status + '，自动切换 Godbolt。');
        }
        return null; // 触发回退
      }

      const data = await response.json();
      const compile = data.compile;
      const run = data.run;
      const compileFailed = compile && (compile.signal || (typeof compile.code === 'number' && compile.code !== 0));
      if (!run && !compileFailed) return null;
      return {
        stdout: run?.stdout || '',
        stderr: run?.stderr || '',
        code: run?.code ?? -1,
        signal: run?.signal || null,
        output: run?.output || '',
        compileError: compileFailed ? (compile.stderr || compile.output || '编译失败') : '',
        success: !compileFailed && !run?.signal && run?.code === 0,
        engine: 'piston',
      };
    } catch (error) {
      console.warn('[Executor] Piston 网络失败，自动切换 Godbolt：', error.message);
      return null;
    }
  }

  // ─── Godbolt 通道 ───────────────────────────────────────────────
  async function executeViaGodbolt(code, stdin, signal) {
    const payload = {
      source: code,
      compiler: 'g122',
      lang: 'c++',
      options: {
        userArguments: '-O2 -std=c++17',
        executeParameters: { args: [], stdin: stdin },
        compilerOptions: { executorRequest: true, skipAsm: true },
        filters: { execute: true },
      },
      allowStoreCodeDebug: false,
    };

    try {
      const response = await fetch(GODBOLT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal,
      });

      if (!response.ok) {
        const errText = response.status === 429
          ? 'Godbolt 请求过于频繁 (HTTP 429)，请稍后再试。'
          : 'Godbolt 服务错误 (HTTP ' + response.status + ')，请稍后重试。';
        return failed(errText);
      }

      const data = await response.json();
      // Godbolt 的诊断输出带 ANSI 颜色码，展示前清洗掉
      const joinLines = (arr) => (arr || [])
        .map(l => l.text || '')
        .join('\n')
        .replace(/\u001b\[[0-9;]*m/g, '');

      const compileError = data.buildResult && data.buildResult.code !== 0
        ? joinLines(data.buildResult.stderr) || '编译失败'
        : '';

      const exitCode = data.code ?? -1;
      const stdout = joinLines(data.stdout);
      const stderr = joinLines(data.stderr);

      return {
        stdout,
        stderr,
        code: data.didExecute ? exitCode : -1,
        signal: data.timedOut ? 'TIMEOUT' : null,
        output: stdout,
        compileError,
        success: !compileError && data.didExecute && !data.timedOut && exitCode === 0,
        engine: 'godbolt',
        // 程序在服务器上的真实执行时间（不含编译与网络传输）
        execTimeMs: typeof data.execTime === 'number' ? Math.round(data.execTime) : null,
      };
    } catch (error) {
      if (signal?.aborted) return failed('代码执行请求超时');
      console.error('[Executor] Godbolt 也失败了：', error.message);
      return failed(
        '代码执行服务不可用。\n\n' +
        '两个执行通道（Piston / Godbolt）都无法访问，请检查网络连接后重试。\n' +
        '也可以将代码复制到 https://www.onlinegdb.com 手动运行。'
      );
    }
  }

  function failed(message) {
    return {
      stdout: '',
      stderr: message,
      code: -1,
      signal: null,
      output: '',
      compileError: '',
      success: false,
      error: message,
    };
  }

  /**
   * Execute with timeout protection
   */
  async function executeWithTimeout(code, stdin = '', language = 'cpp', timeoutMs = 20000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await execute(code, stdin, language, controller.signal);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    execute,
    executeWithTimeout,
  };
})();
