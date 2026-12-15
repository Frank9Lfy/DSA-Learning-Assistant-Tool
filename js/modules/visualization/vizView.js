/**
 * VizView - Visualization View Controller
 * Connects the renderer, animator, and algorithm modules
 * Handles UI interactions and data flow
 */
(function () {
    'use strict';

    // 课件默认数据（Lesson04）：KMP 匹配示例
    // T = "acabaabaabcacaabc"，P = "abaabcac"，next = [-1,0,0,1,1,2,0,1]
    const DEFAULT_STRINGS = { T: 'acabaabaabcacaabc', P: 'abaabcac' };

    const DEFAULT_LCS = { T: 'xyxxz', P: 'zxzyyz' };
    const DEFAULT_KNAPSACK = { W: 5, items: [{ w: 2, v: 3 }, { w: 3, v: 4 }, { w: 4, v: 5 }] };

    // 课件默认稀疏矩阵（Lesson04 4.3.4 示例，6 行 7 列 8 个非零元）
    // num = [1,1,1,2,0,2,1]，cpot = [0,1,2,3,5,5,7]
    const DEFAULT_SPARSE = {
        rows: 6,
        cols: 7,
        triples: [
            { r: 0, c: 3, v: 22 }, { r: 0, c: 6, v: 15 },
            { r: 1, c: 1, v: 11 }, { r: 1, c: 5, v: 17 },
            { r: 2, c: 3, v: -6 },
            { r: 3, c: 5, v: 39 },
            { r: 4, c: 0, v: 91 },
            { r: 5, c: 2, v: 28 }
        ]
    };

    const VizView = {
        renderer: null,
        animator: null,
        currentAlgo: null,
        currentData: null,
        currentCategory: 'sort',
        currentStrings: null,   // KMP 输入 {T, P}
        currentTriples: null,   // 快速转置输入 {rows, cols, triples}
        comparisonCount: 0,
        swapCount: 0,
        _initialized: false,    // init 重入守卫（Router 每次进入路由都会调用 init）
        // 右侧代码面板：默认开启；随 dsa-viz-state 持久化
        codeVisible: true,
        _codeSpec: null,        // 当前算法的代码片段
        _codeLibrary: null,     // 各算法模块 code 片段表的汇总缓存

        // Algorithm registry
        algorithms: {
            // Sorting
            'bubble-sort': { category: 'sort', name: '冒泡排序', fn: 'bubbleSort' },
            'selection-sort': { category: 'sort', name: '选择排序', fn: 'selectionSort' },
            'insertion-sort': { category: 'sort', name: '插入排序', fn: 'insertionSort' },
            'merge-sort': { category: 'sort', name: '归并排序', fn: 'mergeSort' },
            'quick-sort': { category: 'sort', name: '快速排序', fn: 'quickSort' },
            'heap-sort': { category: 'sort', name: '堆排序', fn: 'heapSort' },
            // Linked list
            'list-insert': { category: 'list', name: '链表插入', fn: 'listInsert' },
            'list-delete': { category: 'list', name: '链表删除', fn: 'listDelete' },
            'list-reverse': { category: 'list', name: '链表反转', fn: 'listReverse' },
            // 顺序表 & 队列（courseViz）
            'array-insert': { category: 'seqlist', name: '顺序表插入', fn: 'arrayInsert' },
            'array-delete': { category: 'seqlist', name: '顺序表删除', fn: 'arrayDelete' },
            'circular-queue': { category: 'queue', name: '循环队列', fn: 'circularQueue' },
            // 栈与递归（courseViz）
            'infix-to-postfix': { category: 'stackexpr', name: '中缀→后缀表达式', fn: 'infixToPostfix' },
            'hanoi': { category: 'hanoi', name: '汉诺塔（递归）', fn: 'hanoi' },
            // BST
            'bst-insert': { category: 'tree', name: 'BST 插入', fn: 'bstInsert' },
            'bst-delete': { category: 'tree', name: 'BST 删除', fn: 'bstDelete' },
            // 二叉树遍历（courseViz，非递归栈过程）
            'bst-preorder': { category: 'tree2', name: '先序遍历（非递归）', fn: 'treeTraverse', order: 'pre' },
            'bst-inorder': { category: 'tree2', name: '中序遍历（非递归）', fn: 'treeTraverse', order: 'in' },
            'bst-postorder': { category: 'tree2', name: '后序遍历（非递归）', fn: 'treeTraverse', order: 'post' },
            // 堆 / 哈夫曼 / AVL（courseViz）
            'heap-build': { category: 'heap', name: '筛选法建堆', fn: 'heapBuild' },
            'heap-insert': { category: 'heap', name: '堆插入（上滤）', fn: 'heapInsert' },
            'huffman': { category: 'huffman', name: '哈夫曼树构造', fn: 'huffman' },
            'avl-insert': { category: 'avl', name: 'AVL 插入与旋转', fn: 'avlInsert' },
            // Graph
            'graph-bfs': { category: 'graph', name: 'BFS', fn: 'bfs' },
            'graph-dfs': { category: 'graph', name: 'DFS', fn: 'dfs' },
            'graph-dijkstra': { category: 'graph', name: 'Dijkstra', fn: 'dijkstra' },
            'topo-sort': { category: 'topo', name: '拓扑排序', fn: 'topoSort' },
            // Search
            'linear-search': { category: 'search', name: '线性查找', fn: 'linearSearch' },
            'binary-search': { category: 'search', name: '二分查找', fn: 'binarySearch' },
            'hash-probe': { category: 'hash', name: '散列线性探测', fn: 'hashProbe' },
            // String matching (Lesson04)
            'kmp': { category: 'string', name: 'KMP 模式匹配', fn: 'kmp' },
            // Sparse matrix (Lesson04)
            'sparse-transpose': { category: 'sparse', name: '稀疏矩阵快速转置', fn: 'fastTranspose' },
            'ortho-list': { category: 'ortho', name: '正交链表（十字链表）', fn: 'orthoList' },
            // 动态规划填表（courseViz）
            'dp-lcs': { category: 'dp', name: 'LCS 填表', fn: 'dpLCS' },
            'dp-knapsack': { category: 'dp', name: '0-1 背包填表', fn: 'dpKnapsack' },
            // B 树（courseViz）
            'btree-insert': { category: 'btree', name: 'B 树插入与分裂', fn: 'btreeInsert' },
            // 广义表（courseViz，4.7）
            'glist-build': { category: 'glist', name: '广义表建立（存储结构）', fn: 'glistBuild' },
            'glist-headtail': { category: 'glist', name: '广义表求表头 / 表尾', fn: 'glistHeadTail' },
            'glist-depth': { category: 'glist', name: '广义表递归求深度', fn: 'glistDepth' },
            'glist-print': { category: 'glist', name: '广义表递归遍历打印', fn: 'glistPrint' },
        },

        // 下拉选项分组（动态注入；value 即注册表 key）
        algoGroups: [
            { label: '排序算法', keys: ['bubble-sort', 'selection-sort', 'insertion-sort', 'merge-sort', 'quick-sort', 'heap-sort'] },
            { label: '线性表操作', keys: ['list-insert', 'list-delete', 'list-reverse', 'array-insert', 'array-delete', 'circular-queue'] },
            { label: '栈与递归', keys: ['infix-to-postfix', 'hanoi'] },
            { label: '树与堆', keys: ['bst-insert', 'bst-delete', 'bst-preorder', 'bst-inorder', 'bst-postorder', 'heap-build', 'heap-insert', 'huffman', 'avl-insert'] },
            { label: '图算法', keys: ['graph-bfs', 'graph-dfs', 'graph-dijkstra', 'topo-sort'] },
            { label: '查找算法', keys: ['linear-search', 'binary-search', 'hash-probe', 'btree-insert', 'kmp'] },
            { label: '矩阵与串', keys: ['sparse-transpose', 'ortho-list'] },
            { label: '广义表', keys: ['glist-build', 'glist-headtail', 'glist-depth', 'glist-print'] },
            { label: '动态规划', keys: ['dp-lcs', 'dp-knapsack'] }
        ],

        /**
         * 每类算法的「数据规模」滑杆量程（min/max 为该类演示真实支持的范围，
         * unit 是滑杆数值的实际含义，随算法切换自动应用并同步到标签）。
         * 此前滑杆固定 1~30，多类算法（队列/表达式/散列/背包等）根本不使用
         * 该值，或默默钳制（图>10、顺序表>12 等），滑杆形同虚设——现已逐一修正。
         */
        sliderSpec: {
            sort:      { min: 1, max: 30, unit: '元素' },
            list:      { min: 1, max: 30, unit: '结点' },
            tree:      { min: 1, max: 30, unit: '结点' },
            search:    { min: 1, max: 30, unit: '元素' },
            graph:     { min: 2, max: 10, unit: '顶点' },
            seqlist:   { min: 1, max: 12, unit: '元素' },
            queue:     { min: 3, max: 8,  unit: '容量' },
            stackexpr: { min: 2, max: 8,  unit: '操作数' },
            hanoi:     { min: 3, max: 6,  unit: '盘子' },
            tree2:     { min: 1, max: 9,  unit: '结点' },
            heap:      { min: 1, max: 10, unit: '元素' },
            huffman:   { min: 1, max: 8,  unit: '权值' },
            avl:       { min: 1, max: 12, unit: '关键字' },
            hash:      { min: 1, max: 9,  unit: '关键字' },
            topo:      { min: 4, max: 8,  unit: '顶点' },
            dp:        { min: 4, max: 14, unit: '规模' },
            string:    { min: 1, max: 30, unit: '主串长度' },
            sparse:    { min: 1, max: 16, unit: '非零元' },
            ortho:     { min: 1, max: 16, unit: '非零元' },
            btree:     { min: 1, max: 8,  unit: '关键字' },
            glist:     { min: 3, max: 9,  unit: '原子' },
        },

        /**
         * Initialize the visualization view
         *
         * 重入安全：Router 每次进入可视化路由都会调用 init()。首次执行完整初始化；
         * 之后重入只做画布重绘——此前无守卫，每次切走再切回都会重建 renderer/animator
         * （播放进度作废、数据重新随机、事件重复绑定导致一次点击跳多步）。
         */
        init() {
            if (this._initialized) {
                // 从其他板块切回：画布可能在隐藏期间被 resize 清空，重绘当前步骤
                this._redrawCurrentStep();
                return;
            }
            this._initialized = true;

            // Create renderer
            this.renderer = new VizRenderer();
            const canvas = document.getElementById('viz-canvas');
            if (canvas) {
                this.renderer.init(canvas);
            }

            // Create animator
            this.animator = new Animator();

            // 播放、单步和恢复均消费同一份快照。纯重绘只调用 render。
            this.animator.onStep((index, step) => {
                this.render(step);
                this._updateUI(index, step);
                this._saveVizState();
            });

            this.animator.onComplete(() => {
                this._updatePlayButton(false);
            });

            // Bind events
            this.bindEvents();

            this._injectAlgoOptions();
            this._injectLegend();

            // 侧栏、代码开关和说明换行均可能改变画布尺寸。只在新尺寸确定后重绘。
            if (canvas && typeof ResizeObserver !== 'undefined') {
                new ResizeObserver(() => this._redrawCurrentStep()).observe(canvas.parentElement);
            } else {
                window.addEventListener('resize', DOM.debounce(() => this._redrawCurrentStep(), 100));
            }

            // 存档系统采集快照前（archive:flush）兜底落盘可视化状态
            //（正常每步都会 _saveVizState，这里覆盖尚未触发过的边缘场景）
            EventBus.on('archive:flush', () => this._saveVizState());
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') {
                    // 后台 rAF 完全暂停：恢复播放前重置时间基准，避免回来瞬间快进多步
                    if (this.animator && this.animator.isPlaying) {
                        this.animator.pause();
                        this.animator.play();
                    }
                    this._redrawCurrentStep();
                }
            });

            // 恢复上次会话的可视化状态（算法 / 速度 / 数据 / 步骤位置）
            if (!this._restoreVizState()) {
                this.generateData();
                this.loadAlgorithm(document.getElementById('viz-algo-selector').value);
            }
        },

        /**
         * Bind all UI events
         */
        bindEvents() {
            const playBtn = document.getElementById('viz-play');
            const codeToggle = document.getElementById('viz-code-toggle');
            const customBtn = document.getElementById('viz-custom');
            const selector = document.getElementById('viz-algo-selector');
            const sizeSlider = document.getElementById('viz-size');
            const speedSlider = document.getElementById('viz-speed');

            playBtn.addEventListener('click', () => {
                if (this.animator.isPlaying) this.animator.pause();
                else this.animator.play();
                this._updatePlayButton(this.animator.isPlaying);
            });

            for (const action of ['prev', 'next', 'reset']) {
                document.getElementById('viz-' + action).addEventListener('click', () => {
                    this.animator.pause();
                    this._updatePlayButton(false);
                    this.animator[action]();
                });
            }

            codeToggle.addEventListener('change', () => {
                this.codeVisible = codeToggle.checked;
                this._applyCodePanelVisibility();
                this._redrawCurrentStep();
                this._saveVizState();
            });

            const regenerate = () => {
                this.generateData();
                this.loadAlgorithm(this.currentAlgo);
            };
            document.getElementById('viz-random').addEventListener('click', regenerate);
            sizeSlider.addEventListener('input', regenerate);

            if (customBtn) {
                customBtn.addEventListener('click', () => {
                    this._showCustomInput();
                });
            }

            if (selector) {
                selector.addEventListener('change', (e) => {
                    this.loadAlgorithm(e.target.value);
                });
            }

            if (speedSlider) {
                speedSlider.addEventListener('input', (e) => {
                    const speed = parseFloat(e.target.value);
                    this.animator.setSpeed(speed);
                    this._updateLabels();
                    this._saveVizState();
                });
            }
        },

        /**
         * Load an algorithm and generate steps
         * @param {string} algoKey - Algorithm key from registry
         * @param {number|null} restoreStep - 恢复时沿用已保存的数据和步号
         */
        loadAlgorithm(algoKey, restoreStep = null) {
            const algo = this.algorithms[algoKey];
            if (!algo) {
                console.warn('VizView: Unknown algorithm', algoKey);
                return;
            }

            this.currentAlgo = algoKey;
            const prevCategory = this.currentCategory;
            this.currentCategory = algo.category;
            const clamped = this._applySliderSpec();
            if (restoreStep === null && (clamped || prevCategory !== algo.category)) {
                this.generateData();
            }

            // Generate steps
            let rawSteps = [];

            try {
                switch (algo.category) {
                    case 'sort':
                        rawSteps = SortViz[algo.fn](this.currentData);
                        break;
                    case 'list':
                        if (algo.fn === 'listInsert') {
                            const pos = Math.floor(this.currentData.length / 2);
                            // 插入值是随机参数：首次生成后保存，状态恢复时复用同一值，
                            // 保证"数据一致 ⇒ 步骤序列一致"
                            if (this.currentListVal == null) {
                                this.currentListVal = Math.floor(Math.random() * 50) + 10;
                            }
                            rawSteps = ListViz.listInsert(this.currentData, pos, this.currentListVal);
                        } else if (algo.fn === 'listDelete') {
                            const pos = Math.floor(this.currentData.length / 2);
                            rawSteps = ListViz.listDelete(this.currentData, pos);
                        } else if (algo.fn === 'listReverse') {
                            rawSteps = ListViz.listReverse(this.currentData);
                        }
                        break;
                    case 'tree':
                        rawSteps = algo.fn === 'bstInsert'
                            ? TreeViz.bstInsert(this.currentData)
                            : TreeViz.bstDelete(this.currentData, this.currentData[Math.floor(this.currentData.length / 2)]);
                        break;
                    case 'graph':
                        this._currentMatrix = this._customMatrix || this._generateAdjMatrix();
                        rawSteps = GraphViz[algo.fn](this._currentMatrix, 0);
                        break;
                    case 'search': {
                        const data = algo.fn === 'binarySearch'
                            ? this.currentData.slice().sort((a, b) => a - b) : this.currentData;
                        // 查找目标是随机参数：保存以支持状态恢复复现同一序列
                        if (this.currentSearchTarget == null || !data.includes(this.currentSearchTarget)) {
                            this.currentSearchTarget = data[Math.floor(Math.random() * data.length)];
                        }
                        const target = this.currentSearchTarget;
                        if (restoreStep === null && this.currentData.join(',') !== data.join(',')) {
                            DOM.toast('二分查找按排序后的数据演示', 'info');
                        }
                        rawSteps = SearchViz[algo.fn](data, target);
                        break;
                    }
                    // ── 以下为 courseViz 提供的教学配套算法 ──
                    case 'seqlist': {
                        const a = this.currentData.slice(0, 12);
                        const pos = Math.floor(a.length / 2);
                        if (algo.fn === 'arrayInsert') {
                            if (this.currentSeqVal == null) {
                                this.currentSeqVal = Math.floor(Math.random() * 90) + 10;
                            }
                            rawSteps = CourseViz.arrayInsert(a, pos, this.currentSeqVal);
                        } else {
                            rawSteps = CourseViz.arrayDelete(a, pos);
                        }
                        break;
                    }
                    case 'queue':
                        // 循环队列：滑杆值 = 队列容量（CourseViz 内部再钳制 3~8）
                        rawSteps = CourseViz.circularQueue(this._sizeValue());
                        break;
                    case 'stackexpr':
                        rawSteps = CourseViz.infixToPostfix(this.currentExpr || 'a+b*c-(d-e)');
                        break;
                    case 'hanoi':
                        rawSteps = CourseViz.hanoi(this.currentHanoiN || 4);
                        break;
                    case 'tree2':
                        rawSteps = CourseViz.treeTraverse(this.currentData.slice(0, 9), algo.order || 'in');
                        break;
                    case 'heap':
                    case 'huffman':
                    case 'avl':
                    case 'btree':
                        rawSteps = CourseViz[algo.fn](this.currentData.slice(0, this.sliderSpec[algo.category].max));
                        break;
                    case 'hash':
                        rawSteps = CourseViz.hashProbe(this.currentData.slice(0, 9), this.currentHashM || 11);
                        break;
                    case 'topo':
                        rawSteps = CourseViz.topoSort(this.currentDigraph || { n: 6, edges: [{ u: 1, v: 2 }, { u: 1, v: 3 }, { u: 2, v: 4 }, { u: 3, v: 4 }, { u: 4, v: 5 }, { u: 5, v: 6 }] });
                        break;
                    case 'dp':
                        if (algo.fn === 'dpLCS') {
                            const s = this.currentStrings || DEFAULT_LCS;
                            rawSteps = CourseViz.dpLCS(s.T, s.P);
                        } else {
                            rawSteps = CourseViz.dpKnapsack(this.currentKnapsack || DEFAULT_KNAPSACK);
                        }
                        break;
                    case 'ortho': {
                        const sm = this.currentTriples || DEFAULT_SPARSE;
                        rawSteps = CourseViz.orthoList(sm.triples, sm.rows, sm.cols);
                        break;
                    }
                    case 'glist': {
                        // 广义表书写串（如 "(a,(b,c),d)"）由滑杆随机生成或用户自定义
                        const s = this.currentGList || '(a,(b,c),d)';
                        rawSteps = CourseViz[algo.fn](s);
                        break;
                    }
                    case 'string': {
                        const s = this.currentStrings || DEFAULT_STRINGS;
                        rawSteps = SearchViz.kmp(s.T, s.P);
                        break;
                    }
                    case 'sparse': {
                        const sm = this.currentTriples || DEFAULT_SPARSE;
                        rawSteps = SparseMatrixViz.fastTranspose(sm.triples, sm.rows, sm.cols);
                        break;
                    }
                }
            } catch (e) {
                console.error('VizView: Error generating steps', e);
                rawSteps = [];
            }

            this._updatePlayButton(false);
            this._setupCodePanel(algoKey);
            // 前缀计数随步骤保存，后退和重播都不重复累加。
            let comparisons = 0, swaps = 0;
            for (const step of rawSteps) {
                if (step.type === 'compare' || step.countCompare) comparisons++;
                if (step.type === 'swap' || step.countSwap) swaps++;
                step.comparisons = comparisons;
                step.swaps = swaps;
            }
            this.animator.loadSteps(rawSteps, restoreStep ?? 0);
            if (!rawSteps.length) {
                this.render(null);
                this._updateUI(-1, null);
            }
        },

        _redrawCurrentStep() {
            const box = this.renderer?.canvas?.parentElement;
            if (!box || box.clientWidth < 10 || box.clientHeight < 10) return;
            this.renderer.resize();
            this.render(this.animator.steps[this.animator.currentStep]);
        },

        /* ---------------- 可视化状态持久化 ----------------
         * 刷新页面后不再回到默认算法：保存算法选择、速度、滑杆值、
         * 数据（含各类专属输入与随机参数）与步骤位置；数据一致 ⇒
         * 步骤序列一致 ⇒ 可安全恢复到同一画面。 */

        _vizStateKey() {
            return 'dsa-viz-state';
        },

        _collectVizState() {
            return {
                algo: this.currentAlgo,
                category: this.currentCategory,
                speed: this.animator ? this.animator.speed : 1,
                step: this.animator ? this.animator.currentStep : -1,
                comparisons: this.comparisonCount,
                swaps: this.swapCount,
                size: this._sizeValue(),
                data: this.currentData || [],
                strings: this.currentStrings || null,
                triples: this.currentTriples || null,
                glist: this.currentGList || null,
                expr: this.currentExpr || null,
                hanoiN: this.currentHanoiN || null,
                knapsack: this.currentKnapsack || null,
                digraph: this.currentDigraph || null,
                hashM: this.currentHashM || null,
                matrix: this._customMatrix || this._currentMatrix || null,   // 含随机生成的图矩阵
                listVal: this.currentListVal != null ? this.currentListVal : null,      // 链表插入值（随机参数）
                seqVal: this.currentSeqVal != null ? this.currentSeqVal : null,         // 顺序表插入值（随机参数）
                searchTarget: this.currentSearchTarget != null ? this.currentSearchTarget : null,  // 查找目标（随机参数）
                showCode: this.codeVisible ? 1 : 0,                                    // 右侧代码面板开关
                savedAt: Date.now(),
            };
        },

        _saveVizState() {
            if (!this.currentAlgo) return;
            Storage.set(this._vizStateKey(), this._collectVizState());
        },

        /**
         * 恢复上次会话的可视化状态。返回 true 表示已恢复。
         * @private
         */
        _restoreVizState() {
            const saved = Storage.get(this._vizStateKey());
            if (!saved || typeof saved !== 'object') return false;
            const algo = Object.prototype.hasOwnProperty.call(this.algorithms, saved.algo) ? saved.algo : null;
            if (!algo) return false;

            // 恢复控件与数据字段
            const selector = document.getElementById('viz-algo-selector');
            if (selector) selector.value = algo;
            const speedSlider = document.getElementById('viz-speed');
            if (speedSlider && typeof saved.speed === 'number') {
                speedSlider.value = String(saved.speed);
                this.animator.setSpeed(saved.speed);
            }
            this.currentAlgo = algo;
            this.currentCategory = this.algorithms[algo].category;
            this._applySliderSpec();
            const sizeSlider = document.getElementById('viz-size');
            if (sizeSlider && Number.isInteger(saved.size)) sizeSlider.value = String(saved.size);

            this.currentData = Array.isArray(saved.data) && saved.data.every(v => typeof v === 'number' && isFinite(v))
                ? saved.data : null;
            this.currentStrings = saved.strings || null;
            this.currentTriples = saved.triples || null;
            this.currentGList = saved.glist || null;
            this.currentExpr = saved.expr || null;
            this.currentHanoiN = saved.hanoiN || null;
            this.currentKnapsack = saved.knapsack || null;
            this.currentDigraph = saved.digraph || null;
            this.currentHashM = saved.hashM || null;
            this._customMatrix = saved.matrix || null;
            this.currentListVal = saved.listVal != null ? saved.listVal : null;
            this.currentSeqVal = saved.seqVal != null ? saved.seqVal : null;
            this.currentSearchTarget = saved.searchTarget != null ? saved.searchTarget : null;

            // 代码面板开关（旧版存档无该字段时默认开启）
            this.codeVisible = saved.showCode !== 0;
            const codeToggle = document.getElementById('viz-code-toggle');
            if (codeToggle) codeToggle.checked = this.codeVisible;

            // 恢复的数据无效（如版本变更）时放弃恢复，走全新初始化
            if (this.currentData === null && ['string', 'sparse', 'ortho', 'queue', 'stackexpr', 'hanoi', 'topo', 'dp'].indexOf(this.currentCategory) === -1) {
                return false;
            }

            this.loadAlgorithm(algo, Number.isInteger(saved.step) ? saved.step : 0);
            return this.animator.steps.length > 0;
        },

        // 包括调整宽度、重新显示代码和切回本页时，画布与高亮始终同步更新。
        render(step) {
            this._syncCodeHighlight(step);
            if (!this.renderer) return;
            this.renderer.clear();
            if (!step) return;

            const r = this.renderer;
            switch (step.type_list || step.type) {
                case 'list': return ListViz.render(r, step);
                case 'kmp': return SearchViz.renderKmp(r, step);
                case 'sparse': return SparseMatrixViz.render(r, step);
                case 'tree': return TreeViz.render(r, step);
                case 'graph': return GraphViz.render(r, step, this._currentMatrix);
                case 'search': return SearchViz.render(r, step);
                default:
                    if (step.type_list) return CourseViz.render(r, step);
                    this._renderSort(step);
            }
        },

        /**
         * Render sorting step as bar chart
         * @private
         */
        _renderSort(step) {
            if (!step.values) return;
            this.renderer.drawBars(step.values, {
                sorted: step.sorted,
                comparing: ['compare', 'highlight', 'set'].includes(step.type) ? step.indices : [],
                swapping: step.type === 'swap' ? step.indices : []
            });
            if (step.auxLabel) this.renderer.drawText(step.auxLabel, this.renderer.width / 2, 12, '#9b59b6', 12);
        },

        /**
         * Generate random data based on size slider
         * 每个分支都直接使用滑杆值（在类别量程内），保证滑杆真实控制数据规模。
         * 同时清除随机衍生参数（插入值/查找目标）——重新生成数据后必须重新抽取，
         * 否则「随机生成」会复用旧参数（状态恢复路径不走本方法，不受影响）。
         */
        generateData() {
            this.currentListVal = null;
            this.currentSeqVal = null;
            this.currentSearchTarget = null;

            const size = this._sizeValue();

            // KMP：滑杆值为主串长度。
            if (this.currentCategory === 'string') {
                this.currentData = [];
                this.currentStrings = this._randomStrings(size);
                return;
            }

            // 快速转置 / 正交链表：滑杆值 = 非零元个数（1~16）
            if (this.currentCategory === 'sparse' || this.currentCategory === 'ortho') {
                this.currentData = [];
                this.currentTriples = this._randomTriples(size);
                return;
            }

            // 图：滑杆/随机重新生成时会丢弃自定义边表
            if (this.currentCategory === 'graph') {
                this._customMatrix = null;
                this.currentData = [];
                return;
            }

            // 广义表：滑杆值 = 原子个数（3~9），随机生成书写串（嵌套 ≤ 3 层）
            if (this.currentCategory === 'glist') {
                const n = Math.max(3, Math.min(9, size));
                this.currentGList = this._randomGList(n);
                this.currentData = [];
                return;
            }

            // ── courseViz 各类别 ──
            if (this.currentCategory === 'queue') {
                // 队列容量在 loadAlgorithm 时直接取滑杆值，这里无需生成数据
                this.currentData = [];
                return;
            }
            if (['tree', 'tree2', 'avl', 'btree', 'hash'].includes(this.currentCategory)) {
                const hash = this.currentCategory === 'hash';
                const min = hash ? 10 : 1;
                const keys = new Set();
                while (keys.size < size) keys.add(min + Math.floor(Math.random() * (100 - min)));
                this.currentData = [...keys];
                if (hash) this.currentHashM = Math.max(11, Math.min(17, size + 8));
                return;
            }
            if (this.currentCategory === 'huffman') {
                this.currentData = Array.from({ length: size }, () => Math.floor(Math.random() * 19) + 1);
                return;
            }
            if (this.currentCategory === 'topo') {
                // 随机 DAG：只允许 i→j (i<j)，天然无环；滑杆值 = 顶点数（4~8）
                const n = Math.max(4, Math.min(8, size));
                const edges = [];
                for (let i = 1; i <= n; i++)
                    for (let j = i + 1; j <= n; j++)
                        if (Math.random() < 0.35) edges.push({ u: i, v: j });
                if (edges.length === 0) edges.push({ u: 1, v: n });
                this.currentDigraph = { n: n, edges: edges };
                this.currentData = [];
                return;
            }
            if (this.currentCategory === 'stackexpr') {
                // 滑杆值 = 表达式操作数个数（2~8），随机生成合法中缀表达式
                this.currentExpr = this._randomExpr(Math.max(2, Math.min(8, size)));
                this.currentData = [];
                return;
            }
            if (this.currentCategory === 'hanoi') {
                // 滑杆值 = 盘子数（3~6）
                this.currentHanoiN = Math.max(3, Math.min(6, size));
                this.currentData = [];
                return;
            }
            if (this.currentCategory === 'dp') {
                // LCS：串长随滑杆增长（T 6~9，P 4~8），填表规模直观可控
                const tLen = Math.max(4, Math.min(9, 4 + Math.round(size / 2)));
                const pLen = Math.max(3, Math.min(8, 3 + Math.round(size / 4)));
                const s = this._randomStringsOf(tLen, pLen);
                this.currentStrings = s;
                // 背包：物品数（2~5）与容量（4~9）随滑杆增长
                const items = Array.from({ length: Math.max(2, Math.min(5, 2 + Math.round(size / 4))) },
                    () => ({ w: Math.floor(Math.random() * 4) + 1, v: Math.floor(Math.random() * 9) + 1 }));
                this.currentKnapsack = { W: Math.max(4, Math.min(9, 3 + Math.round(size / 3))), items: items };
                this.currentData = [];
                return;
            }

            this.currentData = Array.from({ length: size }, () => Math.floor(Math.random() * 90) + 10);
        },

        /**
         * Generate a random string pair for KMP demo
         * @param {number} [size] - 滑杆数据规模（1~30）= 主串长度，
         *                          模式串长度随其增长（3~12）
         * @private
         */
        _randomStrings(size) {
            const s0 = typeof size === 'number' ? size : 15;
            const tLen = Math.max(1, Math.min(30, s0));
            const pLen = Math.min(tLen, Math.max(3, Math.min(12, Math.round(s0 * 0.4))));
            return this._randomStringsOf(tLen, pLen);
        },

        /**
         * Generate a random string pair with explicit lengths
         * @private
         */
        _randomStringsOf(tLen, pLen) {
            const letters = ['a', 'a', 'a', 'b', 'b', 'c'];
            const randStr = (len) => {
                let s = '';
                for (let i = 0; i < len; i++) {
                    s += letters[Math.floor(Math.random() * letters.length)];
                }
                return s;
            };
            return { T: randStr(tLen), P: randStr(pLen) };
        },

        /**
         * 随机生成含 n 个原子的广义表书写串（互异字母，嵌套 ≤ 3 层括号）
         * 结构规则：每层 1~3 个槽位，越深出现子表的概率越低，最深层只放原子
         * @param {number} n - 原子个数（3~9）
         * @returns {string} 如 "(a,(b,c),d)"
         * @private
         */
        _randomGList(n) {
            const letters = 'abcdefghijklmnopqrstuvwxyz'.split('')
                .sort(() => Math.random() - 0.5).slice(0, n);
            let idx = 0;
            const gen = (depth) => {
                const arr = [];
                const slots = 1 + Math.floor(Math.random() * 3);
                for (let j = 0; j < slots && idx < letters.length; j++) {
                    if (depth < 2 && idx < letters.length - 1 && Math.random() < 0.3) {
                        arr.push(gen(depth + 1));      // 子表槽位
                    } else {
                        arr.push(letters[idx++]);      // 原子槽位
                    }
                }
                return arr;
            };
            const spec = gen(0);
            while (idx < letters.length) spec.push(letters[idx++]);   // 兜底：剩余原子平铺到顶层
            const toStr = (a) => '(' + a.map(e => Array.isArray(e) ? toStr(e) : e).join(',') + ')';
            return toStr(spec);
        },

        /**
         * Generate a random sparse matrix triple table (row-major order)
         * @param {number} [size] - 滑杆数据规模（1~16），直接作为非零元个数
         * @private
         */
        _randomTriples(size) {
            const s0 = typeof size === 'number' ? size : 8;
            const count = Math.max(1, Math.min(16, s0));
            const rows = 4 + Math.floor(Math.random() * 3);   // 4~6
            const cols = 5 + Math.floor(Math.random() * 3);   // 5~7
            const seen = {};
            const triples = [];
            let guard = 0;
            while (triples.length < count && guard++ < 200) {
                const r = Math.floor(Math.random() * rows);
                const c = Math.floor(Math.random() * cols);
                const key = r + ',' + c;
                if (seen[key]) continue;
                seen[key] = true;
                let v = Math.floor(Math.random() * 99) + 1;
                if (Math.random() < 0.15) v = -v;
                triples.push({ r: r, c: c, v: v });
            }
            triples.sort((a, b) => (a.r - b.r) || (a.c - b.c));
            return { rows: rows, cols: cols, triples: triples };
        },

        /**
         * 生成含 nOperands 个操作数的合法随机中缀表达式（含必要的括号）。
         * 采用表达式树：按优先级决定左右子式是否加括号，保证任意拆分都合法，
         * 且长度随操作数个数单调增长——供「中缀→后缀」滑杆（2~8 操作数）使用。
         * @param {number} nOperands
         * @returns {string}
         * @private
         */
        _randomExpr(nOperands) {
            const operands = ['a', 'b', 'c', 'd', 'e', 'x', 'y', 'z'];
            const ops = ['+', '-', '*', '/'];
            const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
            const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
            function gen(n) {
                if (n <= 1) return { s: rand(operands), prec: 3 };
                const nl = randInt(1, n - 1), nr = n - nl;
                const L = gen(nl), R = gen(nr);
                const op = rand(ops);
                const prec = (op === '+' || op === '-') ? 1 : 2;
                // 左子式优先级更低需加括号；右子式优先级 ≤ 当前（含同级右结合歧义）需加括号
                const ls = L.prec < prec ? '(' + L.s + ')' : L.s;
                const rs = R.prec <= prec ? '(' + R.s + ')' : R.s;
                return { s: ls + op + rs, prec: prec };
            }
            return gen(Math.max(1, nOperands | 0)).s;
        },

        /**
         * 读取当前滑杆值（数值）
         * @private
         */
        _sizeValue() {
            const slider = document.getElementById('viz-size');
            return slider ? (parseInt(slider.value, 10) || 10) : 10;
        },

        /**
         * 按当前算法类别应用滑杆量程（min/max）。
         * 若原值超出量程被钳制，返回 true（调用方应重新生成数据）。
         * @returns {boolean}
         * @private
         */
        _applySliderSpec() {
            const slider = document.getElementById('viz-size');
            if (!slider) return false;
            const spec = this.sliderSpec[this.currentCategory] || { min: 4, max: 30 };
            const v = parseInt(slider.value, 10);
            slider.min = String(spec.min);
            slider.max = String(spec.max);
            const clamped = Math.max(spec.min, Math.min(spec.max, isNaN(v) ? spec.min : v));
            const changed = clamped !== v;
            if (changed) slider.value = String(clamped);
            this._updateLabels();
            return changed;
        },

        /**
         * Generate an adjacency matrix for graph algorithms
         * @private
         */
        _generateAdjMatrix() {
            const n = Math.max(2, Math.min(this._sizeValue(), 10));   // 图类滑杆量程 2~10
            const matrix = Array.from({ length: n }, () => new Array(n).fill(0));

            // Create a connected graph with random edges
            // First ensure connectivity with a spanning tree
            for (let i = 1; i < n; i++) {
                const j = Math.floor(Math.random() * i);
                const w = Math.floor(Math.random() * 9) + 1;
                matrix[i][j] = w;
                matrix[j][i] = w;
            }

            // Add a few extra random edges
            const extraEdges = Math.floor(n * 0.6);
            for (let e = 0; e < extraEdges; e++) {
                const i = Math.floor(Math.random() * n);
                const j = Math.floor(Math.random() * n);
                if (i !== j && matrix[i][j] === 0) {
                    const w = Math.floor(Math.random() * 9) + 1;
                    matrix[i][j] = w;
                    matrix[j][i] = w;
                }
            }

            return matrix;
        },

        /**
         * Update play button icon
         * @private
         */
        _updatePlayButton(playing) {
            const btn = document.getElementById('viz-play');
            if (btn) {
                btn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
                btn.classList.toggle('playing', playing);
            }
        },

        /**
         * Update UI after a step change
         * @private
         */
        _updateUI(stepIndex, step) {
            this.comparisonCount = step?.comparisons ?? 0;
            this.swapCount = step?.swaps ?? 0;
            document.getElementById('viz-description').textContent = step?.description || '暂无可播放的步骤';
            document.getElementById('viz-step-count').textContent = `${stepIndex + 1} / ${this.animator.getTotalSteps()}`;
            document.getElementById('viz-comparisons').textContent = this.comparisonCount;
            document.getElementById('viz-swaps').textContent = this.swapCount;
        },

        /**
         * Update slider value labels（数据规模标签带单位，随算法类别变化）
         * @private
         */
        _updateLabels() {
            const sizeSlider = document.getElementById('viz-size');
            const sizeLabel = document.getElementById('viz-size-label');
            const speedSlider = document.getElementById('viz-speed');
            const speedLabel = document.getElementById('viz-speed-label');

            if (sizeSlider && sizeLabel) {
                const spec = this.sliderSpec[this.currentCategory];
                sizeLabel.textContent = sizeSlider.value + (spec && spec.unit ? ' ' + spec.unit : '');
            }
            if (speedSlider && speedLabel) {
                speedLabel.textContent = parseFloat(speedSlider.value).toFixed(2) + 'x';
            }
        },

        // 所有输入共用站内弹窗。只有校验成功后才替换数据、重载动画。
        _showCustomInput() {
            const category = this.currentCategory;
            if (category === 'queue') return DOM.toast('请用数据规模滑杆调节容量（3~8），演示会覆盖队满、队空和回绕。', 'info');
            if (category === 'topo') return DOM.toast('请用数据规模滑杆调节顶点数（4~8），随机生成的有向图保证无环。', 'info');

            this.animator.pause();
            this._updatePlayButton(false);
            const algo = this.currentAlgo;
            const [hint, value] = this._customFields();
            DOM.showModal('自定义 · ' + this.algorithms[algo].name, `
                <form id="viz-data-form">
                    <label for="viz-data-input"></label>
                    <textarea id="viz-data-input" rows="3" spellcheck="false"></textarea>
                    <div role="alert"></div>
                    <div>
                        <button type="button" class="btn btn-outline">取消</button>
                        <button type="submit" class="btn btn-primary">应用数据</button>
                    </div>
                </form>`);
            const form = document.getElementById('viz-data-form');
            const input = form.querySelector('textarea');
            form.querySelector('label').textContent = hint;
            input.value = value;
            input.focus();
            input.select();
            form.querySelector('button[type=button]').onclick = DOM.hideModal;
            input.onkeydown = e => {
                if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                    e.preventDefault();
                    form.requestSubmit();
                }
            };
            form.onsubmit = e => {
                e.preventDefault();
                if (this.currentAlgo !== algo) return DOM.hideModal();
                const error = this._applyCustomInput(input.value.trim());
                if (error) {
                    form.querySelector('[role=alert]').textContent = error;
                    input.focus();
                    return;
                }
                DOM.hideModal();
                this.loadAlgorithm(algo);
            };
        },

        _customFields() {
            switch (this.currentCategory) {
                case 'glist':
                    return ['原子用单个字母或数字，最多 12 个，嵌套不超过 4 层。例如 (a,(b,c),d)', this.currentGList || '(a,(b,c),d)'];
                case 'stackexpr':
                    return ['输入中缀表达式，含 2~8 个单字母或数字，支持 + - * / 和括号，最多 24 个字符。', this.currentExpr || 'a+b*c-(d-e)'];
                case 'hanoi':
                    return ['盘子数为 3~6 的整数。', this.currentHanoiN || 4];
                case 'sparse':
                case 'ortho': {
                    const { triples } = this.currentTriples || DEFAULT_SPARSE;
                    return ['每项按“行,列,值”填写，用分号分隔。行列从 0 开始，最大 29，最多 16 个非零元。',
                        triples.map(t => `${t.r},${t.c},${t.v}`).join('; ')];
                }
                case 'graph': {
                    const matrix = this._currentMatrix;
                    const edges = [matrix.length];
                    matrix.forEach((row, i) => row.forEach((w, j) => {
                        if (i < j && w) edges.push(`${i + 1} ${j + 1} ${w}`);
                    }));
                    return ['先填顶点数 n（2~10），再用分号分隔各条无向边 u v w。顶点编号 1~n，权值 1~99。', edges.join('; ')];
                }
                case 'dp':
                    if (this.currentAlgo === 'dp-knapsack') {
                        const { W, items } = this.currentKnapsack || DEFAULT_KNAPSACK;
                        return ['先填容量（1~9），再用分号分隔最多 5 组物品。每组填重量（1~9）和价值（1~99）。',
                            [W, ...items.map(it => `${it.w} ${it.v}`)].join('; ')];
                    }
                    // LCS 和 KMP 均输入两个串。
                case 'string': {
                    const kmp = this.currentCategory === 'string';
                    const { T, P } = this.currentStrings || (kmp ? DEFAULT_STRINGS : DEFAULT_LCS);
                    return [kmp ? '用逗号分隔主串和模式串，长度上限分别为 30 和 12。' : '用逗号分隔两个串 X 和 Y，长度上限分别为 9 和 8。', T + ',' + P];
                }
                default:
                    return [`用逗号分隔 0~9999 的整数，最多 ${this.sliderSpec[this.currentCategory].max} 个。`, this.currentData.join(', ')];
            }
        },

        _applyCustomInput(input) {
            let size;
            switch (this.currentCategory) {
                case 'glist': {
                    const checked = CourseViz.glistValidate(input);
                    if (!checked.ok) return checked.msg;
                    this.currentGList = input;
                    break;
                }
                case 'stackexpr': {
                    const expr = input.replace(/\s+/g, '');
                    const parsed = this._parseExprInput(expr);
                    if (!parsed.ok) return parsed.msg;
                    this.currentExpr = expr;
                    size = parsed.operandCount;
                    break;
                }
                case 'hanoi':
                    if (!/^[3-6]$/.test(input)) return '请输入 3~6 之间的整数';
                    this.currentHanoiN = size = Number(input);
                    break;
                case 'sparse':
                case 'ortho': {
                    const parsed = this._parseSparseInput(input);
                    if (!parsed.ok) return parsed.msg;
                    const { rows, cols, triples } = parsed;
                    this.currentTriples = { rows, cols, triples };
                    size = triples.length;
                    break;
                }
                case 'graph': {
                    const parsed = this._parseGraphInput(input);
                    if (!parsed.ok) return parsed.msg;
                    size = parsed.n;
                    const matrix = Array.from({ length: size }, () => new Array(size).fill(0));
                    for (const { u, v, w } of parsed.edges) matrix[u - 1][v - 1] = matrix[v - 1][u - 1] = w;
                    this._customMatrix = matrix;
                    break;
                }
                case 'dp':
                    if (this.currentAlgo === 'dp-knapsack') {
                        const parsed = this._parseKnapsackInput(input);
                        if (!parsed.ok) return parsed.msg;
                        this.currentKnapsack = { W: parsed.W, items: parsed.items };
                        break;
                    }
                    // LCS 和 KMP 共用双串校验，长度上限与各自画布一致。
                case 'string': {
                    const kmp = this.currentCategory === 'string';
                    const parsed = this._parseKmpInput(input, kmp ? 30 : 9, kmp ? 12 : 8);
                    if (!parsed.ok) return parsed.msg;
                    this.currentStrings = { T: parsed.T, P: parsed.P };
                    if (kmp) size = parsed.T.length;
                    break;
                }
                default: {
                    const parsed = this._parseNumericInput(input, this.sliderSpec[this.currentCategory].max);
                    if (!parsed.ok) return parsed.msg;
                    const hash = this.currentCategory === 'hash';
                    this.currentData = hash ? [...new Set(parsed.values)] : parsed.values;
                    size = this.currentData.length;
                    if (hash) this.currentHashM = Math.max(11, Math.min(17, size + 8));
                    this.currentListVal = this.currentSeqVal = this.currentSearchTarget = null;
                }
            }
            if (size != null) document.getElementById('viz-size').value = size;
        },

        _parseExprInput(s) {
            if (!s) return { ok: false, msg: '表达式不能为空' };
            if (s.length > 24) return { ok: false, msg: '表达式过长（最多 24 个字符）' };
            let depth = 0, operandCount = 0, expectingOperand = true;
            for (const ch of s) {
                if (expectingOperand && ch === '(') depth++;
                else if (!expectingOperand && ch === ')' && depth > 0) depth--;
                else if (expectingOperand && /[a-zA-Z0-9]/.test(ch)) {
                    expectingOperand = false;
                    operandCount++;
                } else if (!expectingOperand && /[+\-*/]/.test(ch)) {
                    expectingOperand = true;
                } else {
                    return { ok: false, msg: '请检查运算符、操作数和括号的顺序' };
                }
            }
            if (depth !== 0 || expectingOperand) return { ok: false, msg: '表达式末尾缺少操作数或右括号' };
            if (operandCount < 2 || operandCount > 8) return { ok: false, msg: '请输入 2 至 8 个操作数' };
            return { ok: true, operandCount };
        },

        _parseKnapsackInput(input) {
            const [first, ...rest] = input.split(/[,;；、\s]+/).filter(Boolean);
            if (!/^\d+$/.test(first || '')) return { ok: false, msg: '第一项必须是容量 W（整数）' };
            const W = Number(first);
            if (W < 1 || W > 9) return { ok: false, msg: '容量需在 1~9 之间' };
            if (!rest.length || rest.length % 2) return { ok: false, msg: '每件物品需要 2 个整数（重量和价值）' };
            if (rest.length > 10) return { ok: false, msg: '物品过多（最多 5 件）' };
            const items = [];
            for (let i = 0; i < rest.length; i += 2) {
                const w = Number(rest[i]), v = Number(rest[i + 1]);
                if (!Number.isInteger(w) || w < 1 || w > 9 || !Number.isInteger(v) || v < 1 || v > 99) {
                    return { ok: false, msg: '物品重量需为 1~9 的整数，价值需为 1~99 的整数' };
                }
                items.push({ w, v });
            }
            return { ok: true, W, items };
        },

        /**
         * 严格解析逗号分隔的整数序列（供排序/链表/树/查找演示使用）
         * 全部 token 必须是 0~9999 的整数，最多 30 个；任一非法整条拒绝并指明原因
         * @param {string} input
         * @returns {{ok:boolean, values?:number[], msg?:string}}
         */
        _parseNumericInput(input, cap) {
            cap = cap || 30;
            const tokens = String(input || '').split(/[,，、\s]+/).filter(s => s.length > 0);
            if (tokens.length === 0) {
                return { ok: false, msg: '请输入至少一个数字' };
            }
            if (tokens.length > cap) {
                return { ok: false, msg: '元素过多（最多 ' + cap + ' 个，当前 ' + tokens.length + ' 个）' };
            }
            const values = [];
            for (const tok of tokens) {
                if (!/^-?\d+$/.test(tok)) {
                    return { ok: false, msg: '存在无法识别的元素："' + tok + '"（请输入整数）' };
                }
                const n = parseInt(tok, 10);
                if (n < 0) {
                    return { ok: false, msg: '不支持负数：' + tok + '（请输入 0~9999 的整数）' };
                }
                if (n > 9999) {
                    return { ok: false, msg: '数值过大：' + tok + '（请输入 0~9999 的整数）' };
                }
                values.push(n);
            }
            return { ok: true, values: values };
        },

        /**
         * 解析图自定义输入 "n; u v w; u v w; ..."
         * @param {string} input
         * @returns {{ok:boolean, n?:number, edges?:Array, msg?:string}}
         */
        _parseGraphInput(input) {
            const tokens = String(input || '').split(/[,;；、\s]+/).filter(s => s.length > 0);
            if (tokens.length === 0) {
                return { ok: false, msg: '请输入顶点数和边表' };
            }
            const nums = [];
            for (const tok of tokens) {
                if (!/^\d+$/.test(tok)) {
                    return { ok: false, msg: '存在无法识别的数字："' + tok + '"' };
                }
                nums.push(parseInt(tok, 10));
            }
            const n = nums[0];
            if (n < 2 || n > 10) {
                return { ok: false, msg: '顶点数需在 2~10 之间（当前 ' + n + '）' };
            }
            const rest = nums.slice(1);
            if (rest.length === 0 || rest.length % 3 !== 0) {
                return { ok: false, msg: '每条边需要 3 个数（u v 权值），请检查边表格式' };
            }
            const maxEdges = n * (n - 1) / 2;
            const seen = {};
            const edges = [];
            for (let i = 0; i < rest.length; i += 3) {
                const u = rest[i], v = rest[i + 1], w = rest[i + 2];
                if (u < 1 || u > n || v < 1 || v > n) {
                    return { ok: false, msg: '边 (' + u + ',' + v + ') 超出顶点范围 1~' + n };
                }
                if (u === v) {
                    return { ok: false, msg: '不支持自环：(' + u + ',' + v + ')' };
                }
                if (w < 1 || w > 99) {
                    return { ok: false, msg: '边 (' + u + ',' + v + ') 的权值需在 1~99 之间' };
                }
                const key = Math.min(u, v) + ',' + Math.max(u, v);
                if (seen[key]) {
                    return { ok: false, msg: '重复边：(' + u + ',' + v + ')' };
                }
                seen[key] = true;
                edges.push({ u: u, v: v, w: w });
            }
            if (edges.length > maxEdges) {
                return { ok: false, msg: '边数超过 n(n-1)/2 = ' + maxEdges };
            }
            return { ok: true, n: n, edges: edges };
        },

        _parseKmpInput(input, maxT = 30, maxP = 12) {
            const parts = String(input || '').split(/[,，]/).map(s => s.trim());
            const [T, P] = parts;
            if (parts.length !== 2 || !T || !P) return { ok: false, msg: '请用逗号分隔两个非空串' };
            if (T.length > maxT || P.length > maxP) return { ok: false, msg: `两段串的长度上限分别为 ${maxT} 和 ${maxP}` };
            return { ok: true, T, P };
        },

        /**
         * 解析三元组输入，拒绝重复坐标并按行序排序
         * @param {string} input
         * @returns {{ok:boolean, triples?:Array, rows?:number, cols?:number, msg?:string}}
         */
        _parseSparseInput(input) {
            const tokens = String(input || '').split(/[,;；、\s]+/).filter(s => s.length > 0);
            if (tokens.length === 0 || tokens.length % 3 !== 0) {
                return { ok: false, msg: '请按 "行,列,值" 三数一组输入非零元' };
            }
            const badNumber = tokens.find(token => !/^-?\d+$/.test(token) || !Number.isSafeInteger(Number(token)));
            if (badNumber !== undefined) {
                return { ok: false, msg: '存在无法识别的整数：' + badNumber };
            }
            const nums = tokens.map(Number);
            const seen = {};
            const triples = [];
            for (let i = 0; i < nums.length; i += 3) {
                const r = nums[i], c = nums[i + 1], v = nums[i + 2];
                if (r < 0 || c < 0) {
                    return { ok: false, msg: '行号/列号不能为负：(' + r + ',' + c + ',' + v + ')' };
                }
                if (r > 29 || c > 29) {
                    return { ok: false, msg: '行号/列号过大（最大 29）：(' + r + ',' + c + ',' + v + ')' };
                }
                if (v === 0) {
                    return { ok: false, msg: '稀疏矩阵只存非零元，值不能为 0：(' + r + ',' + c + ',' + v + ')' };
                }
                const key = r + ',' + c;
                if (seen[key]) return { ok: false, msg: '同一位置重复输入：(' + key + ')' };
                seen[key] = true;
                triples.push({ r: r, c: c, v: v });
            }
            if (triples.length === 0) {
                return { ok: false, msg: '没有有效的非零元' };
            }
            if (triples.length > 16) {
                return { ok: false, msg: '非零元过多（最多 16 个，便于展示）' };
            }
            triples.sort((a, b) => (a.r - b.r) || (a.c - b.c));
            const rows = Math.max(...triples.map(t => t.r)) + 1;
            const cols = Math.max(...triples.map(t => t.c)) + 1;
            return { ok: true, triples: triples, rows: rows, cols: cols };
        },

        /**
         * 按注册表生成算法下拉选项。
         * @private
         */
        _injectAlgoOptions() {
            const selector = document.getElementById('viz-algo-selector');
            if (!selector) return;
            const prev = selector.value;

            selector.innerHTML = '';
            for (const group of this.algoGroups) {
                const og = document.createElement('optgroup');
                og.label = group.label;
                for (const key of group.keys) {
                    const algo = this.algorithms[key];
                    if (!algo) continue;
                    const opt = document.createElement('option');
                    opt.value = key;
                    opt.textContent = algo.name;
                    og.appendChild(opt);
                }
                if (og.children.length > 0) {
                    selector.appendChild(og);
                }
            }
            if (prev && this.algorithms[prev]) {
                selector.value = prev;
            }
        },

        /**
         * 注入画布配色图例（蓝常规 / 琥珀比较 / 红修改 / 绿完成 / 紫辅助）
         * @private
         */
        _injectLegend() {
            const controls = document.getElementById('viz-controls');
            if (!controls || document.getElementById('viz-legend')) return;

            const items = [
                ['#4a90d9', '常规'],
                ['#f5a623', '比较 / 当前指针'],
                ['#e74c3c', '修改 / 失配'],
                ['#2ecc71', '完成 / 匹配成功'],
                ['#9b59b6', '辅助指针']
            ];

            const legend = document.createElement('div');
            legend.id = 'viz-legend';
            legend.className = 'viz-legend';
            for (const it of items) {
                const item = document.createElement('span');
                item.className = 'viz-legend-item';
                const swatch = document.createElement('span');
                swatch.className = 'viz-legend-swatch';
                swatch.style.background = it[0];
                item.appendChild(swatch);
                item.appendChild(document.createTextNode(it[1]));
                legend.appendChild(item);
            }
            controls.appendChild(legend);
        },

        /**
         * 汇总各算法模块的代码片段表（懒加载缓存）
         * @private
         */
        _codeLibraryMap() {
            if (!this._codeLibrary) {
                this._codeLibrary = Object.assign({}, SortViz.code, SearchViz.code, GraphViz.code,
                    ListViz.code, TreeViz.code, CourseViz.code, SparseMatrixViz.code);
            }
            return this._codeLibrary;
        },

        _setupCodePanel(algoKey) {
            const panel = document.getElementById('viz-code-panel');
            const spec = this._codeLibraryMap()[algoKey];
            if (!panel) return;
            if (spec !== this._codeSpec) {
                this._codeSpec = spec;
                panel.querySelector('.viz-code-head').textContent = spec?.title || '';
                const body = panel.querySelector('.viz-code-body');
                body.innerHTML = spec ? CodeWalkthrough.create(spec.lines.join('\n'), null) : '';
            }
            this._applyCodePanelVisibility();
        },

        _applyCodePanelVisibility() {
            document.getElementById('viz-code-panel').classList.toggle('visible', this.codeVisible && !!this._codeSpec);
        },

        _syncCodeHighlight(step) {
            if (!this.codeVisible || !this._codeSpec) return;
            const body = document.querySelector('#viz-code-panel .viz-code-body');
            const active = CodeWalkthrough.setActiveLine(body, step?.codeLine);
            if (!active) return;
            // 仅滚动面板，避免 scrollIntoView 带动整页。
            const panel = body.getBoundingClientRect();
            const line = active.getBoundingClientRect();
            if (line.top < panel.top + 8 || line.bottom > panel.bottom - 8) {
                body.scrollTop += line.top - panel.top - (body.clientHeight - line.height) / 2;
            }
        }
    };

    window.VizView = VizView;


    /* ============================================================
     * SparseMatrixViz - 稀疏矩阵快速转置可视化（Lesson04 课件 4.3.4）
     *
     * 步骤设计：
     *   ① 统计 num[col]  = A 表中列 col 的非零元个数（扫描 A 表一遍）
     *   ② 递推 cpot[0]=0; cpot[col] = cpot[col-1] + num[col-1]
     *      （cpot[col] 为 B 表中第 col 行非零元的起始存放位置）
     *   ③ 扫描 A 表：j = cpot[A[t].col]，B[j] = 转置(A[t])，cpot[col]++
     *   扫描 A 表两遍，时间复杂度 O(Cols + Terms)。
     * ============================================================ */
    (function () {
        'use strict';

        const SM_COLORS = {
            default: '#4a90d9',   // 常规三元组（蓝）
            active: '#f5a623',    // 正在读取 / 统计（琥珀）
            modify: '#e74c3c',    // 正在写入 / 被修改（红）
            done: '#2ecc71',      // 完成（绿）
            empty: '#eef1f5',     // 空槽位
            label: '#666666',
            sub: '#999999'
        };

        const SparseMatrixViz = {

            code: {
                'sparse-transpose': {
                    title: '快速转置（下标从 0 开始）',
                    lines: [
                        'vector<Triple> B(A.size());',
                        'if (A.empty()) return B;',
                        'vector<int> num(cols, 0), cpot(cols);',
                        'for (auto a : A) ++num[a.c];',
                        'cpot[0] = 0;',
                        'for (int c = 1; c < cols; ++c)',
                        '  cpot[c] = cpot[c-1] + num[c-1];',
                        'for (auto a : A)',
                        '  B[cpot[a.c]++] = {a.c, a.r, a.v};',
                        'return B;',
                    ],
                },
            },

            fastTranspose(triples, rows, cols) {
                const A = (triples || []).map(t => ({ ...t }));
                const B = new Array(A.length).fill(null);
                const num = new Array(Math.max(1, cols | 0)).fill(0);
                const cpot = new Array(num.length).fill(null);
                const steps = [];
                // 三元组只创建不改写，B 的槽位和两个工作数组需逐帧复制。
                const snap = (phase, codeLine, description, active) => steps.push({
                    type_list: 'sparse', phase, codeLine, description, A,
                    B: B.slice(), num: num.slice(), cpot: cpot.slice(), ...active
                });

                snap('init', 1, `稀疏矩阵快速转置：A 为 ${rows}×${cols} 矩阵，按行序存放 ${A.length} 项，为 B 分配同样多的槽位`);
                if (!A.length) {
                    snap('done', 2, '三元组表为空（零矩阵），转置结果 B 仍为空表');
                    return steps;
                }

                snap('num', 3, '① 将 num 清零，准备统计各列非零元个数');
                A.forEach(({ r, c, v }, t) => {
                    num[c]++;
                    snap('num', 4, `扫描 A[${t}] = (${r},${c},${v})，num[${c}]++ → ${num[c]}`,
                        { activeA: t, activeNum: c });
                });

                cpot[0] = 0;
                snap('cpot', 5, '② 求各行起始位置：B 的第 0 行从下标 0 开始', { activeCpot: 0 });
                for (let c = 1; c < num.length; c++) {
                    cpot[c] = cpot[c - 1] + num[c - 1];
                    snap('cpot', 7, `cpot[${c}] = cpot[${c - 1}] + num[${c - 1}] = ${cpot[c - 1]} + ${num[c - 1]} = ${cpot[c]}`,
                        { activeNum: c - 1, activeCpot: c });
                }

                snap('cpot', 8, `位置表计算完成：cpot = [${cpot.join(', ')}]，准备再次扫描 A 表`);
                A.forEach(({ r, c, v }, t) => {
                    const j = cpot[c]++;
                    B[j] = { r: c, c: r, v };
                    snap('place', 9, `③ 将 A[${t}] = (${r},${c},${v}) 转置，写入 B[${j}] = (${c},${r},${v})，cpot[${c}] 从 ${j} 增至 ${cpot[c]}`,
                        { activeA: t, activeB: j, activeCpot: c });
                });
                snap('done', 10, '快速转置完成！先按列计数，再按位置写入。共扫描 A 表两遍，时间复杂度 O(Cols + Terms)，B 表按行有序。');
                return steps;
            },

            /**
             * 渲染：A 三元组表 / num 表 / cpot 表 / B 三元组表
             * @param {VizRenderer} renderer
             * @param {Object} step
             */
            render(renderer, step) {
                if (!renderer || !step) return;
                const { A, B, num, cpot, phase } = step;
                const { ctx, width, height } = renderer;
                // 三元组与辅助数组都可折行，每行单独预留下标空间。
                if (width <= 0 || height <= 0) return;
                const scale = Math.min(1, width / 420);
                const available = width / scale - 24;
                const triplesPerRow = Math.floor(available / 64);
                const colsPerRow = Math.floor(available / 26);
                const rows = 2 * (Math.ceil(A.length / triplesPerRow) + Math.ceil(num.length / colsPerRow));
                const rowH = Math.min(44, (height / scale - 80) / rows);
                const cellH = rowH - 12;
                const C = SM_COLORS;
                ctx.save();
                ctx.scale(scale, scale);
                let y = 4;
                function table(title, data, perRow, active, color, base = C.empty) {
                    const isTriples = data === A || data === B;
                    renderer.drawText(title, 12, y + 8, C.label, 12, 'left');
                    y += 18;
                    const stride = Math.min(isTriples ? 76 : 40, available / Math.min(perRow, data.length || 1));
                    data.forEach((value, i) => {
                        const x = 12 + (i % perRow) * stride;
                        const top = y + Math.floor(i / perRow) * rowH;
                        const w = stride - 4;
                        const fill = i === active ? color : base;
                        if (isTriples && value) {
                            renderer.drawRoundedRect(x, top, w, cellH, 4, fill, `${value.r},${value.c},${value.v}`);
                        } else if (isTriples) {
                            ctx.setLineDash([3, 3]);
                            ctx.strokeStyle = '#ccc';
                            ctx.lineWidth = 1;
                            ctx.strokeRect(x, top, w, cellH);
                            ctx.setLineDash([]);
                        } else {
                            renderer.drawRect(x, top, w, cellH, fill, value ?? '—');
                        }
                        renderer.drawText(i, x + w / 2, top + cellH + 6, C.sub, 9);
                    });
                    y += Math.ceil(data.length / perRow) * rowH;
                }

                table('A 的三元组表（行序）', A, triplesPerRow, step.activeA, C.active, C.default);
                table('num[col]：各列非零元个数', num, colsPerRow, step.activeNum, C.active);
                table(phase === 'place' || phase === 'done' ? 'cpot[col]：下一写入位置' : 'cpot[col]：B 表各行起始位置',
                    cpot, colsPerRow, step.activeCpot, phase === 'place' ? C.modify : C.active, phase === 'done' ? C.done : C.empty);
                table('B 的三元组表（转置结果）', B, triplesPerRow, step.activeB, C.modify, C.done);
                ctx.restore();
            }
        };

        window.SparseMatrixViz = SparseMatrixViz;
    })();
})();
