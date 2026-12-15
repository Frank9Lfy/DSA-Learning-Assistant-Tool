/**
 * SearchViz - Search Algorithm Visualization Step Generator
 * Generates animation steps for linear and binary search
 */
(function () {
    'use strict';

    const COLORS = {
        default: '#4a90d9',
        active: '#f5a623',
        found: '#2ecc71',
        notFound: '#e74c3c',
        range: '#d5e8f7',
        eliminated: '#e0e0e0'
    };

    /* ── 右侧代码面板配套片段（与生成器步骤严格同构） ── */
    const CODE = {
        'linear-search': {
            title: '顺序查找（逐个比较，找到即返回）',
            lines: [
                'int linearSearch(int arr[], int n, int key) {',
                '  for (int i = 0; i < n; i++) {',
                '    if (arr[i] == key)',
                '      return i;',
                '  }',
                '  return -1;',
                '}',
            ],
        },
        'binary-search': {
            title: '折半查找（有序表，每轮排除一半）',
            lines: [
                'int binarySearch(int arr[], int n, int key) {',
                '  int low = 0, high = n - 1;',
                '  while (low <= high) {',
                '    int mid = (low + high) / 2;',
                '    if (arr[mid] == key)',
                '      return mid;',
                '    else if (arr[mid] < key)',
                '      low = mid + 1;',
                '    else',
                '      high = mid - 1;',
                '  }',
                '  return -1;',
                '}',
            ],
        },
        'kmp': {
            title: 'KMP（先求 next，再无回溯匹配）',
            lines: [
                '// j > 0 时，next[j] 为 P[0..j-1] 最长相等真前后缀的长度',
                'void getNext(char P[], int m, int next[]) {',
                '  next[0] = -1;',
                '  for (int j = 1; j < m; j++) {',
                '    int k = next[j - 1];',
                '    while (k != -1 && P[k] != P[j - 1])',
                '      k = next[k];',
                '    next[j] = k + 1;',
                '  }',
                '} // next 构造完成',
                'int kmp(char*T,int n,char*P,int m,int*next) {',
                '  if (!n || !m) return -1;',
                '  int i = 0, j = 0;',
                '  while (i < n && j < m) {',
                '    if (j == -1 || T[i] == P[j]) {',
                '      i++; j++;',
                '    } else {',
                '      j = next[j];',
                '    }',
                '  }',
                '  return j >= m ? i - m : -1;',
                '}',
            ],
        },
    };

    const SearchViz = {

        /**
         * Generate linear search animation steps
         * @param {Array} data - Array of numbers
         * @param {number} target - Value to search for
         * @returns {Array} steps array
         */
        linearSearch(data, target) {
            const steps = [];
            const highlights = {};
            const snap = (codeLine, description, index) => steps.push({
                type: 'search', data: data.slice(), highlights: { ...highlights },
                index, countCompare: codeLine === 3, codeLine, description
            });

            snap(1, `开始线性搜索：在数组中查找目标值 ${target}`);
            for (let i = 0; i < data.length; i++) {
                highlights[i] = COLORS.active;
                snap(3, `检查位置 ${i}: arr[${i}]=${data[i]}${data[i] === target ? '' : ` ≠ ${target}`}`, i);
                if (data[i] === target) {
                    highlights[i] = COLORS.found;
                    snap(4, `✓ 找到目标！${target} 在位置 ${i}，共比较了 ${i + 1} 次`, i);
                    return steps;
                }
                highlights[i] = COLORS.eliminated;
            }
            snap(6, `✗ 未找到目标值 ${target}，已遍历全部 ${data.length} 个元素`);
            return steps;
        },

        /** 折半查找。快照按当时的区间着色，收缩区间后再计算下一个 mid。 */
        binarySearch(data, target) {
            const steps = [];
            let low = 0, high = data.length - 1, comparisons = 0;
            function snap(codeLine, description, mid) {
                const highlights = {};
                for (let i = 0; i < data.length; i++) {
                    highlights[i] = i < low || i > high ? COLORS.eliminated : COLORS.range;
                }
                if (mid !== undefined) highlights[mid] = codeLine === 6 ? COLORS.found : COLORS.active;
                steps.push({
                    type: 'search', data: data.slice(), highlights, range: low <= high ? { low, high } : null,
                    mid, countCompare: codeLine === 5, codeLine, description
                });
            }

            snap(2, `开始二分搜索：在有序数组中查找目标值 ${target}（数组长度 ${data.length}）`);
            while (low <= high) {
                const mid = Math.floor((low + high) / 2);
                comparisons++;
                snap(5, `搜索范围 [${low}..${high}]，比较 arr[mid=${mid}]=${data[mid]} 与目标值 ${target}`, mid);
                if (data[mid] === target) {
                    snap(6, `✓ 找到目标！arr[${mid}]=${target}，共比较了 ${comparisons} 次`, mid);
                    return steps;
                }
                if (data[mid] < target) {
                    const from = low;
                    low = mid + 1;
                    snap(8, `${data[mid]} < ${target}，目标在右半部分（若存在），排除 [${from}..${mid}]`);
                } else {
                    const to = high;
                    high = mid - 1;
                    snap(10, `${data[mid]} > ${target}，目标在左半部分（若存在），排除 [${mid}..${to}]`);
                }
            }
            snap(12, `✗ 未找到目标值 ${target}，共比较了 ${comparisons} 次，搜索范围为空`);
            return steps;
        },

        /**
         * Render search visualization on canvas (bar chart style)
         * @param {VizRenderer} renderer
         * @param {Object} step - Current step data
         */
        render(renderer, step) {
            if (!renderer || !step || !step.data) return;

            const data = step.data;
            const highlights = step.highlights || {};
            const range = step.range;

            const padding = { top: 50, bottom: 60, left: 20, right: 20 };
            const chartW = renderer.width - padding.left - padding.right;
            const chartH = renderer.height - padding.top - padding.bottom;
            const barWidth = Math.max(8, (chartW / data.length) * 0.75);
            const gap = (chartW - barWidth * data.length) / (data.length + 1);
            const maxVal = Math.max(...data, 1);

            // Draw range bracket
            if (range && range.low <= range.high) {
                const rx = padding.left + gap + range.low * (barWidth + gap) - 4;
                const rw = (range.high - range.low + 1) * (barWidth + gap) + 4;
                const ry = padding.top - 8;
                const rh = chartH + 16;

                renderer.ctx.fillStyle = 'rgba(74, 144, 217, 0.08)';
                renderer.ctx.fillRect(rx, ry, rw, rh);
                renderer.ctx.strokeStyle = 'rgba(74, 144, 217, 0.3)';
                renderer.ctx.lineWidth = 1;
                renderer.ctx.setLineDash([4, 4]);
                renderer.ctx.strokeRect(rx, ry, rw, rh);
                renderer.ctx.setLineDash([]);
            }

            // Draw bars
            for (let i = 0; i < data.length; i++) {
                const barH = (data[i] / maxVal) * chartH;
                const x = padding.left + gap + i * (barWidth + gap);
                const y = padding.top + chartH - barH;

                let color = COLORS.default;
                if (highlights[i]) {
                    color = highlights[i];
                }

                renderer.drawRect(x, y, barWidth, barH, color);

                // Value label on top
                if (barWidth > 16) {
                    const fontSize = Math.min(12, barWidth * 0.55);
                    renderer.drawText(data[i], x + barWidth / 2, y - 12, '#333', fontSize);
                }

                // Index label at bottom
                renderer.drawText(i, x + barWidth / 2, padding.top + chartH + 14, '#888', 9);
            }

            // 顺序查找只有 i；折半查找的相同下标合并标注。
            const drawPointer = (idx, label, color) => {
                const px = padding.left + gap + idx * (barWidth + gap) + barWidth / 2;
                renderer.drawText(`▲ ${label}`, px, padding.top + chartH + 32, color, 11);
            };
            if (step.index !== undefined) drawPointer(step.index, 'i', COLORS.active);
            if (range) {
                const { low, high } = range;
                const mid = step.mid;
                const pointers = new Map([[low, ['low']]]);
                if (mid !== undefined) pointers.set(mid, [...(pointers.get(mid) || []), 'mid']);
                pointers.set(high, [...(pointers.get(high) || []), 'high']);
                for (const [idx, labels] of pointers) {
                    drawPointer(idx, labels.join('/'), idx === mid ? COLORS.active : COLORS.notFound);
                }
            }
        },

        /* ============================================================
         * KMP 模式匹配（Lesson04 课件：无回溯匹配 + next 特征向量）
         * next 定义（0 基）：next[0] = -1；
         * next[j] = 使 p0..p(k) = p(j-k-1)..p(j-1) 的最大 k+1（0<=k<j-1），否则 0
         * ============================================================ */

        /**
         * Generate KMP pattern matching animation steps
         * @param {string} target - 主串 T
         * @param {string} pattern - 模式串 P
         * @returns {Array} steps array
         */
        kmp(target, pattern) {
            const T = String(target == null ? '' : target);
            const P = String(pattern == null ? '' : pattern);
            const n = T.length;
            const m = P.length;
            const steps = [];

            const next = new Array(m).fill(0);
            const snap = (codeLine, description, extra) => steps.push({
                type_list: 'kmp', T, P, next: next.slice(), nextComputed: m,
                phase: 'match', codeLine, description, ...extra
            });
            if (!n || !m) {
                snap(12, '输入为空串，无法进行模式匹配', { result: 'fail' });
                return steps;
            }

            // 构造 next 时区分读取旧项、字符比较、写入新项。
            const build = (codeLine, description, j, k, extra) => snap(codeLine, description, {
                phase: 'build-next', nextComputed: j, j, k, ...extra
            });
            next[0] = -1;
            build(3, '第一步：计算 next 特征向量。按课件定义 next[0] = -1（j=0 时前面没有前缀可复用）',
                0, null, { nextComputed: 1, result: 'compute-done' });
            for (let j = 1; j < m; j++) {
                let k = next[j - 1];
                build(5, `求 next[${j}]：令 k = next[${j - 1}] = ${k}`, j, k, { readNext: j - 1 });
                while (k !== -1) {
                    build(6, `比较 P[${k}]='${P[k]}' 与 P[${j - 1}]='${P[j - 1]}'`, j, k,
                        { compare: { p: k, pj: j - 1 } });
                    if (P[k] === P[j - 1]) break;
                    const old = k;
                    k = next[k];
                    build(7, `两者不等，利用已求出的 next 回退：k = next[${old}] = ${k}`, j, k, { readNext: old });
                }
                next[j] = k + 1;
                build(8, (k >= 0 ? `P[${k}] = P[${j - 1}] = '${P[k]}'，前缀可复用，` : 'k = -1，从零开始，') +
                    `→ next[${j}] = k + 1 = ${next[j]}`, j, k, {
                    nextComputed: j + 1, result: 'compute-done', compare: k < 0 ? null : { p: k, pj: j - 1 }
                });
            }
            build(10, `next 特征向量计算完成：[${next.join(', ')}]，失配时用它移动模式串，主串指针不回溯`, m, null);

            // 比较帧保留旧指针，执行帧只显示更新后的 i、j 与对齐位置。
            let i = 0, j = 0, comparisons = 0;
            const match = (codeLine, description, result, extra) => snap(codeLine, description, {
                i, j, align: i - j, result, ...extra
            });
            match(13, '开始匹配，主串和模式串指针均从 0 开始');
            while (i < n && j < m) {
                if (j === -1) {
                    i++;
                    j++;
                    match(16, `j = -1，无可复用前缀，i 前进到 ${i}，j 回到 0`, 'reset');
                    continue;
                }

                const equal = T[i] === P[j];
                comparisons++;
                match(15, `T[${i}]='${T[i]}' ${equal ? '=' : '≠'} P[${j}]='${P[j]}'`,
                    equal ? 'equal' : 'mismatch', { countCompare: true, compare: { t: i, p: j } });
                if (equal) {
                    i++;
                    j++;
                    match(16, `✓ 匹配，两指针同时右移（已连续匹配 ${j} 个字符）`, 'match');
                } else {
                    const old = j;
                    j = next[j];
                    match(18, `失配 → 查 next[${old}] = ${j}，模式串右移` +
                        (j >= 0 ? `，改用 P[${j}] 与 T[${i}] 继续比较（主串指针不回溯）` : '，下一步主串指针前进一位'),
                        'shift', { prevAlign: i - old, readNext: old });
                }
            }

            if (j === m) {
                match(21, `✓ 匹配成功！模式串 "${P}" 出现在主串下标 ${i - m} 处（T[${i - m}..${i - 1}]），共比较 ${comparisons} 次。主串指针无回溯，匹配阶段时间复杂度 O(n)`, 'found');
            } else {
                match(21, `✗ 匹配失败：主串中不存在模式串 "${P}"，共比较 ${comparisons} 次`, 'fail');
            }
            return steps;
        },

        /**
         * Render KMP visualization: 主串 / 模式串两行字符格 + next 数组行
         * @param {VizRenderer} renderer
         * @param {Object} step
         */
        renderKmp(renderer, step) {
            if (!renderer || !step) return;
            const { T, P, next, nextComputed, compare, result, phase, align = 0, prevAlign, i, j } = step;
            const n = T.length;
            const m = P.length;
            if (!n || !m) {
                renderer.drawText(step.description, renderer.width / 2, renderer.height / 2, COLORS.notFound, 14);
                return;
            }

            // 布局：列数需容纳主串 + 模式串右移的最大越出量
            const padL = 64;
            const availW = Math.max(renderer.width - padL - 14, 120);
            const cols = n + m;
            const cellW = Math.min(34, availW / cols);
            const cellH = Math.min(34, Math.max(20, cellW));
            const totalW = cols * cellW;
            const x0 = padL + (availW - totalW) / 2;
            const labelX = Math.max(30, x0 - 34);

            const yMain = 60;
            const yPat = yMain + cellH + 54;
            const yNext = yPat + cellH + 40;

            const cellX = (k) => x0 + k * cellW;
            const cx = (k) => cellX(k) + cellW / 2;

            /* ---- 主串 T ---- */
            renderer.drawText('主串 T', labelX, yMain + cellH / 2, '#888888', 12);
            for (let k = 0; k < n; k++) {
                let color = COLORS.default;
                if (phase === 'match') {
                    const isMatched = align <= k && k < i && j >= 0;
                    const isCompare = compare && compare.t === k;
                    if (isCompare) color = result === 'mismatch' ? COLORS.notFound : COLORS.found;
                    else if (isMatched) color = COLORS.found;
                }
                renderer.drawRect(cellX(k), yMain, cellW, cellH, color, T[k]);
                renderer.drawText(String(k), cx(k), yMain + cellH + 11, '#999999', 9);
            }
            // i 指针
            if (phase === 'match' && i >= 0 && i < n) {
                renderer.drawText('▲ i', cx(i), yMain - 12, COLORS.active, 11);
            }

            /* ---- 模式串 P（旧位置虚影 → 右移） ---- */
            renderer.drawText('模式串 P', labelX, yPat + cellH / 2, '#888888', 12);
            if (prevAlign !== undefined && prevAlign !== align) {
                const ctx = renderer.ctx;
                if (ctx) {
                    ctx.setLineDash([3, 3]);
                    for (let k = 0; k < m; k++) {
                        ctx.strokeStyle = 'rgba(153,153,153,0.7)';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(cellX(prevAlign + k) + 1, yPat + 1, cellW - 2, cellH - 2);
                    }
                    ctx.setLineDash([]);
                }
                const ax1 = cx(prevAlign);
                const ax2 = cx(align);
                renderer.drawArrow(ax1, yPat - 26, ax2, yPat - 26, COLORS.notFound);
                renderer.drawText('按 next[j] 右移', (ax1 + ax2) / 2, yPat - 38, COLORS.notFound, 11);
            }
            for (let k = 0; k < m; k++) {
                let color = COLORS.default;
                if (phase === 'build-next') {
                    if (compare && (compare.p === k || compare.pj === k)) {
                        color = result === 'compute-done' ? COLORS.found : COLORS.active;
                    }
                } else if (j >= 0) {
                    const isMatched = k < j;
                    const isCompare = compare && compare.p === k;
                    if (isCompare) color = result === 'mismatch' ? COLORS.notFound : COLORS.found;
                    else if (isMatched) color = COLORS.found;
                }
                renderer.drawRect(cellX(align + k), yPat, cellW, cellH, color, P[k]);
                renderer.drawText(String(k), cx(align + k), yPat + cellH + 11, '#999999', 9);
            }
            // j / k 指针
            if (phase === 'match') {
                if (j >= 0 && j < m) {
                    renderer.drawText('▲ j', cx(align + j), yPat + cellH + 22, COLORS.active, 11);
                } else if (j < 0) {
                    renderer.drawText('▲ j = -1', cx(align - 1), yPat + cellH + 22, COLORS.notFound, 11);
                }
            } else if (j < m) {
                renderer.drawText('▲ j', cx(j), yPat + cellH + 22, COLORS.active, 11);
                if (step.k >= 0 && step.k !== null) {
                    renderer.drawText('▲ k', cx(step.k), yPat - 12, COLORS.active, 11);
                }
            }

            /* ---- next 特征向量行 ---- */
            const nextH = Math.max(16, cellH - 10);
            renderer.drawText('next[j]', labelX, yNext + nextH / 2, '#888888', 12);
            for (let k = 0; k < m; k++) {
                const known = k < nextComputed;
                let color = '#eef1f5';
                const text = known ? String(next[k]) : '?';
                if (phase === 'build-next' && result === 'compute-done' && k === nextComputed - 1) {
                    color = COLORS.found;
                } else if (k === step.readNext) {
                    color = phase === 'match' ? COLORS.notFound : COLORS.active;
                }
                renderer.drawRect(cellX(align + k), yNext, cellW, nextH, color, text);
            }

            /* ---- 结果标注 ---- */
            if (result === 'found') {
                renderer.drawText(`匹配成功：位置 ${i - m}`, renderer.width / 2, yNext + nextH + 26, COLORS.found, 15);
            } else if (result === 'fail') {
                renderer.drawText('匹配失败', renderer.width / 2, yNext + nextH + 26, COLORS.notFound, 15);
            } else if (phase === 'match' && j > 0 && align + j <= n) {
                // 已匹配前缀提示
                renderer.drawText(`已匹配 ${j} 个字符`, cx(align) + (j * cellW) / 2 - cellW / 2, yNext + nextH + 26, '#666666', 11);
            }
        }
    };

    // 供 vizView 汇总为右侧代码面板的片段库（key 与注册表一致）
    SearchViz.code = CODE;

    window.SearchViz = SearchViz;
})();
