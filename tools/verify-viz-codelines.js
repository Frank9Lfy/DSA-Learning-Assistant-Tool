// node tools/verify-viz-codelines.js
// 使用页面的真实注册表与代码库，检查全部正常帧，再核对关键分支及画布状态。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const env = vm.createContext({});
env.window = env;
const base = path.join(__dirname, '..', 'js', 'modules', 'visualization');
for (const name of ['sort', 'search', 'graph', 'list', 'tree', 'course', 'view']) {
    const file = name === 'view' ? 'vizView.js' : `algorithms/${name}Viz.js`;
    vm.runInContext(fs.readFileSync(path.join(base, file), 'utf8'), env, { filename: file });
}
const { SortViz, SearchViz, GraphViz, ListViz, TreeViz, CourseViz, SparseMatrixViz, VizView } = env;
const lib = VizView._codeLibraryMap();
const triples = [{ r: 0, c: 1, v: 9 }, { r: 1, c: 0, v: 3 }, { r: 1, c: 1, v: 2 }];

const gens = {
    'bubble-sort': () => SortViz.bubbleSort([5, 2, 8, 1, 9, 3]),
    'selection-sort': () => SortViz.selectionSort([5, 2, 8, 1, 9, 3]),
    'insertion-sort': () => SortViz.insertionSort([5, 2, 8, 1, 9, 3]),
    'merge-sort': () => SortViz.mergeSort([5, 2, 8, 1, 9, 3]),
    'quick-sort': () => SortViz.quickSort([5, 2, 8, 1, 9, 3]),
    'heap-sort': () => SortViz.heapSort([5, 2, 8, 1, 9, 3]),
    'linear-search': () => SearchViz.linearSearch([3, 9, 14, 27, 35, 48], 27),
    'binary-search': () => SearchViz.binarySearch([3, 9, 14, 27, 35, 48], 35),
    'kmp': () => SearchViz.kmp('acabaabaabcacaabc', 'abaabcac'),
    'graph-bfs': () => GraphViz.bfs([[0, 4, 2, 0], [4, 0, 1, 3], [2, 1, 0, 0], [0, 3, 0, 0]], 0),
    'graph-dfs': () => GraphViz.dfs([[0, 4, 2, 0], [4, 0, 1, 3], [2, 1, 0, 0], [0, 3, 0, 0]], 0),
    'graph-dijkstra': () => GraphViz.dijkstra([[0, 4, 2, 0], [4, 0, 1, 3], [2, 1, 0, 0], [0, 3, 0, 0]], 0),
    'list-insert': () => ListViz.listInsert([5, 8, 2, 9], 2, 7),
    'list-delete': () => ListViz.listDelete([5, 8, 2, 9], 3),
    'circular-queue': () => CourseViz.circularQueue(5),
    'infix-to-postfix': () => CourseViz.infixToPostfix('a+b*c-(d-e)'),
    'hanoi': () => CourseViz.hanoi(3),
    'bst-preorder': () => CourseViz.treeTraverse([5, 3, 8, 1, 9, 4], 'pre'),
    'bst-inorder': () => CourseViz.treeTraverse([5, 3, 8, 1, 9, 4], 'in'),
    'bst-postorder': () => CourseViz.treeTraverse([5, 3, 8, 1, 9, 4], 'post'),
    'heap-build': () => CourseViz.heapBuild([7, 3, 9, 1, 8, 2]),
    'heap-insert': () => CourseViz.heapInsert([7, 3, 9, 1, 8, 2]),
    'hash-probe': () => CourseViz.hashProbe([22, 41, 53, 46, 30], 11),
    'topo-sort': () => CourseViz.topoSort({ n: 6, edges: [{ u: 1, v: 2 }, { u: 1, v: 3 }, { u: 2, v: 4 }, { u: 3, v: 4 }, { u: 4, v: 5 }, { u: 5, v: 6 }] }),
    'dp-lcs': () => CourseViz.dpLCS('xyxxz', 'zxzyyz'),
    'dp-knapsack': () => CourseViz.dpKnapsack({ W: 5, items: [{ w: 2, v: 3 }, { w: 3, v: 4 }, { w: 4, v: 5 }] }),
    'glist-build': () => CourseViz.glistBuild('(a,(b,c),d)'),
    'glist-depth': () => CourseViz.glistDepth('(a,(b,c),d)'),
    'glist-print': () => CourseViz.glistPrint('(a,(b,c),d)'),
    'list-reverse': () => ListViz.listReverse([5, 8, 2]),
    'array-insert': () => CourseViz.arrayInsert([5, 8, 2], 1, 4),
    'array-delete': () => CourseViz.arrayDelete([5, 8, 2], 1),
    'bst-insert': () => TreeViz.bstInsert([5, 3, 8, 5]),
    'bst-delete': () => TreeViz.bstDelete([5, 3, 8, 6, 9, 7], 5),
    'huffman': () => CourseViz.huffman([2, 3, 5, 7]),
    'avl-insert': () => CourseViz.avlInsert([10, 20, 30, 40, 50, 25]),
    'btree-insert': () => CourseViz.btreeInsert([5, 3, 7, 4, 2]),
    'ortho-list': () => CourseViz.orthoList(triples, 2, 2),
    'sparse-transpose': () => SparseMatrixViz.fastTranspose(triples, 2, 2),
    'glist-headtail': () => CourseViz.glistHeadTail('(a,(b,c),d)'),
};

// 不能仅遍历已有片段，否则漏配代码的算法会被跳过。
const keys = Object.keys(VizView.algorithms).sort();
assert.deepEqual(Object.keys(lib).sort(), keys, '注册表与代码库不一致');
assert.deepEqual(Object.keys(gens).sort(), keys, '缺少测试入口');
assert.deepEqual(Array.from(VizView.algoGroups.flatMap(g => g.keys)).sort(), keys, '菜单重复或缺项');

let frames = 0;
function verify(key, steps) {
    const { lines } = lib[key];
    assert.ok(steps.length, key + ' 没有步骤');
    for (const [index, step] of steps.entries()) {
        const n = step.codeLine;
        assert.ok(Number.isInteger(n) && lines[n - 1]?.trim(),
            `${key} 第 ${index + 1} 步无法高亮第 ${n} 行 · ${step.description}`);
    }
    frames += steps.length;
    return steps;
}

const runs = {};
for (const key of keys) {
    lib[key].lines.forEach((line, i) => {
        assert.ok(line.length <= 46 && !line.includes('\n'), `${key} 第 ${i + 1} 行超宽或含换行`);
    });
    runs[key] = verify(key, gens[key]());
}

// 既有行号检查改为覆盖所有同类操作，同时可直接校验实际高亮的语句。
function spot(key, predicate, expected, label, steps = runs[key]) {
    const matches = steps.filter(predicate);
    assert.ok(matches.length, `${key} 找不到步骤「${label}」`);
    for (const step of matches) {
        const line = lib[key].lines[step.codeLine - 1];
        const context = `${key}「${label}」第 ${step.codeLine} 行 ${line} · ${step.description}`;
        if (expected instanceof RegExp) assert.match(line, expected, context);
        else assert.equal(step.codeLine, expected, context);
    }
}
spot('quick-sort', s => /^选择基准元素 pivot/.test(s.description), 8, '选基准');
spot('quick-sort', s => /把它交换到左侧/.test(s.description), 13, '小于区交换');
spot('binary-search', s => /目标在右半部分/.test(s.description), 8, 'low=mid+1');
spot('kmp', s => /失配 → 查 next/.test(s.description), 18, '失配查next');
spot('graph-bfs', s => /加入队列$/.test(s.description) && /邻居/.test(s.description), 11, '邻居入队');
spot('graph-dijkstra', s => /前驱节点/.test(s.description), 8, '松弛更新');
spot('infix-to-postfix', s => /操作数 .* 直接进入输出区/.test(s.description), 4, '操作数直出');
spot('list-insert', s => /① 执行 s->next/.test(s.description), 7, '先接后继');
spot('list-insert', s => /② 执行 p->next = s/.test(s.description), 8, '再改前驱');
spot('circular-queue', s => /rear 后移/.test(s.description), 6, '入队rear后移');
spot('hanoi', s => /移到/.test(s.description) && /第 \d+ 步/.test(s.description), 4, 'move语句');
spot('bst-preorder', s => /弹出栈顶.*并立即访问/.test(s.description), 6, '弹出即访问');
spot('bst-inorder', s => /入栈，cur 走向左孩子/.test(s.description), 5, '左链入栈');
spot('bst-postorder', s => /第一次到栈顶/.test(s.description), 7, '置tag压孩子');
spot('heap-insert', s => /交换上浮/.test(s.description), 7, '上浮交换');
spot('hash-probe', s => /线性探测第/.test(s.description), 5, '向后探测');
spot('dp-lcs', s => /相等 →/.test(s.description), 7, '取左上+1');
spot('dp-knapsack', s => /装不下/.test(s.description), 5, '装不下');
spot('glist-build', s => /——原子 /.test(s.description), 8, '原子入链');
spot('glist-depth', s => /递归求其深度/.test(s.description), 7, '递归子表');
spot('glist-print', s => /本层扫描结束/.test(s.description), 10, '离开输出右括号');

spot('bubble-sort', s => s.type === 'swap', /swap\(arr\[j\]/, '交换相邻元素');
spot('selection-sort', s => /更新最小值索引/.test(s.description), /minIdx = j/, '更新最小值');
spot('insertion-sort', s => s.type === 'compare', /arr\[j\] > key/, '与暂存值比较');
spot('merge-sort', s => s.type === 'compare', /L\[i\] <= R\[j\]/, '比较左右缓冲区');
spot('heap-sort', s => /已排序就位/.test(s.description), /heapify\(arr, i, 0\)/, '缩小堆后调整');
spot('linear-search', s => s.countCompare, /arr\[i\] == key/, '顺序比较');
spot('graph-dfs', s => /^回溯/.test(s.description), /回溯/, '递归返回');
spot('list-delete', s => /执行 p->next/.test(s.description), /p->next = q->next/, '绕过待删节点');
spot('list-reverse', s => /执行 curr->next/.test(s.description), /curr->next = prev/, '反向链接');
spot('array-insert', s => /后移到/.test(s.description), /a\[i \+ 1\] = L.a\[i\]/, '向后搬移');
spot('array-delete', s => /前移到/.test(s.description), /a\[i\] = L.a\[i \+ 1\]/, '向前搬移');
spot('bst-insert', s => /跳过重复值/.test(s.description), /continue/, '拒绝重复键');
spot('bst-delete', s => /沿左分支/.test(s.description), /while .*left/, '查找中序后继');
spot('heap-build', s => s.countSwap, /swap/, '交换下沉');
spot('huffman', s => /WPL 累计/.test(s.description), /WPL \+=/, '合并后累加权值');
spot('avl-insert', s => /^RL 型/.test(s.description), /RL.*右旋.*左旋/, '右左双旋');
spot('topo-sort', s => /删除边/.test(s.description), /--indeg/, '删除出边');
spot('sparse-transpose', s => s.phase === 'place', /B\[cpot\[a.c\]\+\+\]/, '转置后写入');
spot('ortho-list', s => s.nodes.length === 1, /行尾追加.*列尾追加/, '链入行列');
spot('btree-insert', s => /新根/.test(s.description), /新根/, '根分裂');
spot('glist-headtail', s => /^tail\(L\)/.test(s.description), /tail\(L\) =/, '求表尾');

// 行号合法仍可能指向错误分支。核对操作前后的状态，包含普通输入走不到的情况。
for (const s of runs.kmp.filter(s => s.phase === 'match')) {
    assert.equal(s.align, s.i - s.j);
    if (s.result === 'shift') assert.equal(s.j, s.next[s.readNext]);
}
const deletion = runs['bst-delete'];
assert.notEqual(deletion[1].highlights[5], deletion[2].highlights[5], '比较帧被后续删除颜色污染');
assert.equal(deletion.at(-1).tree.right.left.val, 7, '后继的右子树丢失');
const transpose = runs['sparse-transpose'];
for (const s of transpose.filter(s => s.phase === 'place')) {
    const { r, c, v } = s.A[s.activeA];
    const b = s.B[s.activeB];
    assert.deepEqual([b.r, b.c, b.v, s.cpot[c]], [c, r, v, s.activeB + 1]);
}
assert.deepEqual(transpose.at(-1).cpot, transpose.at(-2).cpot, '完成时写入位置回退');

const branch = (key, steps, match, code) => spot(key, s => match.test(s.description), code, match, verify(key, steps));
branch('binary-search', SearchViz.binarySearch([1, 4, 9], 2), /目标在左半部分/, /high = mid - 1/);
branch('linear-search', SearchViz.linearSearch([1], 0), /未找到/, /return -1/);
branch('list-delete', ListViz.listDelete([0], 0), /执行 head/, /head = q->next/);
branch('bst-delete', TreeViz.bstDelete([1], 2), /不在树中/, /reportMissing/);
branch('bst-preorder', CourseViz.treeTraverse([1, 2], 'pre'), /^右孩子/, /push\(node.right\)/);
branch('dp-knapsack', CourseViz.dpKnapsack({ W: 2, items: [{ w: 2, v: 1 }] }), /，选第/, / = take/);
branch('topo-sort', CourseViz.topoSort({ n: 2, edges: [{ u: 1, v: 2 }, { u: 2, v: 1 }] }), /存在回路/, /return -1/);

branch('bst-delete', TreeViz.bstDelete([1], 1), /断开指向/, /\*p = nullptr/);
branch('bst-delete', TreeViz.bstDelete([1, 2], 1), /用子节点/, /q->left \?/);
branch('graph-dijkstra', GraphViz.dijkstra([[0, 0], [0, 0]], 0), /均不可达/, /dist 有限/);
branch('hash-probe', CourseViz.hashProbe([0, 1, 2, 3, 4, 5, 6, 7], 7), /表满/, /i == m/);
branch('glist-headtail', CourseViz.glistHeadTail('()'), /不能取/, /空表/);
branch('dp-knapsack', CourseViz.dpKnapsack({ W: 1, items: [{ w: 1, v: 1 }, { w: 1, v: 1 }] }),
    /，不选第 2 件/, /take >/);

for (const [type, data] of Object.entries({ LL: [3, 2, 1], LR: [3, 1, 2], RR: [1, 2, 3], RL: [1, 3, 2] })) {
    const steps = verify('avl-insert', CourseViz.avlInsert(data));
    const rotation = steps.findIndex(s => s.description.startsWith(type + ' 型'));
    assert.ok(rotation > 0 && lib['avl-insert'].lines[steps[rotation].codeLine - 1].includes(type));
    assert.equal(steps[rotation - 1].root.bf, type.startsWith('L') ? -2 : 2, '课程按右高减左高定义 bf');
    assert.equal(steps[rotation].root.key, 2);
}
for (let k = 3; k <= 8; k++) {
    const steps = verify('circular-queue', CourseViz.circularQueue(k));
    for (const [phrase, line] of [['队满，入队失败', 4], ['队空，出队失败', 11], ['rear 后移', 6], ['front 后移', 13]]) {
        spot('circular-queue', s => s.description.includes(phrase), line, phrase, steps);
    }
    assert.equal(steps.filter(s => s.description.includes('回绕到开头')).length, 2);
}

// 用实际播放器验证中途恢复、回退和重置。恢复时不得先触发首帧。
vm.runInContext(fs.readFileSync(path.join(base, 'animator.js'), 'utf8'), env);
const player = new env.Animator();
const played = [];
player.onStep((i, step) => played.push([i, step.codeLine]));
const shift = runs.kmp.findIndex(s => s.result === 'shift');
player.loadSteps(runs.kmp, shift);
player.prev();
player.next();
player.reset();
assert.deepEqual(played, [[shift, 18], [shift - 1, 15], [shift, 18], [0, 3]]);

// 对话框输入错误时，之前的动画数据与滑杆不能被部分覆盖。
const slider = { value: 4 };
env.document = { getElementById: id => id === 'viz-size' ? slider : null };
VizView.currentCategory = 'ortho';
assert.equal(VizView._applyCustomInput('0,0,12; 29,29,-8'), undefined);
const matrix = VizView.currentTriples;
assert.deepEqual([matrix.rows, matrix.cols, slider.value], [30, 30, 2]);
assert.match(VizView._applyCustomInput('1,0,3;1,0,5'), /重复/);
assert.equal(VizView.currentTriples, matrix);
assert.equal(slider.value, 2);
assert.equal(VizView._parseExprInput('a+()').ok, false);
assert.equal(VizView._parseKnapsackInput('5; 1 2; 3 4').items.length, 2);

// 互动教学也使用 CodeWalkthrough。初始选中行要有注释，每条注释都要落在语句上。
for (const part of [1, 2]) {
    const file = path.join(base, '../teaching', `lessons-data-${part}.js`);
    vm.runInContext(fs.readFileSync(file, 'utf8'), env, { filename: file });
}
let notes = 0;
for (const [lesson, { steps }] of Object.entries(env.LessonData)) {
    for (const { code, title } of steps) {
        if (!code) continue;
        const lines = code.code.split('\n');
        assert.ok(code.explanations[code.activeLine], `${lesson}「${title}」默认选中行没有注释`);
        for (const n of Object.keys(code.explanations)) {
            assert.ok(lines[n - 1]?.replace(/\/\/.*/, '').match(/[^\s{}]/), `${lesson}「${title}」注释行 ${n} 无对应语句`);
            notes++;
        }
    }
}

console.log(`通过 · ${keys.length} 种算法 · ${frames} 步，含分支、代码语句和画布状态校验 · ${notes} 条教学注释`);
