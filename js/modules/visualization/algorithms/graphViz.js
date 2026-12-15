/**
 * GraphViz - Graph Algorithm Visualization Step Generator
 * Supports BFS, DFS, Dijkstra on adjacency matrix representations
 */
(function () {
    'use strict';

    const COLORS = {
        default: '#4a90d9',
        visiting: '#f5a623',
        visited: '#2ecc71',
        current: '#e74c3c',
        edge: '#bbb',
        edgeActive: '#f5a623'
    };

    /* ── 右侧代码面板配套片段（与生成器步骤严格同构） ── */
    const CODE = {
        'graph-bfs': {
            title: 'BFS 广度优先搜索（队列驱动，逐层扩散）',
            lines: [
                'void BFS(Graph G, int v) {',
                '  visit(v);',
                '  visited[v] = true;',
                '  EnQueue(Q, v);',
                '  while (!QueueEmpty(Q)) {',
                '    DeQueue(Q, u);',
                '    for (u 的每个邻接点 w)',
                '      if (!visited[w]) {',
                '        visit(w);',
                '        visited[w] = true;',
                '        EnQueue(Q, w);',
                '      }',
                '  } // u 的邻居探索完毕',
                '} // 队列为空，BFS 完成',
            ],
        },
        'graph-dfs': {
            title: 'DFS 深度优先搜索（递归深入 + 回溯）',
            lines: [
                'void DFS(Graph G, int v) {',
                '  visit(v);',
                '  visited[v] = true;',
                '  for (v 的每个邻接点 w)',
                '    if (!visited[w]) {',
                '      DFS(G, w);',
                '    }',
                '  // v 的邻居全部探索完，回溯',
                '} // 最外层返回后，DFS 完成',
            ],
        },
        'graph-dijkstra': {
            title: 'Dijkstra（贪心选点 + 松弛更新）',
            lines: [
                'void Dijkstra(Graph G, int v0) {',
                '  fill(dist, dist + n, INF); dist[v0] = 0;',
                '  while (存在未访问且 dist 有限的顶点) {',
                '    u = 选取 dist 最小且未访问的顶点;',
                '    visited[u] = true;',
                '    for (u 的每个未访问邻接点 w) {',
                '      if (dist[u] + G[u][w] < dist[w]) {',
                '        dist[w] = dist[u]+G[u][w]; prev[w]=u;',
                '      }',
                '    }',
                '  }',
                '} // 所有可达顶点的最短距离已确定',
            ],
        },
    };

    const vertexName = i => String.fromCharCode(65 + i);

    /**
     * Calculate circular layout positions for graph vertices
     */
    function calculateGraphLayout(numVertices, width, height) {
        const positions = [];
        const cx = width / 2;
        const cy = height / 2;
        const radius = Math.min(width, height) * 0.32;

        for (let i = 0; i < numVertices; i++) {
            const angle = (2 * Math.PI * i) / numVertices - Math.PI / 2;
            positions.push({
                x: cx + radius * Math.cos(angle),
                y: cy + radius * Math.sin(angle),
                label: vertexName(i)
            });
        }
        return positions;
    }

    /**
     * Extract edges from adjacency matrix
     */
    function getEdges(adjMatrix) {
        const edges = [];
        const n = adjMatrix.length;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                if (adjMatrix[i][j] > 0) {
                    edges.push({ from: i, to: j, weight: adjMatrix[i][j] });
                }
            }
        }
        return edges;
    }

    // 图遍历与最短路共用顶点颜色和边高亮。每步只复制本算法的队列、栈或距离表。
    function graphTrace(key, state) {
        const visited = new Set(), steps = [];
        function snap(codeLine, description, current, neighbor) {
            const vertexStates = {};
            for (const v of visited) vertexStates[v] = COLORS.visited;
            if (current != null) vertexStates[current] = COLORS.current;
            if (neighbor != null) vertexStates[neighbor] = COLORS.visiting;
            const activeEdges = current != null && neighbor != null ? [{ from: current, to: neighbor }] : [];
            steps.push({ type: 'graph', vertexStates, activeEdges, [key]: state.slice(), codeLine, description });
        }
        return { visited, steps, snap };
    }

    const GraphViz = {
        bfs(adjMatrix, start = 0) {
            const queue = [];
            const { visited, steps, snap } = graphTrace('queue', queue);
            snap(1, `开始广度优先搜索 (BFS)，起始节点: ${vertexName(start)}`);
            visited.add(start);
            queue.push(start);
            snap(4, `将起始节点 ${vertexName(start)} 加入队列`, null, start);

            while (queue.length) {
                const current = queue.shift();
                snap(6, `出队节点 ${vertexName(current)}，开始探索其邻居`, current);
                for (let neighbor = 0; neighbor < adjMatrix.length; neighbor++) {
                    if (adjMatrix[current][neighbor] > 0 && !visited.has(neighbor)) {
                        visited.add(neighbor);
                        queue.push(neighbor);
                        snap(11, `发现未访问邻居 ${vertexName(neighbor)}，加入队列`, current, neighbor);
                    }
                }
                snap(13, `节点 ${vertexName(current)} 探索完毕，队列剩余: [${queue.map(vertexName).join(', ')}]`);
            }

            snap(14, `BFS 完成！访问了 ${visited.size} 个节点`);
            return steps;
        },

        dfs(adjMatrix, start = 0) {
            const stack = [];
            const { visited, steps, snap } = graphTrace('stack', stack);
            snap(1, `开始深度优先搜索 (DFS)，起始节点: ${vertexName(start)}`);

            function dfsHelper(node) {
                visited.add(node);
                stack.push(node);
                snap(3, `标记节点 ${vertexName(node)} 为已访问，递归深入`, node);
                for (let neighbor = 0; neighbor < adjMatrix.length; neighbor++) {
                    if (adjMatrix[node][neighbor] > 0 && !visited.has(neighbor)) {
                        snap(6, `从 ${vertexName(node)} 探索邻居 ${vertexName(neighbor)}`, node, neighbor);
                        dfsHelper(neighbor);
                    }
                }
                stack.pop();
                snap(8, `回溯：节点 ${vertexName(node)} 的所有邻居已探索完毕`, stack.at(-1));
            }

            dfsHelper(start);
            snap(9, `DFS 完成！访问了 ${visited.size} 个节点`);
            return steps;
        },

        dijkstra(adjMatrix, start = 0) {
            const n = adjMatrix.length;
            const dist = new Array(n).fill(Infinity);
            const { visited, steps, snap } = graphTrace('distances', dist);
            const fmt = d => d === Infinity ? '∞' : d;

            snap(1, `开始 Dijkstra 最短路径算法，源节点: ${vertexName(start)}`);
            dist[start] = 0;
            snap(2, `初始化距离数组: dist[${vertexName(start)}]=0，其余为 ∞`, null, start);

            while (visited.size < n) {
                let u = -1, minDist = Infinity;
                for (let i = 0; i < n; i++) {
                    if (!visited.has(i) && dist[i] < minDist) {
                        minDist = dist[i];
                        u = i;
                    }
                }
                if (u === -1) {
                    snap(3, '剩余未访问顶点均不可达，距离保持为 ∞，结束循环');
                    break;
                }

                snap(4, `选择未访问节点中距离最小的: ${vertexName(u)} (距离=${dist[u]})`, u);
                visited.add(u);
                for (let v = 0; v < n; v++) {
                    const weight = adjMatrix[u][v];
                    if (!(weight > 0) || visited.has(v)) continue;
                    const newDist = dist[u] + weight;
                    const shorter = newDist < dist[v];
                    snap(7, `松弛边 ${vertexName(u)}→${vertexName(v)}：${dist[u]}+${weight}=${newDist} ` +
                        (shorter ? `< ${fmt(dist[v])}，更优，准备更新` : `≥ ${fmt(dist[v])}，不更新`), u, v);
                    if (shorter) {
                        dist[v] = newDist;
                        snap(8, `更新 dist[${vertexName(v)}] = ${newDist}，前驱节点: ${vertexName(u)}`, u, v);
                    }
                }
            }

            const distStr = dist.map((d, i) => `${vertexName(i)}:${fmt(d)}`).join(', ');
            snap(12, `Dijkstra 完成！最短距离: ${distStr}`);
            return steps;
        },

        /**
         * Render a graph on canvas
         * @param {VizRenderer} renderer
         * @param {Object} step - Current step data
         * @param {Array<Array>} adjMatrix - The adjacency matrix
         */
        render(renderer, step, adjMatrix) {
            if (!renderer || !step || !adjMatrix) return;

            const n = adjMatrix.length;
            const positions = calculateGraphLayout(n, renderer.width, renderer.height - 40);
            const edges = getEdges(adjMatrix);
            const vertexStates = step.vertexStates || {};
            const activeEdges = new Set(
                (step.activeEdges || []).map(e => `${e.from}-${e.to}`)
            );

            const nodeRadius = Math.min(28, renderer.width / (n * 3));

            // Draw edges
            for (const edge of edges) {
                const from = positions[edge.from];
                const to = positions[edge.to];
                const isActive = activeEdges.has(`${edge.from}-${edge.to}`) ||
                    activeEdges.has(`${edge.to}-${edge.from}`);

                const color = isActive ? COLORS.edgeActive : COLORS.edge;
                const width = isActive ? 3 : 1.5;
                renderer.drawLine(from.x, from.y, to.x, to.y, color, width);

                // Weight label（权值为 1 也显示，便于逐边核对）
                if (edge.weight !== undefined) {
                    const midX = (from.x + to.x) / 2;
                    const midY = (from.y + to.y) / 2;
                    renderer.drawText(edge.weight, midX, midY - 8, '#666', 11);
                }
            }

            // Draw vertices
            for (let i = 0; i < n; i++) {
                const pos = positions[i];
                const color = vertexStates[i] || COLORS.default;
                const label = pos.label;

                renderer.drawCircle(pos.x, pos.y, nodeRadius, color, label);

                // Distance label if available
                if (step.distances && step.distances[i] !== undefined) {
                    const distVal = step.distances[i] === Infinity ? '∞' : step.distances[i];
                    renderer.drawText(`d=${distVal}`, pos.x, pos.y + nodeRadius + 14, '#555', 10);
                }
            }

            // Draw queue/stack info
            const pending = step.queue || step.stack;
            if (pending) {
                const text = `${step.queue ? '队列' : '栈'}: [${pending.map(vertexName).join(', ')}]`;
                renderer.drawText(text, renderer.width / 2, renderer.height - 20, '#555', 20);
            }
        }
    };

    // 供 vizView 汇总为右侧代码面板的片段库（key 与注册表一致）
    GraphViz.code = CODE;

    window.GraphViz = GraphViz;
})();
