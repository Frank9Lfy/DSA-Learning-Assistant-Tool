/**
 * TreeViz - Binary Search Tree Visualization Step Generator
 * Generates animation steps for BST operations with layout calculation
 */
(function () {
    'use strict';

    const COLORS = {
        default: '#4a90d9',
        active: '#f5a623',
        found: '#2ecc71',
        delete: '#e74c3c'
    };

    // Internal BST node class
    class TreeNode {
        constructor(val) {
            this.val = val;
            this.left = null;
            this.right = null;
        }
    }

    // 返回指向结点的父对象及属性名，根结点同样可通过 tree.root 替换。
    function locate(tree, val, visit) {
        let parent = tree, key = 'root';
        while (parent[key]) {
            const node = parent[key];
            const dir = val < node.val ? 'left' : val > node.val ? 'right' : null;
            if (visit) visit(node.val, dir);
            if (!dir) break;
            parent = node;
            key = dir;
        }
        return { parent, key };
    }

    function buildBST(data) {
        const tree = { root: null };
        for (const val of data) {
            const { parent, key } = locate(tree, val);
            if (!parent[key]) parent[key] = new TreeNode(val);
        }
        return tree;
    }

    // 中序次序确定横坐标。布局只读，不把临时坐标写回步骤快照。
    function calculateLayout(root) {
        const nodes = [], edges = [];
        let maxDepth = 0;
        function visit(node, depth) {
            if (!node) return;
            visit(node.left, depth + 1);
            nodes.push({ val: node.val, x: nodes.length, depth });
            maxDepth = Math.max(maxDepth, depth + 1);
            for (const child of [node.left, node.right]) {
                if (child) edges.push({ from: node.val, to: child.val });
            }
            visit(node.right, depth + 1);
        }
        visit(root, 0);
        return { nodes, edges, maxDepth, totalNodes: nodes.length };
    }

    function treeToArray(root, order = 'inorder') {
        const values = [];
        function visit(node) {
            if (!node) return;
            if (order === 'preorder') values.push(node.val);
            visit(node.left);
            if (order === 'inorder') values.push(node.val);
            visit(node.right);
            if (order === 'postorder') values.push(node.val);
        }
        visit(root);
        return values;
    }

    function cloneTree(node) {
        return node && { val: node.val, left: cloneTree(node.left), right: cloneTree(node.right) };
    }

    function treeSteps(tree) {
        const steps = [];
        function snap(codeLine, description, highlights = {}) {
            steps.push({ type: 'tree', tree: cloneTree(tree.root), highlights: { ...highlights }, codeLine, description });
        }
        return { steps, snap };
    }

    const TreeViz = {
        code: {
            'bst-insert': {
                title: 'BST 插入（p 指向待更新的链接）',
                lines: [
                    'Node *root = nullptr;',
                    'for (int x : data) {',
                    '  Node **p = &root;',
                    '  while (*p) {',
                    '    if (x < (*p)->val) p = &(*p)->left;',
                    '    else if (x > (*p)->val) p = &(*p)->right;',
                    '    else break;  // 相等',
                    '  }',
                    '  if (*p) continue;  // 跳过重复值',
                    '  *p = new Node(x);',
                    '}',
                    'inorder(root);',
                ],
            },
            'bst-delete': {
                title: 'BST 删除（p 指向待更新的链接）',
                lines: [
                    'Node **p = &root;',
                    'while (*p) {',
                    '  if (x < (*p)->val) p = &(*p)->left;',
                    '  else if (x > (*p)->val) p = &(*p)->right;',
                    '  else break;  // 相等',
                    '}',
                    'Node *q = *p;',
                    'if (!q) reportMissing(x);',
                    'else {',
                    '  if (!q->left && !q->right)',
                    '    *p = nullptr;',
                    '  else if (!q->left || !q->right)',
                    '    *p = q->left ? q->left : q->right;',
                    '  else {',
                    '    Node **s = &q->right;',
                    '    while ((*s)->left) s = &(*s)->left;',
                    '    q->val = (*s)->val;',
                    '    q = *s; *s = q->right;',
                    '  }',
                    '  delete q;',
                    '}',
                    'inorder(root);',
                ],
            },
        },

        bstInsert(data) {
            const tree = { root: null };
            const { steps, snap } = treeSteps(tree);
            snap(1, `开始构建二叉搜索树，依次插入 ${data.length} 个元素`);
            data.forEach((val, i) => {
                snap(3, `插入第 ${i + 1} 个元素: ${val}，从根开始查找`);
                const path = {};
                const { parent, key } = locate(tree, val, (v, dir) => {
                    path[v] = COLORS.active;
                    const action = dir === 'left' ? '去左子树' : dir ? '去右子树' : '相等——重复值';
                    snap(dir === 'left' ? 5 : dir ? 6 : 7, `比较 ${val} 和 ${v}: ${action}`, path);
                });
                if (parent[key]) {
                    snap(9, `${val} 已存在于树中，跳过重复值`, { [val]: COLORS.delete });
                    return;
                }
                parent[key] = new TreeNode(val);
                const pos = key === 'root' ? '根节点' : `${parent.val} 的${key === 'left' ? '左' : '右'}子节点`;
                for (const v in path) path[v] = '#3498db';
                snap(10, `${val} 插入成功，作为${pos}`, { ...path, [val]: COLORS.found });
            });
            snap(12, `二叉搜索树构建完成！中序遍历: [${treeToArray(tree.root).join(', ')}]`);
            return steps;
        },

        bstDelete(data, val) {
            const tree = buildBST(data);
            const { steps, snap } = treeSteps(tree);
            snap(1, `准备从 BST 中删除值 ${val}`);
            const path = {};
            const { parent, key } = locate(tree, val, (v, dir) => {
                path[v] = COLORS.active;
                snap(dir === 'left' ? 3 : dir ? 4 : 5, `搜索 ${val}: 比较当前节点 ${v}`, path);
            });
            const node = parent[key];
            if (!node) {
                snap(8, `值 ${val} 不在树中，无法删除`);
            } else {
                const target = { [val]: COLORS.delete };
                snap(7, `找到节点 ${val}，准备删除`, { ...path, ...target });
                if (!node.left || !node.right) {
                    const child = node.left || node.right;
                    if (child) {
                        snap(12, `节点 ${val} 只有一个子节点 ${child.val}，将用它替代`, { ...target, [child.val]: COLORS.found });
                    } else {
                        snap(10, `节点 ${val} 是叶节点，可直接删除`, target);
                    }
                    parent[key] = child;
                    if (child) snap(13, `用子节点 ${child.val} 接替 ${val}`, { [child.val]: COLORS.found });
                    else snap(11, `断开指向叶节点 ${val} 的链接`);
                } else {
                    let p = node, link = 'right';
                    snap(15, `节点 ${val} 有两个子节点，从右子树寻找中序后继`, { ...target, [node.right.val]: COLORS.active });
                    while (p[link].left) {
                        p = p[link];
                        link = 'left';
                        snap(16, `沿左分支查找中序后继，来到 ${p.left.val}`, { ...target, [p.left.val]: COLORS.active });
                    }
                    const successor = p[link];
                    snap(17, `用中序后继 ${successor.val} 替换 ${val}，再移除原后继`, { ...target, [successor.val]: COLORS.found });
                    node.val = successor.val;
                    p[link] = successor.right;
                    snap(18, `移除原后继，${successor.val} 已接替 ${val}`, { [successor.val]: COLORS.found });
                }
            }
            snap(22, `删除操作完成！中序遍历: [${treeToArray(tree.root).join(', ')}]`);
            return steps;
        },

        // 保留旧的递归遍历接口。页面的非递归演示由 CourseViz.treeTraverse 提供。
        bstTraverse(data, type = 'inorder') {
            const { root } = buildBST(data);
            const name = { inorder: '中序遍历 (左-根-右)', preorder: '前序遍历 (根-左-右)', postorder: '后序遍历 (左-右-根)' }[type];
            const visited = [], steps = [], highlights = {};
            const snap = (description, colors = {}) => steps.push({
                type: 'tree', tree: root, highlights: colors, visited: visited.slice(), description
            });
            snap(`开始${name}`);
            for (const val of treeToArray(root, type)) {
                visited.push(val);
                highlights[val] = COLORS.found;
                snap(`访问节点 ${val}，已访问: [${visited.join(', ')}]`, { ...highlights, [val]: COLORS.active });
            }
            snap(`${name}完成！结果: [${visited.join(', ')}]`);
            return steps;
        },

        /**
         * Render a BST on canvas
         * @param {VizRenderer} renderer
         * @param {Object} step - Current step data
         */
        render(renderer, step) {
            if (!renderer) return;
            if (!step || !step.tree) {
                renderer.drawText('空树', renderer.width / 2, renderer.height / 2, '#888', 16);
                return;
            }

            const layout = calculateLayout(step.tree);
            const highlights = step.highlights || {};
            const padding = { top: 50, bottom: 40, left: 40, right: 40 };
            const availW = renderer.width - padding.left - padding.right;
            const availH = renderer.height - padding.top - padding.bottom;

            const nodeRadius = Math.min(22, availW / (layout.totalNodes * 2.5));
            const xSpacing = availW / Math.max(layout.totalNodes, 1);
            const ySpacing = availH / Math.max(layout.maxDepth + 1, 2);

            // Build position map
            const posMap = {};
            for (const n of layout.nodes) {
                posMap[n.val] = {
                    x: padding.left + n.x * xSpacing + xSpacing / 2,
                    y: padding.top + n.depth * ySpacing + ySpacing / 2
                };
            }

            // Draw edges first
            for (const edge of layout.edges) {
                const from = posMap[edge.from];
                const to = posMap[edge.to];
                if (from && to) {
                    renderer.drawLine(from.x, from.y, to.x, to.y, '#ccc', 2);
                }
            }

            // Draw nodes
            for (const n of layout.nodes) {
                const pos = posMap[n.val];
                const color = highlights[n.val] || COLORS.default;
                renderer.drawCircle(pos.x, pos.y, nodeRadius, color, n.val);
            }

            // Draw visited sequence at bottom
            if (step.visited && step.visited.length > 0) {
                const seqY = renderer.height - 25;
                const seqText = `遍历序列: [${step.visited.join(', ')}]`;
                renderer.drawText(seqText, renderer.width / 2, seqY, '#555', 13);
            }
        }
    };

    window.TreeViz = TreeViz;
})();
