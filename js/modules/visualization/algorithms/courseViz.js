/* ============================================================
 * courseViz.js - 交互教学配套算法可视化合集
 *
 * 覆盖教学模块讲解的其余算法/数据结构操作：
 *   顺序表插入/删除、循环队列、中缀→后缀（栈）、汉诺塔（递归栈）、
 *   二叉树前/中/后序遍历（非递归栈过程）、筛选法建堆、堆插入（上滤）、
 *   哈夫曼树构造、AVL 插入与四种旋转、散列线性探测、拓扑排序、
 *   LCS / 0-1 背包 DP 填表、B 树插入与分裂、正交链表（十字链表）、
 *   广义表建立 / 求表头表尾 / 递归求深度 / 递归遍历打印
 *
 * 步骤通过 type_list 分发到本文件的轻量渲染器：
 *   'array'  通用数组格子（顺序表/队列/堆/散列/拓扑，支持指针标记与序列行）
 *   'expr'   表达式三行视图（输入串+指针 / 运算符栈 / 输出串）
 *   'hanoi'  汉诺塔三柱
 *   'dp'     DP 填表网格（LCS / 背包）
 *   'ctree'  通用二叉树（按结点 id 布局，支持 bf 标注；哈夫曼/AVL）
 *   'btree'  B 树多键结点分层布局
 *   'ortho'  正交链表（行链表 + 列链表双向箭头）
 *   'glist'  广义表（utype 三类结点 + tlink/hlink 指针）
 * ============================================================ */

const CourseViz = (() => {
    'use strict';

    const C = {
        blue: '#4a90d9', amber: '#f5a623', red: '#e74c3c', green: '#2ecc71',
        purple: '#9b59b6', gray: '#b9c2cc', empty: '#eef1f5',
        label: '#666666', sub: '#999999', text: '#333333'
    };

    /* ── 右侧代码面板配套片段（与各生成器步骤严格同构，key 与注册表一致） ── */
    const CODE = {
        'array-insert': {
            title: '顺序表插入（从后向前移动）',
            lines: [
                'void insert(List &L, int pos, int x) {',
                '  for (int i = L.n - 1; i >= pos; --i)',
                '    L.a[i + 1] = L.a[i];',
                '  L.a[pos] = x; ++L.n;',
                '}',
            ],
        },
        'array-delete': {
            title: '顺序表删除（从前向后移动）',
            lines: [
                'void erase(List &L, int pos) {',
                '  for (int i = pos; i < L.n - 1; ++i)',
                '    L.a[i] = L.a[i + 1];',
                '  --L.n;   // 原末尾不再属于表',
                '}',
            ],
        },
        'circular-queue': {
            title: '循环队列（牺牲一格法判满判空）',
            lines: [
                '// 队空: front == rear；队满: (rear+1)%k == front',
                'Status EnQueue(SqQueue &Q, int x) {',
                '  if ((Q.rear + 1) % k == Q.front)',
                '    return ERROR;',
                '  Q.base[Q.rear] = x;',
                '  Q.rear = (Q.rear + 1) % k;',
                '  return OK;',
                '}',
                'Status DeQueue(SqQueue &Q, int &x) {',
                '  if (Q.front == Q.rear)',
                '    return ERROR;',
                '  x = Q.base[Q.front];',
                '  Q.front = (Q.front + 1) % k;',
                '  return OK;',
                '}',
                '// 指针循环前进，保留一格区分空与满',
            ],
        },
        'infix-to-postfix': {
            title: '中缀转后缀（运算符栈法）',
            lines: [
                '串 infixToPostfix(char E[]) {',
                '  for (读入的每个字符 ch) {',
                '    if (ch 是操作数)',
                '      直接输出 ch;',
                '    else if (ch == \'(\')',
                '      Push(OPTR, ch);',
                '    else if (ch == \')\') {',
                '      while (栈不空 && 栈顶 != \'(\') 输出 Pop();',
                '      if (栈空) 报错; else Pop(); // 弃 \'(\'',
                '    } else if (ch 是运算符) {',
                '      while (栈顶是运算符 && 优先级(栈顶) >= 优先级(ch))',
                '        输出 Pop();',
                '      Push(OPTR, ch);',
                '    } else 报错; // 非法字符',
                '  }',
                '  while (栈不空) {',
                '    if (栈顶 == \'(\') 报错;',
                '    输出 Pop();',
                '  }',
                '  return 输出串;',
                '}',
            ],
        },
        'hanoi': {
            title: '汉诺塔（递归分解：n-1 + 1 + n-1）',
            lines: [
                'void hanoi(int n, char A, char B, char C) {',
                '  if (n == 0) return;',
                '  hanoi(n - 1, A, C, B);   // 上面 n-1 个: A→B',
                '  move(A, C);              // 最大盘: A→C',
                '  hanoi(n - 1, B, A, C);   // n-1 个: B→C',
                '}',
            ],
        },
        'bst-preorder': {
            title: '先序遍历（非递归：弹出即访问）',
            lines: [
                'void preorder(TreeNode root) {',
                '  Stack<TreeNode> S;',
                '  if (root) S.push(root);',
                '  while (!S.empty()) {',
                '    TreeNode node = S.pop();',
                '    visit(node);            // 根最先',
                '    if (node.right != null)',
                '      S.push(node.right);   // 先压右',
                '    if (node.left != null)',
                '      S.push(node.left);    // 再压左',
                '  }',
                '  return;  // 栈空，访问完成',
                '}',
            ],
        },
        'bst-inorder': {
            title: '中序遍历（非递归：左链入栈）',
            lines: [
                'void inorder(TreeNode root) {',
                '  TreeNode cur = root;',
                '  while (cur != null || !S.empty()) {',
                '    while (cur != null) {   // 左链一路入栈',
                '      S.push(cur); cur = cur.left;',
                '      // 左路到头后再弹栈',
                '    }',
                '    TreeNode node = S.pop();',
                '    visit(node); cur = node.right;',
                '    // 继续遍历右子树',
                '  }',
                '  return;  // 指针为空且栈空，访问完成',
                '}',
            ],
        },
        'bst-postorder': {
            title: '后序遍历（非递归：tag 标记二次到顶）',
            lines: [
                'void postorder(TreeNode root) {',
                '  // 栈元素 (node, tag)，tag 标记是否到过栈顶',
                '  if (root) S.push({root, false});',
                '  while (!S.empty()) {',
                '    auto &top = S.top();',
                '    if (!top.tag) {         // 第一次到栈顶',
                '      top.tag = true;      // 暂不访问',
                '      if (top.node.right != null)',
                '        S.push({右孩子, false});',
                '      if (top.node.left != null)',
                '        S.push({左孩子, false});',
                '    } else {                // 第二次到栈顶',
                '      node = S.pop().node;',
                '      visit(node);          // 左右完成后访问',
                '    }',
                '  }',
                '  return;  // 栈空，访问完成',
                '}',
            ],
        },
        'heap-build': {
            title: '筛选法建堆（自底向上，最小堆）',
            lines: [
                'void buildMinHeap(int a[], int n) {',
                '  for (int i = n / 2 - 1; i >= 0; i--)',
                '    siftDown(a, i, n);   // 最后非叶结点起',
                '  return;  // 所有非叶结点调整完毕',
                '}',
                'void siftDown(int a[], int i, int n) {',
                '  while (2 * i + 1 < n) {',
                '    small = 较小孩子的下标;',
                '    if (a[small] < a[i]) {',
                '      swap(a[i], a[small]); i = small;',
                '    } else break;           // 父小则就位',
                '  }',
                '}',
            ],
        },
        'heap-insert': {
            title: '堆插入（上滤：与父比较逐层上浮）',
            lines: [
                'void heapInsert(int a[], int &n, int x) {',
                '  a[n] = x;              // 放到堆尾',
                '  int i = n; n++;',
                '  while (i > 0) {',
                '    int p = (i - 1) / 2; // 父结点下标',
                '    if (a[i] < a[p]) {',
                '      swap(a[i], a[p]);  // 比父小，上浮',
                '      i = p;',
                '    } else break;        // 不小于父，就位',
                '  }',
                '  return;  // 上滤结束，最小堆性质恢复',
                '}',
            ],
        },
        'huffman': {
            title: '哈夫曼树（反复合并两棵最小树）',
            lines: [
                'if (权值数 < 2) 提示补充权值;',
                '森林 F = 各权值对应的单结点树; WPL = 0;',
                'while (F.size() > 1) {',
                '  a, b = 选出 F 中权值最小的两棵树;',
                '  t = 合并(a, b); // 权值为 a.w + b.w',
                '  用 t 替换 F 中的 a, b; WPL += t.w;',
                '}',
                'return F 中唯一的树和 WPL;',
            ],
        },
        'avl-insert': {
            title: 'AVL 插入（按失衡类型旋转）',
            lines: [
                'root = null;  // bf = 右子树高 - 左子树高',
                'for (key in keys) {',
                '  按二叉搜索树规则查找 key;',
                '  if (已存在) continue;',
                '  插入叶子，回溯找最近的失衡结点 p;',
                '  if (无失衡) continue;',
                '  if (LL) 右旋(p);',
                '  else if (RR) 左旋(p);',
                '  else if (LR) 左旋(p.left), 右旋(p);',
                '  else if (RL) 右旋(p.right), 左旋(p);',
                '}',
                'return root;',
            ],
        },
        'hash-probe': {
            title: '散列线性探测（Hi = (H+i) % m）',
            lines: [
                '初始化 m 个空槽，已存个数 n = 0;',
                'for (key in keys) {',
                '  int h = (key % m + m) % m, i = 0;',
                '  while (i < m && HT[(h + i) % m] 非空)',
                '    ++i;                 // 冲突，向后一格',
                '  if (i == m) break;    // 表满',
                '  HT[(h + i) % m] = key; ++n;',
                '}',
                '装填因子 α = n / m;',
            ],
        },
        'topo-sort': {
            title: '拓扑排序（反复取入度 0 顶点）',
            lines: [
                '序列 topoSort(Graph G) {',
                '  // 初始化各顶点入度 indeg[]',
                '  for (int i = 0; i < n; i++) {',
                '    取入度为 0 且未输出的顶点 v;',
                '    if (找不到 v) return -1; // 有环',
                '    输出 v 并标记为已输出;',
                '    for (v 的每条出边 (v, w))',
                '      if (--indeg[w] == 0) w 可输出;',
                '  }',
                '  return 拓扑序列;',
                '}',
            ],
        },
        'dp-lcs': {
            title: '最长公共子序列（双串填表）',
            lines: [
                '// dp[i][j]: X前i个与Y前j个的 LCS 长度',
                'dp[0][j] = dp[i][0] = 0; // 首行、首列',
                'for (int i = 1; i <= m; i++) {',
                '  for (int j = 1; j <= n; j++) {',
                '    // 比较两个前缀的末字符',
                '    if (X[i-1] == Y[j-1])',
                '      dp[i][j] = dp[i-1][j-1] + 1; // ↖',
                '    else',
                '      dp[i][j] = max(dp[i-1][j], dp[i][j-1]);',
                '  }',
                '}',
                'return dp[m][n];  // LCS 长度',
            ],
        },
        'dp-knapsack': {
            title: '0-1 背包（二维填表，选/不选取大）',
            lines: [
                '// dp[i][j]: 前 i 件、容量 j 的最大价值',
                'dp[0][j] = dp[i][0] = 0; // 首行、首列',
                'for (int i = 1; i <= n; i++)',
                '  for (int j = 1; j <= W; j++) {',
                '    dp[i][j] = dp[i-1][j];    // 不选',
                '    if (j >= w[i]) {',
                '      take = dp[i-1][j-w[i]] + v[i];',
                '      if (take > dp[i][j])',
                '        dp[i][j] = take;      // 选更优',
                '    }',
                '  }',
                'return dp[n][W]; // 最大价值',
            ],
        },
        'btree-insert': {
            title: '3 阶 B 树插入（溢出时向上分裂）',
            lines: [
                'root = null; // 每个结点至多两个关键字',
                'for (k in keys) {',
                '  if (!root) { root = 新结点(k); continue; }',
                '  沿关键字区间向下查找 k;',
                '  if (已存在) continue;',
                '  在叶结点 p 中有序插入 k;',
                '  while (p 有 3 个关键字) {',
                '    将 p 分裂为左右结点，取出中间键 x;',
                '    if (p 是根) {',
                '      root = 新根(x, 左结点, 右结点); break;',
                '    }',
                '    将 x 和右结点插入父结点，p 上移一层;',
                '  }',
                '}',
                'return root;',
            ],
        },
        'ortho-list': {
            title: '正交链表（按行序依次链入）',
            lines: [
                '初始化空行链 rhead[] 和空列链 chead[];',
                'for (行序三元组 (i, j, v)) {',
                '  p = 新结点(i, j, v);',
                '  行尾追加(rhead[i], p); 列尾追加(chead[j], p);',
                '}',
                'return rhead, chead;',
            ],
        },
        'glist-build': {
            title: '广义表建立（utype 三类结点 + tlink 链）',
            lines: [
                '// 表头 utype=0 / 原子=1 / 子表=2；tlink 同层链',
                'GList create(元素序列 S) {',
                '  建立本层表头结点 hp;',
                '  tail = hp;',
                '  for (S 中的每个元素 e) {',
                '    if (e 是原子) {',
                '      p = 新原子结点(utype=1, 值 e);',
                '      tail->tlink = p; tail = p;',
                '    } else {              // e 是子表',
                '      p = 新子表结点(utype=2, hlink=新表头);',
                '      tail->tlink = p; tail = p;',
                '      递归填充(p->hlink, e); // 完成后返回',
                '    }',
                '  }',
                '  return hp;',
                '}',
            ],
        },
        'glist-headtail': {
            title: '广义表求表头与表尾',
            lines: [
                'if (L 是空表) 报错; // 无表头和表尾',
                'first = L->tlink; // 首个元素结点',
                'head(L) = first 的原子值或子表;',
                'tail(L) = 由 first->tlink 起的链组成的表;',
                'if (tail(L) 非空) {',
                '  second = head(tail(L));',
                '  if (second 是非空子表) head(second);',
                '  tail(tail(L));',
                '}',
                '// head 得到一个元素，tail 一定得到表',
            ],
        },
        'glist-depth': {
            title: '广义表递归求深度（1 + max 子表深度）',
            lines: [
                'int depth(GList L) {',
                '  if (L 是空表) return 1;    // 空表深度 1',
                '  int m = 0;',
                '  for (p = L 首元素; p; p = p->tlink) {',
                '    if (p->utype == 原子)',
                '      continue;             // 原子深度 0',
                '    int d = depth(p->hlink); // 递归子表',
                '    if (d > m) m = d;       // 记录最大',
                '  }',
                '  return m + 1;             // 本层+最深子表',
                '}',
                'D = depth(L);',
            ],
        },
        'glist-print': {
            title: '广义表递归打印（建立的逆过程）',
            lines: [
                'void printGList(GList L) {',
                '  printf("(");',
                '  for (p = L 首元素; p; p = p->tlink) {',
                '    if (不是首个元素) printf(",");',
                '    if (p->utype == 原子)',
                '      printf("%c", p->value); // 输出原子值',
                '    else',
                '      printGList(p->hlink); // 递归进子表',
                '  }',
                '  printf(")");',
                '}',
                'printGList(L);   // 完整输出广义表',
            ],
        },
    };

    /* ══════════════════════ 通用工具 ══════════════════════ */

    function mkArrayStep(cells, pointers, description, codeLine, seq = null) {
        return { type_list: 'array', cells, pointers, description, codeLine, seq };
    }

    const cell = (text, color = C.blue, sub) => ({ text: String(text), color, sub });
    const arrayCells = (a, hl = {}) => a.map((v, i) => cell(v, hl[i]));

    function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

    /* ══════════════════════ 顺序表插入/删除 ══════════════════════ */

    function arrayInsert(arr, pos, val) {
        const a = arr.slice();
        const steps = [mkArrayStep(arrayCells(a, { [pos]: C.amber }), { [pos]: '插入位置' },
            `顺序表插入：在下标 ${pos} 处插入 ${val}。从尾部开始后移，避免覆盖，时间 O(n)`, 1)];
        for (let i = a.length - 1; i >= pos; i--) {
            a[i + 1] = a[i];
            const cells = arrayCells(a, { [pos]: C.amber, [i]: C.red, [i + 1]: C.red });
            steps.push(mkArrayStep(cells, { [pos]: '插入位置', [i + 1]: '后移' },
                `元素 ${a[i]}（原下标 ${i}）后移到下标 ${i + 1}`, 3));
        }
        a[pos] = val;
        steps.push(mkArrayStep(arrayCells(a, { [pos]: C.green }), { [pos]: '新元素' },
            `将 ${val} 放入下标 ${pos}，插入完成，表长变为 ${a.length}`, 4));
        return steps;
    }

    function arrayDelete(arr, pos) {
        const a = arr.slice();
        const steps = [mkArrayStep(arrayCells(a, { [pos]: C.amber }), { [pos]: '删除' },
            `顺序表删除：删除下标 ${pos} 处的元素 ${arr[pos]}。后续元素需整体前移填补空位，时间 O(n)`, 1)];
        for (let i = pos; i < a.length - 1; i++) {
            a[i] = a[i + 1];
            steps.push(mkArrayStep(arrayCells(a, { [i]: C.red }), { [i]: '前移' },
                `元素 ${a[i]}（原下标 ${i + 1}）前移到下标 ${i}，填补空位`, 3));
        }
        a.pop();
        steps.push(mkArrayStep([...a.map(v => cell(v, C.green)), cell('', C.empty)], {},
            `删除完成：${arr[pos]} 已移出，表长变为 ${a.length}`, 4));
        return steps;
    }
    /* ══════════════════════ 循环队列 ══════════════════════ */

    function circularQueue(k) {
        k = Math.max(3, Math.min(8, k | 0 || 4));
        const que = new Array(k).fill(null);
        let front = 0, rear = 0;
        const steps = [];
        const seqOut = [];
        const snap = (description, codeLine) => {
            const cells = que.map(v => v === null ? cell('', C.empty) : cell(v));
            const ptrs = front === rear ? { [front]: 'front=rear' } : { [front]: 'front', [rear]: 'rear' };
            steps.push(mkArrayStep(cells, ptrs, description, codeLine, `出队序列: [${seqOut.join(', ')}]`));
        };
        snap(`循环队列（容量 ${k}，牺牲一个单元法最多存 ${k - 1} 个）。队空：front == rear；队满：(rear+1) % ${k} == front`, 1);

        // 入队 k 次触发队满，腾出一格后再次入队使 rear 回绕；最后多出队一次判空。
        const input = Array.from({ length: k }, (_, i) => 11 * (i + 1));
        for (const value of [...input, null, 11 * k, ...Array(k).fill(null)]) {
            if (value !== null) {
                if ((rear + 1) % k === front) {
                    snap(`入队 ${value}：(rear+1) % ${k} = ${front} == front → 队满，入队失败（牺牲一格用于区分队空/队满）`, 4);
                    continue;
                }
                const at = rear;
                que[rear] = value;
                rear = (rear + 1) % k;
                snap(`入队 ${value}：存入下标 ${at}，rear 后移 rear = (rear+1) % ${k} = ${rear}${rear === 0 ? '（回绕到开头！）' : ''}`, 6);
            } else if (front === rear) {
                snap('出队：front == rear → 队空，出队失败', 11);
            } else {
                const at = front, x = que[front];
                que[front] = null;
                front = (front + 1) % k;
                seqOut.push(x);
                snap(`出队：取走下标 ${at} 的 ${x}，front 后移 front = (front+1) % ${k} = ${front}${front === 0 ? '（回绕到开头！）' : ''}`, 13);
            }
        }
        snap(`演示结束。观察 front/rear 如何在数组上循环回绕：指针始终 = (旧值+1) % ${k}`, 16);
        return steps;
    }
    /* ══════════════════════ 中缀 → 后缀（栈） ══════════════════════ */

    const OP_PRIORITY = { '+': 1, '-': 1, '*': 2, '/': 2 };

    function infixToPostfix(expr) {
        const tokens = String(expr).replace(/\s+/g, '').split('');
        const steps = [];
        const stack = [];
        const output = [];
        let i = 0;
        const snap = (description, codeLine) => steps.push({
            type_list: 'expr', description, codeLine,
            tokens: tokens.map((ch, idx) => ({ ch, state: idx < i ? 'done' : idx === i ? 'cur' : 'wait' })),
            stack: stack.slice(), output: output.slice()
        });
        snap('中缀 → 后缀：操作数直接输出；运算符按优先级入栈/弹栈；括号用于改变优先级。', 1);

        for (; i < tokens.length; i++) {
            const ch = tokens[i];
            if (/[a-zA-Z0-9]/.test(ch)) {
                output.push(ch);
                snap(`操作数 '${ch}' 直接进入输出区`, 4);
            } else if (ch === '(') {
                stack.push(ch);
                snap(`'(' 入栈（遇到配对的右括号才弹出）`, 6);
            } else if (ch === ')') {
                while (stack.length && stack[stack.length - 1] !== '(') {
                    const p = stack.pop();
                    output.push(p);
                    snap(`')' 触发连续弹栈：'${p}' 进入输出区`, 8);
                }
                if (!stack.length) {
                    snap('✗ 括号不匹配：多余右括号', 9);
                    return steps;
                }
                stack.pop();
                snap(`弹出 '(' 丢弃（括号配对完成，括号本身不进入输出）`, 9);
            } else if (OP_PRIORITY[ch]) {
                while (OP_PRIORITY[stack[stack.length - 1]] >= OP_PRIORITY[ch]) {
                    const p = stack.pop();
                    output.push(p);
                    snap(`栈顶 '${p}' 优先级 ≥ '${ch}'，弹出进入输出区（同级从左到右计算）`, 12);
                }
                stack.push(ch);
                snap(`'${ch}' 入栈`, 13);
            } else {
                snap('✗ 存在无法识别的字符：' + ch, 14);
                return steps;
            }
        }
        while (stack.length) {
            if (stack[stack.length - 1] === '(') {
                snap('✗ 括号不匹配：多余左括号', 17);
                return steps;
            }
            const p = stack.pop();
            output.push(p);
            snap(`输入结束，弹出栈中剩余运算符：'${p}' 进入输出区`, 18);
        }
        snap(`转换完成！后缀表达式：${output.join(' ')}（求值时从左到右扫描，遇二元运算符弹两个操作数）`, 20);
        return steps;
    }
    /* ══════════════════════ 汉诺塔 ══════════════════════ */

    function hanoi(n) {
        n = Math.max(3, Math.min(6, n | 0 || 4));
        const pegs = [[], [], []];
        for (let d = n; d >= 1; d--) pegs[0].push(d);
        const names = ['A', 'B', 'C'];
        const steps = [];
        let moveNo = 0;

        const snap = (moved, description, codeLine) => steps.push({
            type_list: 'hanoi',
            pegs: clone(pegs),
            moved, n, codeLine, description
        });

        snap(null, `汉诺塔：把 ${n} 个盘子从 A 柱移到 C 柱。递归思路：先把上面 n-1 个移到 B（借助 C），再把最大盘移到 C，最后把 n-1 个从 B 移到 C（借助 A）。共需 2^n - 1 = ${Math.pow(2, n) - 1} 次移动`, 1);

        function solve(k, from, to, via, depth) {
            if (k === 0) return;
            solve(k - 1, from, via, to, depth + 1);
            const disk = pegs[from].pop();
            pegs[to].push(disk);
            moveNo++;
            snap(disk,
                `第 ${moveNo} 步：盘 ${disk} 从 ${names[from]} 移到 ${names[to]}（递归深度 ${depth}，本次调用移动 ${k} 个盘，盘 ${disk} 最大）`, 4);
            solve(k - 1, via, to, from, depth + 1);
        }
        solve(n, 0, 2, 1, 0);
        return steps;
    }
    /* ══════════════════════ 二叉树遍历（非递归栈过程） ══════════════════════ */

    function buildBST(values) {
        let root = null;
        const nodeOf = (v) => ({ id: 'n' + v, label: String(v), key: v, left: null, right: null });
        for (const v of values) {
            const nn = nodeOf(v);
            if (!root) { root = nn; continue; }
            let cur = root;
            while (true) {
                if (v < cur.key) { if (!cur.left) { cur.left = nn; break; } cur = cur.left; }
                else if (v > cur.key) { if (!cur.right) { cur.right = nn; break; } cur = cur.right; }
                else break; // 重复跳过
            }
        }
        return root;
    }
    /**
     * 非递归遍历（与教学演示一致），树快照 + 栈状态写入描述
     * order: 'pre' | 'in' | 'post'
     */
    function treeTraverse(values, order) {
        const root = buildBST(values);
        const steps = [];
        const orderNames = { pre: '前序遍历（根-左-右）', in: '中序遍历（左-根-右）', post: '后序遍历（左-右-根，需借助标记）' };
        const visited = [];
        const colors = {};
        const st = [];
        const stackText = () => st.length
            ? `（栈 底→顶: [${st.map(e => e.node.label + (e.tag ? '*' : '')).join(', ')}]）`
            : '（栈已空）';
        const snap = (description, codeLine, node, color) => steps.push({
            type_list: 'ctree', root, codeLine, description,
            highlights: node ? { ...colors, [node.id]: color } : { ...colors },
            seq: `输出: [${visited.join(', ')}]`
        });
        const visit = (node, description, codeLine) => {
            visited.push(node.label);
            colors[node.id] = C.green;
            snap(description, codeLine, node, C.amber);
        };
        const push = node => st.push({ node, tag: false });
        const pushChildren = node => {
            if (node.right) {
                push(node.right);
                snap(`右孩子 ${node.right.label} 入栈${stackText()}`, order === 'pre' ? 8 : 9, node.right, C.purple);
            }
            if (node.left) {
                push(node.left);
                snap(`左孩子 ${node.left.label} 入栈，先处理左子树${stackText()}`, order === 'pre' ? 10 : 11, node.left, C.purple);
            }
        };

        if (order === 'pre') {
            if (root) push(root);
            snap(`非递归${orderNames.pre}：${root ? '根 ' + root.label + ' 入栈' : '空树'}${stackText()}。弹出即访问，访问后先压右孩子、再压左孩子`, 3);
            while (st.length) {
                const { node } = st.pop();
                visit(node, `弹出栈顶 ${node.label} 并立即访问${stackText()}`, 6);
                pushChildren(node);
            }
        } else if (order === 'in') {
            let cur = root;
            snap(`非递归${orderNames.in}：指针 cur 从根${root ? ' ' + root.label : ''}出发。沿左链入栈，走到底后弹出访问，再转入右子树`, 2);
            while (cur || st.length) {
                while (cur) {
                    push(cur);
                    snap(`${cur.label} 入栈，cur 走向左孩子${cur.left ? ' ' + cur.left.label : '（无左孩子，左路到头）'}${stackText()}`, 5, cur, C.purple);
                    cur = cur.left;
                }
                const { node } = st.pop();
                cur = node.right;
                visit(node, `左路到头，弹出栈顶 ${node.label} 并访问${stackText()}，cur 转向其右子树${cur ? ' ' + cur.label : '（无右孩子）'}`, 9);
            }
        } else {
            if (root) push(root);
            snap(`非递归${orderNames.post}：${root ? '根结点入栈' : '空树'}，初始 tag=false。* 表示已标记，再次到栈顶时弹出访问${stackText()}`, 3);
            while (st.length) {
                const top = st[st.length - 1];
                const node = top.node;
                if (!top.tag) {
                    top.tag = true;
                    snap(`${node.label} 第一次到栈顶：置 tag=true，暂不访问${stackText()}`, 7, node, C.purple);
                    pushChildren(node);
                } else {
                    st.pop();
                    visit(node, `${node.label} 第二次出现在栈顶（tag=true，左右子树已完成），弹出并访问${stackText()}`, 14);
                }
            }
        }
        snap(`${orderNames[order]} 完成！输出: [${visited.join(', ')}]`, order === 'post' ? 17 : 12);
        return steps;
    }
    /* ══════════════════════ 堆：筛选建堆 / 插入上滤 ══════════════════════ */

    // 筛选建堆，同时供上滤演示静默准备初始堆。
    function buildMinHeap(a, snap) {
        let compares = 0, swaps = 0;
        for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) {
            let cur = i;
            snap?.({ [cur]: C.amber }, { [cur]: 'siftDown' },
                `对下标 ${cur}（值 ${a[cur]}）执行 siftDown：与较小孩子比较`, 3);
            while (2 * cur + 1 < a.length) {
                const l = 2 * cur + 1, r = l + 1;
                const small = r < a.length && a[r] < a[l] ? r : l;
                compares++;
                if (a[small] >= a[cur]) {
                    snap?.({ [cur]: C.green }, { [cur]: '已就位' },
                        `父 ${a[cur]} ≤ 较小孩子 ${a[small]}，无需调整，siftDown 结束`, 11, { countCompare: true });
                    break;
                }
                snap?.({ [cur]: C.amber, [small]: C.red }, { [cur]: '父', [small]: '较小孩子' },
                    `孩子 ${a[small]}（下标 ${small}）< 父 ${a[cur]}（下标 ${cur}），需要下沉（第 ${compares} 次父子比较）`, 9, { countCompare: true });
                [a[cur], a[small]] = [a[small], a[cur]];
                swaps++;
                cur = small;
                snap?.({ [cur]: C.amber }, { [cur]: '下沉' },
                    `交换后，${a[cur]} 下沉到下标 ${cur}，继续向下筛查`, 10, { countSwap: true });
            }
        }
        return { compares, swaps };
    }

    function heapBuild(arr) {
        const a = arr.slice();
        const steps = [];
        const snap = (hl, pointers, desc, line, counts) => steps.push({
            ...mkArrayStep(arrayCells(a, hl), pointers, desc, line), ...counts
        });
        snap({}, {}, a.length < 2 ? '无需筛选，单个元素已构成最小堆' : `筛选法建堆（最小堆）：从最后一个非叶结点 i = ⌊n/2⌋ - 1 = ${Math.floor(a.length / 2) - 1} 开始，依次向前执行 siftDown`, 2);
        const { compares, swaps } = buildMinHeap(a, snap);
        snap({ 0: C.green }, {}, `建堆完成！共 ${compares} 次父子比较、${swaps} 次交换。筛选法建堆总时间 O(n)（逐个插入建堆为 O(n log n)）`, 4);
        return steps;
    }

    function heapInsert(arr) {
        const a = arr.slice(0, -1);
        buildMinHeap(a);
        const val = arr[arr.length - 1];
        let i = a.length;
        a.push(val);
        const steps = [mkArrayStep(arrayCells(a, { [i]: C.amber }), { [i]: '新元素' },
            i === 0 ? `空堆插入 ${val}，放在根位置，无需上滤` : `堆插入（上滤）：前 ${i} 个元素已构成最小堆。新元素 ${val} 放到堆尾下标 ${i}，再与父结点（下标 ⌊(i-1)/2⌋）比较`, 2)];
        while (i > 0) {
            const p = Math.floor((i - 1) / 2);
            if (a[i] >= a[p]) {
                steps.push({ ...mkArrayStep(arrayCells(a, { [i]: C.green }), { [i]: '新位置' },
                    `${a[i]} ≥ 父 ${a[p]}，不再上浮，上滤结束`, 9), countCompare: true });
                break;
            }
            [a[i], a[p]] = [a[p], a[i]];
            steps.push({ ...mkArrayStep(arrayCells(a, { [i]: C.green, [p]: C.red }), { [i]: '↓', [p]: '↑' },
                `${val} < 父 ${a[i]}，交换上浮：${val} 现在位于下标 ${p}`, 7), countCompare: true, countSwap: true });
            i = p;
        }
        steps.push(mkArrayStep(a.map(v => cell(v, C.green)), {},
            '插入完成，最小堆性质保持。上滤最多走 ⌊log₂n⌋ 步，时间 O(log n)', 11));
        return steps;
    }
    /* ══════════════════════ 哈夫曼树 ══════════════════════ */
    function huffman(weights) {
        const ws = weights.slice(0, 12);
        if (ws.length < 2) {
            return [mkArrayStep(arrayCells(ws), {}, '至少需要 2 个权值才能构造哈夫曼树', 1)];
        }
        let uid = 0, wpl = 0;
        const newNode = (w, left = null, right = null) => ({ id: 'h' + uid++, label: String(w), w, left, right });
        const forest = ws.map(w => newNode(w));
        const forestCells = (select = false) => forest.map((t, i) => cell(t.w, select && i < 2 ? C.red : C.blue, '权'));
        const steps = [mkArrayStep(forestCells(), {},
            `哈夫曼树构造：${ws.length} 个权值各自成单结点树。每次合并权值最小的两棵树，直到只剩一棵`, 2)];
        const treeSnap = (root, description, codeLine, color) => steps.push({
            type_list: 'ctree', root, highlights: { [root.id]: color }, description, codeLine
        });
        while (forest.length > 1) {
            forest.sort((a, b) => a.w - b.w);
            const [a, b] = forest;
            steps.push(mkArrayStep(forestCells(true), {},
                `当前最小两棵树的权值为 ${a.w} 与 ${b.w}（红色），选出它们进行合并`, 4));
            const merged = newNode(a.w + b.w, a, b);
            forest.splice(0, 2);
            forest.push(merged);
            wpl += merged.w;
            treeSnap(merged, `合并 ${a.w} + ${b.w} = ${merged.w}，新树放回森林。剩余 ${forest.length} 棵树，WPL 累计为 ${wpl}`, 6, C.amber);
        }
        treeSnap(forest[0], `构造完成！WPL = Σ(叶子权值×深度) = 所有非叶结点权值之和 = ${wpl}`, 8, C.green);
        return steps;
    }

    /* ══════════════════════ AVL 插入与旋转 ══════════════════════ */

    function avlInsert(values) {
        const steps = [];
        let root = null, size = 0;
        // 计算高度时同步更新结点标注，旋转判断与画布共用同一份平衡因子。
        function refresh(node) {
            if (!node) return 0;
            const l = refresh(node.left), r = refresh(node.right);
            node.bf = r - l;
            node.sub = 'bf:' + node.bf;
            return 1 + Math.max(l, r);
        }
        function rotR(y) { const x = y.left; y.left = x.right; x.right = y; return x; }
        function rotL(x) { const y = x.right; x.right = y.left; y.left = x; return y; }
        const snap = (description, codeLine, highlights = {}) => steps.push({
            type_list: 'ctree', root: clone(root), highlights, description, codeLine
        });
        snap('AVL 树：平衡因子 bf = 右子树高 − 左子树高。每次插入后若失衡，根据 LL、RR、LR 或 RL 类型旋转', 1);
        for (const key of values.slice(0, 15)) {
            const path = [], hl = {};
            let cur = root;
            while (cur) {
                path.push(cur);
                hl[cur.id] = C.purple;
                if (key === cur.key) break;
                cur = key < cur.key ? cur.left : cur.right;
            }
            if (cur) {
                snap(`插入 ${key}：已存在，跳过重复值`, 4, { [cur.id]: C.amber });
                continue;
            }
            const parent = path[path.length - 1];
            snap(`插入 ${key}：` + (parent ? `沿搜索路径 [${path.map(n => n.key).join(' → ')}]（紫色）找到插入位置` : '树为空，插入位置为根'), 3, hl);
            const leaf = { id: 'a' + size++, key, label: String(key), left: null, right: null };
            if (parent) parent[key < parent.key ? 'left' : 'right'] = leaf;
            else root = leaf;
            refresh(root);

            // 从叶子向上回溯，AVL 插入只需修复最近的一个失衡结点。
            while (path.length && Math.abs(path[path.length - 1].bf) <= 1) path.pop();
            const p = path.pop();
            if (!p) {
                snap(`插入 ${key} 完成，沿途各结点 bf 仍 ∈ {-1,0,1}，无需旋转`, 6, { [leaf.id]: C.green });
                continue;
            }
            snap(`插入 ${key} 后，回溯发现结点 ${p.key} 失衡（bf = ${p.bf}）`, 5, { [p.id]: C.red, [leaf.id]: C.amber });
            const left = p.bf < -1;
            const type = left ? (p.left.bf < 0 ? 'LL' : 'LR') : (p.right.bf > 0 ? 'RR' : 'RL');
            if (type === 'LR') p.left = rotL(p.left);
            if (type === 'RL') p.right = rotR(p.right);
            const replacement = left ? rotR(p) : rotL(p);
            const above = path.pop();
            if (above) above[above.left === p ? 'left' : 'right'] = replacement;
            else root = replacement;
            refresh(root);
            const line = { LL: 7, RR: 8, LR: 9, RL: 10 };
            snap(`${type} 型旋转后子树根为 ${replacement.key}（绿色），子树高度恢复到插入前的水平`, line[type], { [replacement.id]: C.green });
        }
        snap(`全部插入完成，共 ${size} 个关键字，AVL 树高度为 ${refresh(root)}，搜索时间 O(log n)`, 12);
        return steps;
    }
    /* ══════════════════════ 散列线性探测 ══════════════════════ */

    function hashProbe(keys, m) {
        m = Math.max(7, Math.min(17, m | 0 || 11));
        const table = new Array(m).fill(null);
        const steps = [];
        const view = (pos, color) => table.map((v, i) => cell(v ?? '', i === pos ? color : v === null ? C.empty : C.blue));
        steps.push(mkArrayStep(view(), {},
            `散列表（表长 m=${m}）。冲突时按 Hi = (H(key) + i) % m，i = 0,1,2,… 线性探测`, 1));

        let size = 0;
        for (const key of keys.slice(0, 9)) {
            const h = ((key % m) + m) % m;
            let probes = 0, pos = h;
            steps.push(mkArrayStep(view(), { [h]: 'H(key)' },
                `插入 ${key}：H(${key}) = (${key} % ${m} + ${m}) % ${m} = ${h}，先试探下标 ${h}`, 3));
            while (probes < m && table[pos] !== null) {
                const prev = pos;
                pos = (h + ++probes) % m;
                steps.push(mkArrayStep(view(pos, C.amber), { [pos]: '探测' + probes },
                    `下标 ${prev} 已被 ${table[prev]} 占用 → 线性探测第 ${probes} 次：(${h} + ${probes}) % ${m} = ${pos}`, 5));
            }
            if (probes === m) {
                steps.push(mkArrayStep(view(), {}, `已探测所有 ${m} 个位置，表满，无法插入 ${key}，停止插入`, 6));
                break;
            }
            table[pos] = key;
            size++;
            steps.push(mkArrayStep(view(pos, C.green), { [pos]: '落位' },
                `${key} 存入下标 ${pos}${probes ? `（共探测 ${probes + 1} 次）` : '（一步到位）'}`, 7));
        }
        steps.push(mkArrayStep(view(), {},
            `已存入 ${size} 个关键字，装填因子 α = ${size}/${m} = ${(size / m).toFixed(2)}。α 越大，冲突越频繁`, 9));
        return steps;
    }

    /* ══════════════════════ 拓扑排序 ══════════════════════ */

    function topoSort({ n, edges }) {
        const indeg = new Array(n + 1).fill(0);
        const adj = Array.from({ length: n + 1 }, () => []);
        for (const e of edges) { adj[e.u].push(e.v); indeg[e.v]++; }
        const steps = [], order = [];
        const snap = (description, line, vertex, label) => {
            const cells = indeg.slice(1).map((degree, i) => {
                const current = i + 1 === vertex;
                return degree < 0 ? cell('✓', current ? C.green : C.gray, '已输出')
                    : cell(degree, current ? C.amber : C.blue, '点' + (i + 1));
            });
            steps.push(mkArrayStep(cells, vertex ? { [vertex - 1]: label } : {}, description, line,
                `拓扑序列: [${order.join(', ')}]`));
        };

        snap(`拓扑排序（AOV 网，${n} 个顶点 / ${edges.length} 条边）：格子为各顶点入度。每轮取入度为 0 的顶点输出，并删除它的所有出边`, 2);
        while (order.length < n) {
            const v = indeg.indexOf(0, 1);
            if (v === -1) {
                snap('✗ 没有未输出且入度为 0 的顶点，图中存在回路，拓扑排序失败（返回 -1）', 5);
                return steps;
            }
            order.push(v);
            indeg[v] = -1; // 标记已输出
            snap(`顶点 ${v} 入度为 0，输出（当前序列: ${order.join(' → ')}），接下来删除它的所有出边`, 6, v, '入度0→输出');
            for (const w of adj[v]) {
                indeg[w]--;
                snap(`删除边 ${v}→${w}：${w} 的入度变为 ${indeg[w]}${indeg[w] === 0 ? '（变为 0，可输出）' : ''}`, 8, w, '入度-1');
            }
        }
        snap(`拓扑排序完成：${order.join(' → ')}。每轮扫描入度表，时间 O(n² + e)；改用队列维护零入度顶点可达 O(n + e)`, 10);
        return steps;
    }

    /* ══════════════════════ DP 填表（LCS / 0-1 背包） ══════════════════════ */

    function dpTable(rowHeaders, colHeaders, title) {
        const dp = rowHeaders.map((_, i) => colHeaders.map((_, j) => i && j ? null : 0));
        const steps = [];
        const snap = (cur, description, kind, codeLine) => steps.push({
            type_list: 'dp', rowHeaders, colHeaders, title, grid: dp.map(row => row.slice()),
            cur, description, kind, codeLine
        });
        return { dp, steps, snap };
    }

    function dpLCS(X, Y) {
        X = String(X).slice(0, 9); Y = String(Y).slice(0, 9);
        const m = X.length, n = Y.length;
        const { dp, steps, snap } = dpTable(['', ...X.split('')], ['', ...Y.split('')], `LCS("${X}", "${Y}")`);
        snap([0, 0], '边界：dp[0][j] = dp[i][0] = 0（空串与任何串的 LCS 为 0），其余格子待逐个递推', 'border', 2);
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                if (X[i - 1] === Y[j - 1]) {
                    dp[i][j] = dp[i - 1][j - 1] + 1;
                    snap([i, j], `X[${i - 1}]='${X[i - 1]}' = Y[${j - 1}]='${Y[j - 1]}' ✓ 相等 → dp[${i}][${j}] = 左上 dp[${i - 1}][${j - 1}] + 1 = ${dp[i][j]}（↖）`, 'match', 7);
                } else {
                    dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
                    snap([i, j], `'${X[i - 1]}' ≠ '${Y[j - 1]}' → dp[${i}][${j}] = max(上方 ${dp[i - 1][j]}, 左方 ${dp[i][j - 1]}) = ${dp[i][j]}（${dp[i - 1][j] >= dp[i][j - 1] ? '↑' : '←'}）`, 'mismatch', 9);
                }
            }
        }
        snap([m, n], `填表完成！LCS 长度 = dp[${m}][${n}] = ${dp[m][n]}。时间和空间复杂度均为 O(mn)`, 'done', 12);
        return steps;
    }

    function dpKnapsack(cfg) {
        const items = cfg.items.slice(0, 5);
        const W = Math.max(1, Math.min(9, cfg.W | 0));
        const n = items.length;
        const { dp, steps, snap } = dpTable(['前0件', ...items.map((it, i) => `前${i + 1}件(${it.w},${it.v})`)],
            Array.from({ length: W + 1 }, (_, j) => String(j)), `0-1 背包：容量 ${W}，行标括号内为（重量，价值）`);
        snap([0, 0], '边界：dp[0][j] = dp[i][0] = 0。每个格子记录前 i 件物品在容量 j 下的最大价值', 'border', 2);
        for (let i = 1; i <= n; i++) {
            const { w, v } = items[i - 1];
            for (let j = 1; j <= W; j++) {
                const skip = dp[i - 1][j];
                dp[i][j] = skip;
                if (j < w) {
                    snap([i, j], `容量 ${j} < 重量 ${w}，装不下第 ${i} 件 → dp[${i}][${j}] = dp[${i - 1}][${j}] = ${skip}`, 'skip', 5);
                    continue;
                }
                const take = dp[i - 1][j - w] + v;
                const better = take > skip;
                if (better) dp[i][j] = take;
                snap([i, j], `dp[${i}][${j}] = max(不选: ${skip}, 选: dp[${i - 1}][${j - w}]+${v}=${take}) = ${dp[i][j]}，${better ? '选' : '不选'}第 ${i} 件`,
                    better ? 'take' : 'skip', better ? 9 : 8);
            }
        }
        snap([n, W], `填表完成！最大价值 = dp[${n}][${W}] = ${dp[n][W]}。一维滚动数组优化时容量必须倒序枚举（防止同一物品被选多次）`, 'done', 12);
        return steps;
    }
    /* ══════════════════════ B 树插入（3 阶） ══════════════════════ */

    function btreeInsert(keys) {
        const MAXK = 2;
        const steps = [];
        let uid = 0, splitCount = 0, root = null;
        const mkNode = (key, children = []) => ({ id: 'b' + uid++, keys: [key], children });
        const snap = (description, codeLine, highlights = {}) => steps.push({
            type_list: 'btree', root: clone(root), highlights, maxKeys: MAXK, description, codeLine
        });
        snap('B 树（3 阶）：每个结点最多 2 个关键字、3 棵子树。插入时若结点溢出，就分裂并将中间键上移', 1);
        for (const k of keys.slice(0, 10)) {
            if (!Number.isFinite(k)) continue;
            if (!root) {
                root = mkNode(k);
                snap(`插入 ${k}：空树，直接作为根结点`, 3, { [root.id]: C.green });
                continue;
            }

            // 搜索一次，保存路径以便溢出时向父结点传播分裂。
            const path = [];
            let p = root, i;
            while (p) {
                i = 0;
                while (i < p.keys.length && k > p.keys[i]) i++;
                if (p.keys[i] === k || !p.children.length) break;
                path.push(p);
                p = p.children[i];
            }
            if (p.keys[i] === k) {
                snap(`插入 ${k}：已存在，B 树不允许重复关键字，跳过`, 5, { [p.id]: C.amber });
                continue;
            }
            const route = [...path, p].map(n => '[' + n.keys.join(',') + ']').join(' → ');
            p.keys.splice(i, 0, k);
            const overflow = p.keys.length > MAXK;
            snap(`插入 ${k}：沿路径 ${route} 插入叶结点，${overflow ? '有 3 个关键字，需要分裂' : '未超上限'}`, 6,
                { [p.id]: overflow ? C.red : C.green });

            while (p.keys.length > MAXK) {
                const [mid, last] = p.keys.splice(1);
                const right = mkNode(last, p.children.splice(2));
                splitCount++;
                const parent = path.pop();
                if (!parent) {
                    root = mkNode(mid, [p, right]);
                    snap(`根分裂：中间关键字 ${mid} 上浮成为新根，左右各留 1 个，树高 +1`, 10, { [root.id]: C.green });
                    break;
                }
                const slot = parent.children.indexOf(p);
                parent.keys.splice(slot, 0, mid);
                parent.children.splice(slot + 1, 0, right);
                p = parent;
                const full = p.keys.length > MAXK;
                snap(`结点分裂，中间关键字 ${mid} 上浮到父结点，${full ? '父结点也溢出，继续分裂' : '被父结点吸收，树高不变'}`, 12,
                    { [p.id]: full ? C.red : C.green });
            }
        }
        snap(`全部插入完成（共 ${splitCount} 次分裂）。只有根分裂才会使 B 树增高，所有叶子始终位于同一层`, 15);
        return steps;
    }

    /* ══════════════════════ 正交链表（十字链表） ══════════════════════ */

    function orthoList(triples, rows, cols) {
        const list = triples.slice(0, 16).sort((a, b) => a.r - b.r || a.c - b.c);
        const steps = [], rowLast = [], colLast = [];
        // 使用完整输入确定坐标，逐步插入时不会移动已绘制的行列。
        const rowIds = [...new Set(list.map(n => n.r))];
        const colIds = [...new Set(list.map(n => n.c))].sort((a, b) => a - b);
        const snap = (count, description, codeLine) => steps.push({
            type_list: 'ortho', rows, cols, rowIds, colIds, nodes: list.slice(0, count), description, codeLine
        });
        snap(0, '正交链表（十字链表）：每个非零元对应一个结点，依次接入所在行、列的链表。行指针为 right，列指针为 down', 1);
        for (const [idx, it] of list.entries()) {
            const { r, c, v } = it;
            const prevC = rowLast[r], prevR = colLast[c];
            rowLast[r] = c;
            colLast[c] = r;
            snap(idx + 1, `链入结点 (${r},${c},${v})：在行 ${r} 中${prevC == null ? '作为首结点' : `接在 (${r},${prevC}) 之后`}，在列 ${c} 中${prevR == null ? '作为首结点' : `接在 (${prevR},${c}) 之下`}`, 4);
        }
        snap(list.length, `构建完成：共 ${list.length} 个结点。左侧是各行头指针 rhead[i]，顶部是各列头指针 chead[j]。按行沿 right 走，按列沿 down 走`, 6);
        return steps;
    }
    /* ══════════════════════ 广义表（4.7，utype 三类结点存储） ══════════════════════
     * 与课件 / 知识库 4.7 节一致的存储表示：
     *   表头结点 utype=0（info 存引用计数 ref）   原子结点 utype=1（info 存值）
     *   子表结点 utype=2（info.hlink 指向子表表头）
     *   tlink：表头指向第一个元素结点；其余指向同层下一结点
     * 步骤 type_list = 'glist'，root 为整棵结构的快照（表头结点） */

    let glUid = 0;
    const glNewHeader = () => ({ id: 'gh' + (glUid++), utype: 0, tlink: null });
    const glNewAtom = (v) => ({ id: 'ga' + (glUid++), utype: 1, value: v, tlink: null });
    const glNewSub = (h) => ({ id: 'gs' + (glUid++), utype: 2, hlink: h, tlink: null });

    /** 解析书写串 "(a,(b,c))" → 嵌套数组 ['a',['b','c'],'d']；非法输入抛错（原子限单字符） */
    function glParseSpec(str) {
        const s = String(str || '').replace(/\s+/g, '');
        if (!s) throw new Error('广义表不能为空');
        let i = 0, atoms = 0, nest = 0;
        function list() {
            if (s[i] !== '(') throw new Error('应以 "(" 开始');
            i++;
            nest++;
            if (nest > 4) throw new Error('嵌套过深（最多 4 层括号）');
            const out = [];
            if (s[i] === ')') { i++; nest--; return out; }
            for (; ;) {
                let el;
                if (s[i] === '(') {
                    el = list();
                } else {
                    const ch = s[i];
                    if (!/[A-Za-z0-9]/.test(ch || '')) {
                        throw new Error(`位置 ${i + 1} 附近有无法识别的字符 "${ch || ''}"（原子请用单个字母或数字）`);
                    }
                    i++; atoms++; el = ch;
                }
                out.push(el);
                if (atoms > 12) throw new Error('原子过多（最多 12 个，便于展示）');
                if (s[i] === ',') { i++; continue; }
                if (s[i] === ')') { i++; nest--; break; }
                throw new Error(`位置 ${i + 1} 附近格式有误（元素之间需用逗号分隔）`);
            }
            return out;
        }
        const spec = list();
        if (i !== s.length) throw new Error('末尾有多余字符：' + s.slice(i));
        return spec;
    }

    const glSpecToStr = (spec) => '(' + spec.map(e => Array.isArray(e) ? glSpecToStr(e) : e).join(',') + ')';
    function glHeaderToStr(header) {
        const parts = [];
        for (let p = header.tlink; p; p = p.tlink) parts.push(glNodeToStr(p));
        return '(' + parts.join(',') + ')';
    }
    const glNodeToStr = (node) => node.utype === 2 ? glHeaderToStr(node.hlink) : String(node.value);

    /** 由嵌套数组静默建结构（不产生步骤，供 head/tail、深度、打印使用） */
    function glBuildQuiet(spec) {
        const header = glNewHeader();
        let tail = header;
        for (const el of spec) {
            const nd = Array.isArray(el) ? glNewSub(glBuildQuiet(el)) : glNewAtom(el);
            tail.tlink = nd; tail = nd;
        }
        return header;
    }

    function glDepthOf(header) {
        let m = 0;
        for (let p = header.tlink; p; p = p.tlink)
            if (p.utype === 2) { const d = glDepthOf(p.hlink); if (d > m) m = d; }
        return m + 1;
    }

    function glSnapshots(steps, root, building = false) {
        // 仅建表时结构会继续改变，其余演示共享只读表。
        return (description, highlights, codeLine, seq = null) => steps.push({
            type_list: 'glist', root: building ? clone(root) : root,
            highlights: highlights || {}, description, codeLine, seq
        });
    }
    /** 广义表步骤生成器的统一入口：解析失败时返回单条错误步骤 */
    function glTryParse(str, steps) {
        glUid = 0; // 编号只在本次演示内使用，重放同一输入时保持一致。
        try {
            return { spec: glParseSpec(str) };
        } catch (e) {
            steps.push({ type_list: 'glist', root: null, codeLine: 0, description: '✗ 输入不是合法广义表：' + e.message });
            return null;
        }
    }

    /** ① 建立：从书写串逐结点构建 utype 存储结构 */
    function glistBuild(str) {
        const steps = [];
        const parsed = glTryParse(str, steps);
        if (!parsed) return steps;
        const root = glNewHeader();
        const snap = glSnapshots(steps, root, true);

        snap(`广义表 ${glSpecToStr(parsed.spec)}：先建表头结点（utype=0，info 存引用计数 ref），元素结点用 tlink 连成同层链`, null, 3);
        (function fill(header, arr) {
            let tail = header;
            arr.forEach((el, idx) => {
                const first = idx === 0;
                if (Array.isArray(el)) {
                    const h2 = glNewHeader();
                    const nd = glNewSub(h2);
                    tail.tlink = nd; tail = nd;
                    snap(`读入第 ${idx + 1} 个元素——子表 ${glSpecToStr(el)}：先建子表结点（utype=2，琥珀色），hlink 指向新表头，tlink 挂入本层链${first ? '（表头的 tlink 指向它）' : ''}`,
                        { [nd.id]: C.amber, [h2.id]: C.purple }, 11);
                    fill(h2, el);
                    snap(`子表 ${glSpecToStr(el)} 建立完毕，返回外层继续读入`, { [nd.id]: C.green }, 12);
                } else {
                    const nd = glNewAtom(el);
                    tail.tlink = nd; tail = nd;
                    snap(`读入第 ${idx + 1} 个元素——原子 ${el}：原子结点（utype=1，info 存值），接到同层链尾${first ? '（表头的 tlink 指向它）' : '（前一结点的 tlink 指向它）'}`,
                        { [nd.id]: C.amber }, 8);
                }
            });
        })(root, parsed.spec);
        snap(`建立完成！长度 = ${parsed.spec.length}（最外层元素个数），深度 = ${glDepthOf(root)}（括号最大重数）。表头 utype=0 / 原子 utype=1 / 子表 utype=2；tlink 连同层后继，hlink 进子表`, null, 15);
        return steps;
    }

    /** ② 求表头 / 表尾：head 取第一个元素，tail 是其余元素组成的表（必为表） */
    function glistHeadTail(str) {
        const steps = [];
        const parsed = glTryParse(str, steps);
        if (!parsed) return steps;
        const root = glBuildQuiet(parsed.spec);
        const snap = glSnapshots(steps, root);
        const first = root.tlink;
        if (!first) {
            snap('广义表 () 是空表：不能取 head / tail', null, 1);
            return steps;
        }
        const head = (expr, node, line, note) => {
            const seq = `${expr} = ${glNodeToStr(node)}`;
            snap(`${seq}：${note}`, { [node.id]: C.amber }, line, seq);
        };
        const tail = (expr, start, line) => {
            const ids = {};
            for (let p = start; p; p = p.tlink) ids[p.id] = C.green;
            const seq = `${expr} = ${glHeaderToStr({ tlink: start })}`;
            snap(`${seq}：${start ? '其余元素组成的表，结果一定带括号' : '其余元素为空，表尾是空表，不能再取 head / tail'}`, ids, line, seq);
        };

        snap(`L = ${glHeaderToStr(root)}，沿表头结点的 tlink 找到第一个元素（琥珀色）`, { [first.id]: C.amber }, 2);
        head('head(L)', first, 3, first.utype === 2 ? '第一个元素是子表，表头就是该子表本身' : '第一个元素是原子');
        const second = first.tlink;
        tail('tail(L)', second, 4);
        if (second) {
            head('head(tail(L))', second, 6, '对表尾再取表头，得到 L 的第二个元素');
            if (second.utype === 2 && second.hlink.tlink) {
                head('head(head(tail(L)))', second.hlink.tlink, 7, '第二个元素是非空子表，继续取它的表头');
            }
            tail('tail(tail(L))', second.tlink, 8);
        }
        snap('小结：head 取第一个元素，可能是原子或子表。tail 一定是表。复合运算从里到外逐步求值', null, 10);
        return steps;
    }
    /** ③ 递归求深度：Depth(原子)=0，Depth(())=1，Depth(表)=1+max{子表深度} */
    function glistDepth(str) {
        const steps = [];
        const parsed = glTryParse(str, steps);
        if (!parsed) return steps;
        const root = glBuildQuiet(parsed.spec);
        const snap = glSnapshots(steps, root);

        snap(`递归求深度。定义：Depth(原子) = 0；Depth(空表 ()) = 1；Depth(表) = 1 + max{各子表深度}（即括号的最大重数）。现在求 L = ${glHeaderToStr(root)} 的深度`, null, 1);
        function walk(header, name) {
            if (!header.tlink) {
                snap(`表 ${name} 是空表：直接返回深度 1（递归出口）`, { [header.id]: C.green }, 2);
                return 1;
            }
            snap(`进入表 ${name}：沿 tlink 扫描顶层元素，m 记录子表最大深度（初值 0）`, { [header.id]: C.purple }, 4);
            let m = 0, k = 0;
            for (let p = header.tlink; p; p = p.tlink) {
                k++;
                if (p.utype === 1) {
                    snap(`第 ${k} 个元素是原子 ${p.value}：深度 0，m 保持 ${m}`, { [p.id]: C.amber }, 6);
                } else {
                    const sub = glHeaderToStr(p.hlink);
                    snap(`第 ${k} 个元素是子表 ${sub}：沿 hlink 递归求其深度`, { [p.id]: C.purple, [p.hlink.id]: C.purple }, 7);
                    const d = walk(p.hlink, sub);
                    if (d > m) {
                        m = d;
                        snap(`子表 ${sub} 深度 = ${d} > 当前 m，更新 m = ${m}`, { [p.id]: C.green }, 8);
                    } else {
                        snap(`子表 ${sub} 深度 = ${d} ≤ 当前 m = ${m}，不更新`, { [p.id]: C.blue }, 8);
                    }
                }
            }
            snap(`表 ${name} 扫描完毕：深度 = m + 1 = ${m + 1}（本层括号 + 最深子表）`, { [header.id]: C.green }, 10);
            return m + 1;
        }
        const d = walk(root, glHeaderToStr(root));
        snap(`计算完成：Depth(L) = ${d}。整棵结构每个结点只访问一次，时间 O(结点数)，递归栈深 O(表的深度)`, null, 12);
        return steps;
    }

    /** ④ 递归遍历打印：进入子表输出 '('，原子输出值，离开输出 ')' */
    function glistPrint(str) {
        const steps = [];
        const parsed = glTryParse(str, steps);
        if (!parsed) return steps;
        const root = glBuildQuiet(parsed.spec);
        let out = '';
        const record = glSnapshots(steps, root);
        const snap = (desc, hl, line) => record(desc, hl, line, '输出: ' + out);

        snap(`递归打印 L = ${glHeaderToStr(root)}：进入子表输出 '('；遇原子输出其值；遇子表结点递归进入；离开子表输出 ')'；元素间补 ','`, null, 1);
        (function pH(header) {
            const empty = !header.tlink;
            out += '(';
            snap(empty ? `进入${header === root ? '' : '子'}表：输出 '('（本层没有任何元素——空表）` : `进入${header === root ? '' : '子'}表：输出 '('`, { [header.id]: C.purple }, 2);
            for (let p = header.tlink; p; p = p.tlink) {
                if (p !== header.tlink) {
                    out += ',';
                    snap(`已有同层元素，先输出 ','`, { [p.id]: C.amber }, 4);
                }
                if (p.utype === 1) {
                    out += String(p.value);
                    snap(`原子 ${p.value}：输出 '${p.value}'`, { [p.id]: C.amber }, 6);
                } else {
                    snap('子表结点：沿 hlink 递归进入', { [p.id]: C.purple, [p.hlink.id]: C.purple }, 8);
                    pH(p.hlink);
                }
            }
            out += ')';
            snap(`本层扫描结束：输出 ')'`, { [header.id]: C.green }, 10);
        })(root);
        snap(`打印完成：${out} —— 与书写形式完全一致（打印是"建立"的逆过程）。时间 O(结点数)`, null, 12);
        return steps;
    }

    /** 校验自定义广义表输入（vizView 调用） */
    function glistValidate(str) {
        try { glParseSpec(str); return { ok: true }; }
        catch (e) { return { ok: false, msg: e.message }; }
    }

    /* ══════════════════════ 渲染器 ══════════════════════ */

    function drawSeq(renderer, seq) {
        if (!seq) return;
        const size = Math.min(20, (renderer.width - 24) / (seq.length * 0.6 + 3));
        renderer.drawText(seq, renderer.width / 2, renderer.height - 22, '#555555', size);
    }

    function renderArray(renderer, step) {
        const cells = step.cells || [];
        if (cells.length === 0) return;
        const w = renderer.width, h = renderer.height;
        const pad = 30;
        const cellW = Math.min(64, Math.max(30, (w - pad * 2) / cells.length * 0.8));
        const cellH = 36;
        const perRow = Math.max(1, Math.floor((w - pad * 2) / (cellW + 10)));
        const stride = Math.min(cellH + 46, (h - 46) / Math.ceil(cells.length / perRow));

        // 指针标记（画在格子上方）
        const pointers = step.pointers || {};
        for (let i = 0; i < cells.length; i++) {
            const row = Math.floor(i / perRow), colIdx = i % perRow;
            const x = pad + colIdx * (cellW + 10) + (w - pad * 2 - Math.min(perRow, cells.length - row * perRow) * (cellW + 10)) / 2;
            const y = 40 + row * stride;
            const c = cells[i];
            renderer.drawRoundedRect(x, y, cellW, cellH, 5, c.color || C.blue, c.text);
            if (c.sub) renderer.drawText(c.sub, x + cellW / 2, y + cellH + 10, C.sub, 9);
            const label = pointers[i];
            renderer.drawText(i, x + cellW / 2 + (label ? 10 : 0), y - 8, C.sub, 9);
            if (label) {
                renderer.drawText(label, x + cellW / 2, y - 24, C.red, 11);
                renderer.drawArrow(x + cellW / 2 - 3, y - 18, x + cellW / 2 - 3, y - 3, C.red);
            }
        }
        drawSeq(renderer, step.seq);
    }

    function renderExpr(renderer, step) {
        const w = renderer.width;
        const cw = Math.min(38, (w - 60) / Math.max(step.tokens.length, 1));
        // 三行内容各自整体居中；行标签画在内容上方并左对齐（drawText 默认居中对齐，
        // 若标签仍以内容起点为中心绘制，宽标签左半会落在画布外被截断）
        // 输入行
        const inX0 = (w - step.tokens.length * cw) / 2;
        renderer.drawText('输入（中缀）', inX0, 56, C.label, 12, 'left');
        step.tokens.forEach((t, i) => {
            const x = inX0 + i * cw;
            const color = t.state === 'cur' ? C.amber : t.state === 'done' ? C.gray : C.empty;
            renderer.drawRect(x, 66, cw - 4, 32, t.state === 'wait' ? '#f5f5f5' : color, t.ch);
            if (t.state === 'cur') renderer.drawText('▲', x + cw / 2 - 2, 106, C.red, 12);
        });
        // 栈行
        const sw = Math.min(40, (w - 40) / Math.max(step.stack.length, 1));
        const stX0 = (w - step.stack.length * sw) / 2;
        renderer.drawText('运算符栈（栈底→栈顶）', stX0, 126, C.label, 12, 'left');
        step.stack.forEach((ch, i) => {
            renderer.drawRoundedRect(stX0 + i * sw, 136, sw - 4, 32, 5, ch === '(' ? C.purple : C.blue, ch);
        });
        if (step.stack.length === 0) renderer.drawText('（空）', stX0 + 4, 152, C.sub, 11, 'left');
        // 输出行
        const outX0 = (w - step.output.length * cw) / 2;
        renderer.drawText('输出（后缀）', outX0, 194, C.label, 12, 'left');
        step.output.forEach((ch, i) => {
            renderer.drawRoundedRect(outX0 + i * cw, 204, cw - 4, 32, 5, C.green, ch);
        });
        if (step.output.length === 0) renderer.drawText('（空）', outX0 + 4, 220, C.sub, 11, 'left');
    }

    function renderHanoi(renderer, step) {
        const w = renderer.width, h = renderer.height;
        const pegY = h - 70;         // 底座 y
        const span = w / 3;
        const names = ['A', 'B', 'C'];
        const maxDisks = step.n || 4;
        const diskW = Math.min(150, span * 0.44);
        const diskH = Math.min(24, (h - 180) / Math.max(maxDisks, 1));
        for (let p = 0; p < 3; p++) {
            const cx = span * p + span / 2;
            renderer.drawLine(cx - diskW, pegY, cx + diskW, pegY, '#888888', 3);
            renderer.drawLine(cx, pegY, cx, pegY - diskH * maxDisks - 12, '#aaaaaa', 4);
            renderer.drawText(names[p] + ' 柱', cx, pegY + 18, C.label, 13);
            const disks = step.pegs[p] || [];
            disks.forEach((d, i) => {
                const y = pegY - (i + 1) * diskH;
                const halfW = diskW * (0.35 + 0.65 * d / maxDisks);
                const color = step.moved === d ? C.amber : (p === 2 ? '#5aa85a' : C.blue);
                renderer.drawRoundedRect(cx - halfW, y + 2, halfW * 2, diskH - 3, 6, color, d);
            });
        }
        renderer.drawText(`目标：全部移到 C 柱（大盘必须始终在小盘下方）`, w / 2, 30, C.label, 13);
    }

    function renderDP(renderer, step) {
        const grid = step.grid;
        if (!grid) return;
        const rows = grid.length, cols = grid[0].length;
        const padL = step.rowHeaders[0] ? 72 : 30, padT = 66;
        const cellW = Math.min(52, (renderer.width - padL - 20) / cols);
        const cellH = Math.min(40, (renderer.height - padT - 60) / rows);
        // 标题
        renderer.drawText(step.title || '', renderer.width / 2, 24, C.label, 12);
        // 列头
        for (let j = 0; j < cols; j++) {
            renderer.drawText(step.colHeaders[j], padL + j * cellW + cellW / 2, padT - 22, C.label, 11);
        }
        for (let i = 0; i < rows; i++) {
            renderer.drawText(step.rowHeaders[i], padL - 6, padT + i * cellH + cellH / 2, C.label, 10, 'right');
            for (let j = 0; j < cols; j++) {
                const v = grid[i][j];
                const border = i === 0 || j === 0;
                const isCur = step.kind === 'border' ? border : step.cur[0] === i && step.cur[1] === j;
                let color = v == null ? '#f7f7f7' : (border ? '#e8eef5' : '#dce9f7');
                if (isCur) color = ['match', 'take', 'done'].includes(step.kind) ? C.green : C.amber;
                const x = padL + j * cellW, y = padT + i * cellH;
                renderer.drawRect(x + 1, y + 1, cellW - 2, cellH - 2, color, v ?? '');
            }
        }
    }

    // 二叉树与 B 树共用布局。按叶子分配横向空间，父结点位于子树跨度中点。
    function renderTree(renderer, step) {
        const { width, height } = renderer;
        if (!step.root) return renderer.drawText('（空树）', width / 2, height / 2, C.sub, 14);
        const nodes = [];
        let slots = 0, maxDepth = 0;
        function place(nd, depth, parent) {
            const item = { nd, parent, depth };
            nodes.push(item);
            maxDepth = Math.max(maxDepth, depth);
            const start = slots;
            if (nd.children) {
                if (!nd.children.length) slots += nd.keys.length;
                for (const child of nd.children) place(child, depth + 1, item);
            } else {
                // 缺失的孩子留半格，单链树也能辨别左右。
                if (nd.left) place(nd.left, depth + 1, item);
                else slots += 0.5;
                if (nd.right) place(nd.right, depth + 1, item);
                else slots += 0.5;
            }
            item.x = (start + slots) / 2;
        }
        place(step.root, 0);
        const unit = (width - 24) / slots;
        const level = Math.min(100, (height - 100) / Math.max(maxDepth, 1));
        const r = Math.min(24, Math.min(unit, level) * 0.42);
        for (const item of nodes) {
            item.x = 12 + item.x * unit;
            item.y = 44 + item.depth * level;
            const p = item.parent;
            if (p) renderer.drawLine(p.x, p.y, item.x, item.y, '#cccccc', 2);
        }
        for (const { nd, x, y } of nodes) {
            const hl = step.highlights[nd.id];
            if (nd.keys) {
                const color = hl || (nd.keys.length >= step.maxKeys ? C.amber : C.blue);
                const bw = Math.min(14 + nd.keys.length * 44, nd.keys.length * unit - 6);
                renderer.drawRoundedRect(x - bw / 2, y - 16, bw, 32, 6, color, nd.keys.join(' | '));
            } else {
                renderer.drawCircle(x, y, r, hl || C.blue, nd.label);
                if (nd.sub) renderer.drawText(nd.sub, x, y + r + 9, C.sub, 10);
            }
        }
        drawSeq(renderer, step.seq);
    }
    function renderOrtho(renderer, step) {
        const { width, height, ctx } = renderer;
        if (!width || !height) return;
        const { nodes, rows: R, cols: Cn } = step;
        const padL = 76, padT = 66;
        const indices = (n, ids, fit) => n > fit ? ids : Array.from({ length: n }, (_, i) => i);
        const rowIds = indices(R, step.rowIds, (height - padT - 60) / 24);
        const colIds = indices(Cn, step.colIds, (width - padL - 24) / 32);
        const scale = Math.min(1, width / (padL + 24 + colIds.length * 32), height / (padT + 60 + rowIds.length * 24));
        const w = width / scale, h = height / scale;
        const cellW = Math.min(84, (w - padL - 24) / colIds.length);
        const cellH = Math.min(52, (h - padT - 60) / rowIds.length);
        const cx = c => padL + (colIds.indexOf(c) + 0.5) * cellW;
        const cy = r => padT + (rowIds.indexOf(r) + 0.5) * cellH;
        const rows = Array.from({ length: R }, () => []);
        const cols = Array.from({ length: Cn }, () => []);
        for (const n of nodes) {
            rows[n.r].push(n);
            cols[n.c].push(n);
        }
        ctx.save();
        ctx.scale(scale, scale);
        // 列头 chead
        renderer.drawText('列头 chead[]', w / 2, 26, C.label, 12);
        for (const j of colIds) {
            const colNodes = cols[j];
            const has = colNodes.length > 0;
            renderer.drawCircle(cx(j), 48, 11, has ? C.purple : '#dddddd', j);
            if (has) renderer.drawArrow(cx(j), 59, cx(j), cy(colNodes[0].r) - cellH / 2 + 4, C.purple);
        }
        // 行头 rhead
        renderer.drawText('rhead[]', 24, padT - 34, C.label, 11);
        for (const i of rowIds) {
            const rowNodes = rows[i];
            const has = rowNodes.length > 0;
            renderer.drawCircle(46, cy(i), 11, has ? C.purple : '#dddddd', i);
            if (has) renderer.drawArrow(57, cy(i), cx(rowNodes[0].c) - cellW / 2 + 6, cy(i), C.purple);
        }
        // 结点 + right 指针
        for (const n of nodes) {
            const x = cx(n.c), y = cy(n.r);
            const isLast = n === nodes[nodes.length - 1];
            renderer.drawRoundedRect(x - cellW / 2 + 6, y - cellH / 2 + 4, cellW - 12, cellH - 8, 5,
                isLast ? C.amber : C.blue, String(n.v));
            if (cellH >= 42 && cellW >= 42) renderer.drawText(`(${n.r},${n.c})`, x, y + cellH / 2 - 9, '#ffffff', 9);
        }
        // 行内 right 箭头
        for (const i of rowIds) {
            const rowNodes = rows[i];
            for (let k = 0; k < rowNodes.length; k++) {
                const a = rowNodes[k], b = rowNodes[k + 1];
                if (b) renderer.drawArrow(cx(a.c) + cellW / 2 - 6, cy(i), cx(b.c) - cellW / 2 + 6, cy(i), C.amber);
                else renderer.drawText('∅', cx(a.c) + cellW / 2 + 12, cy(i), C.sub, 12);
            }
            if (rowNodes.length === 0) renderer.drawText('∅', padL - 14, cy(i), C.sub, 12);
        }
        // 列内 down 箭头
        for (const j of colIds) {
            const colNodes = cols[j];
            for (let k = 0; k < colNodes.length; k++) {
                const a = colNodes[k], b = colNodes[k + 1];
                if (b) renderer.drawArrow(cx(j), cy(a.r) + cellH / 2 - 4, cx(j), cy(b.r) - cellH / 2 + 4, C.green);
                else renderer.drawText('∅', cx(j), cy(a.r) + cellH / 2 + 12, C.sub, 12);
            }
            if (colNodes.length === 0) renderer.drawText('∅', cx(j), padT + 8, C.sub, 12);
        }
        const compact = rowIds.length < R || colIds.length < Cn;
        renderer.drawText('横向 right · 纵向 down · 黄色为最新结点' + (compact ? '（省略空行或空列）' : ''), w / 2, h - 16, C.sub, 11);
        ctx.restore();
    }

    /** 广义表渲染：表头(紫)/原子/子表结点横向 tlink 链 + hlink 垂直下钻 */
    function renderGList(renderer, step) {
        const root = step.root;
        const W = renderer.width, H = renderer.height;
        if (!root) { renderer.drawText('（空）', W / 2, H / 2, C.sub, 14); return; }
        const highlights = step.highlights || {};

        // 尺寸自适应：整体放不下时等比压缩结点宽与间距
        let elemW = 62, hdrW = 42, gapX = 26;
        const nodeH = 30, pad = 30;
        function slotW(node) {
            return node.utype === 2 ? Math.max(elemW, hdrW + gapX + chainW(node.hlink.tlink)) : elemW;
        }
        function chainW(node) {
            let w = 0;
            for (let p = node; p; p = p.tlink) w += slotW(p) + gapX;
            return Math.max(0, w - gapX);
        }
        const naturalW = hdrW + gapX + chainW(root.tlink);
        const scale = Math.min(1, (W - pad * 2) / naturalW);
        elemW *= scale;
        hdrW *= scale;
        gapX *= scale;
        const x0 = (W - naturalW * scale) / 2;

        // 布局：tp 链同行横排，子表整体下移一行
        const pos = new Map();
        let maxDepth = 0;
        (function placeChain(node, x, depth) {
            for (let p = node; p; p = p.tlink) {
                const sw = slotW(p);
                pos.set(p.id, { x: x + sw / 2, d: depth, node: p, header: false });
                if (p.utype === 2 && p.hlink) {
                    const hangW = hdrW + gapX + chainW(p.hlink.tlink);
                    const hx = x + Math.max(0, (sw - hangW) / 2);
                    pos.set(p.hlink.id, { x: hx + hdrW / 2, d: depth + 1, node: p.hlink, header: true });
                    if (depth + 1 > maxDepth) maxDepth = depth + 1;
                    placeChain(p.hlink.tlink, hx + hdrW + gapX, depth + 1);
                }
                x += sw + gapX;
            }
        })(root.tlink, hdrW + gapX, 0);
        pos.set(root.id, { x: hdrW / 2, d: 0, node: root, header: true });

        const rowH = Math.min(86, (H - 144) / Math.max(maxDepth, 1));
        const cellY = (d) => 34 + d * rowH;
        const widthOf = (p) => p.header ? hdrW : elemW;

        // 表名 L 与指向根表头的箭头
        renderer.drawText('L', x0 - 16, cellY(0) + nodeH / 2, C.label, 12);
        renderer.drawArrow(x0 - 8, cellY(0) + nodeH / 2, x0 - 1, cellY(0) + nodeH / 2, '#777777');

        // 结点本体
        for (const p of pos.values()) {
            const cx = x0 + p.x, top = cellY(p.d);
            const hl = highlights[p.node.id];
            if (p.header) {
                renderer.drawRoundedRect(cx - hdrW / 2, top, hdrW, nodeH, 4, hl || C.purple, '头');
            } else {
                const tagW = elemW >= 30 ? 15 : 0;
                if (tagW) renderer.drawRect(cx - elemW / 2, top, tagW, nodeH, '#8aa0b8', p.node.utype);
                renderer.drawRect(cx - elemW / 2 + tagW, top, elemW - tagW, nodeH, hl || C.blue, p.node.value ?? '▼');
            }
        }

        // 指针：tlink 同层横箭头 / hlink 下钻箭头 / 链尾 ∧
        for (const p of pos.values()) {
            const cy = cellY(p.d) + nodeH / 2;
            const right = x0 + p.x + widthOf(p) / 2;
            if (p.node.tlink) {
                const t = pos.get(p.node.tlink.id);
                if (t) {
                    const end = x0 + t.x - widthOf(t) / 2;
                    if (end - right >= 11) renderer.drawArrow(right, cy, end, cy, '#777777');
                    else renderer.drawLine(right, cy, end, cy, '#777777', 1);
                }
            } else {
                renderer.drawText('∧', right + 11, cy, '#999999', 12);
            }
            if (p.node.utype === 2 && p.node.hlink) {
                const h = pos.get(p.node.hlink.id);
                if (h) renderer.drawArrow(x0 + p.x, cellY(p.d) + nodeH + 1, x0 + h.x, cellY(p.d + 1) - 2, C.purple);
            }
        }

        drawSeq(renderer, step.seq);
        renderer.drawText('头=表头 · 值=原子 · ▼=子表 · 横向 tlink · 纵向 hlink',
            W / 2, H - 54, C.sub, Math.min(14, (W - 20) / 32));
    }

    /** 统一渲染入口 */
    function render(renderer, step) {
        if (!renderer || !step) return;
        switch (step.type_list) {
            case 'array': return renderArray(renderer, step);
            case 'expr': return renderExpr(renderer, step);
            case 'hanoi': return renderHanoi(renderer, step);
            case 'dp': return renderDP(renderer, step);
            case 'ctree':
            case 'btree': return renderTree(renderer, step);
            case 'ortho': return renderOrtho(renderer, step);
            case 'glist': return renderGList(renderer, step);
        }
    }

    /* ══════════════════════ 导出 ══════════════════════ */

    return {
        render,
        arrayInsert,
        arrayDelete,
        circularQueue,
        infixToPostfix,
        hanoi,
        treeTraverse,
        heapBuild,
        heapInsert,
        huffman,
        avlInsert,
        hashProbe,
        topoSort,
        dpLCS,
        dpKnapsack,
        btreeInsert,
        orthoList,
        glistBuild,
        glistHeadTail,
        glistDepth,
        glistPrint,
        glistValidate,
        code: CODE,          // 供 vizView 汇总为右侧代码面板的片段库
    };
})();

window.CourseViz = CourseViz;
