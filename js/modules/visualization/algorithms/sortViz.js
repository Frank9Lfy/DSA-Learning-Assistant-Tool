/**
 * SortViz - Sorting Algorithm Visualization Step Generator
 * Generates animation steps for common sorting algorithms
 */
(function () {
    'use strict';

    /* ── 右侧代码面板配套片段 ─────────────────────────────
     * 每项 { title, lines }：lines 为逐行字符串（1-based 行号与
     * 生成器步骤里的 codeLine 对应）。片段与动画严格同构：
     * 变量名、循环结构、分支顺序均与生成器实现一致，
     * 高亮行就是当前步骤"正在执行"的那一行。 */
    const CODE = {
        'bubble-sort': {
            title: '冒泡排序（相邻比较，大者后冒）',
            lines: [
                'void bubbleSort(int arr[], int n) {',
                '  for (int i = 0; i < n - 1; i++) {',
                '    for (int j = 0; j < n - 1 - i; j++) {',
                '      if (arr[j] > arr[j + 1]) {',
                '        swap(arr[j], arr[j + 1]);',
                '      }',
                '    }',
                '    // 一轮结束：arr[n-1-i] 已就位',
                '  }',
                '} // 冒泡排序完成',
            ],
        },
        'selection-sort': {
            title: '选择排序（每轮选出最小值归位）',
            lines: [
                'void selectionSort(int arr[], int n) {',
                '  for (int i = 0; i < n - 1; i++) {',
                '    int minIdx = i;',
                '    for (int j = i + 1; j < n; j++) {',
                '      if (arr[j] < arr[minIdx]) {',
                '        minIdx = j;',
                '      }',
                '    }',
                '    if (minIdx != i)',
                '      swap(arr[i], arr[minIdx]);',
                '  } // arr[i] 已就位',
                '} // 选择排序完成',
            ],
        },
        'insertion-sort': {
            title: '插入排序（有序区从右向左腾位置）',
            lines: [
                'void insertionSort(int arr[], int n) {',
                '  for (int i = 1; i < n; i++) {',
                '    int key = arr[i];',
                '    int j = i - 1;',
                '    while (j >= 0 && arr[j] > key) {',
                '      arr[j + 1] = arr[j];',
                '      j--;',
                '    }',
                '    arr[j + 1] = key;',
                '  }',
                '} // 插入排序完成',
            ],
        },
        'merge-sort': {
            title: '归并排序（分治：递归拆分 + 有序合并）',
            lines: [
                'void mergeSort(int arr[], int lo, int hi) {',
                '  if (lo >= hi) return;',
                '  int mid = (lo + hi) / 2;',
                '  mergeSort(arr, lo, mid);',
                '  mergeSort(arr, mid + 1, hi);',
                '  merge(arr, lo, mid, hi);',
                '} // 当前区间归并完成',
                'void merge(int arr[], int lo,int mid,int hi){',
                '  auto [L,R] = copyHalves(arr, lo, mid, hi);',
                '  int i = 0, j = 0, k = lo;',
                '  while (i < L.size() && j < R.size()) {',
                '    if (L[i] <= R[j])',
                '      arr[k++] = L[i++];',
                '    else',
                '      arr[k++] = R[j++];',
                '  }',
                '  while (i < L.size()) arr[k++] = L[i++];',
                '  while (j < R.size()) arr[k++] = R[j++];',
                '}',
            ],
        },
        'quick-sort': {
            title: '快速排序（Lomuto 分区，末元素为基准）',
            lines: [
                'void quickSort(int arr[], int low, int high) {',
                '  if (low >= high) return;',
                '  int pi = partition(arr, low, high);',
                '  quickSort(arr, low, pi - 1);',
                '  quickSort(arr, pi + 1, high);',
                '} // 当前区间排序完成',
                'int partition(int arr[], int low, int high) {',
                '  int pivot = arr[high];',
                '  int i = low - 1;',
                '  for (int j = low; j < high; j++) {',
                '    if (arr[j] < pivot) {',
                '      i++;',
                '      if (i != j) swap(arr[i], arr[j]);',
                '    }',
                '  }',
                '  swap(arr[i + 1], arr[high]);',
                '  return i + 1;',
                '}',
            ],
        },
        'heap-sort': {
            title: '堆排序（自底向上建堆 + 逐个取堆顶）',
            lines: [
                'void heapSort(int arr[], int n) {',
                '  for (int i = n / 2 - 1; i >= 0; i--)',
                '    heapify(arr, n, i);',
                '  for (int i = n - 1; i > 0; i--) {',
                '    swap(arr[0], arr[i]);',
                '    heapify(arr, i, 0);',
                '  }',
                '} // 堆排序完成',
                'void heapify(int arr[], int n, int i) {',
                '  int largest = i;',
                '  int l = 2 * i + 1, r = 2 * i + 2;',
                '  if (l < n && arr[l] > arr[largest])',
                '    largest = l;',
                '  if (r < n && arr[r] > arr[largest])',
                '    largest = r;',
                '  if (largest != i) {',
                '    swap(arr[i], arr[largest]);',
                '    heapify(arr, n, largest);',
                '  }',
                '}',
            ],
        },
    };

    // 六种排序共用快照，避免后续修改数组或就位标记时改变已记录的画面。
    function sortTrace(data) {
        const arr = data.slice(), sorted = new Set(), steps = [];
        function snap(codeLine, type, indices, description, auxLabel) {
            steps.push({ type, indices, values: arr.slice(), sorted: [...sorted], codeLine, description, auxLabel });
        }
        function finish(codeLine, description) {
            for (let i = 0; i < arr.length; i++) sorted.add(i);
            snap(codeLine, 'set', [], description);
            return steps;
        }
        return { arr, sorted, snap, finish };
    }

    const SortViz = {
        bubbleSort(data) {
            const { arr, sorted, snap, finish } = sortTrace(data);
            snap(1, 'highlight', [], '开始冒泡排序：重复比较相邻元素，将较大元素冒泡到末尾');
            for (let i = 0; i < arr.length - 1; i++) {
                const end = arr.length - 1 - i;
                for (let j = 0; j < end; j++) {
                    snap(4, 'compare', [j, j + 1], `比较 arr[${j}]=${arr[j]} 和 arr[${j + 1}]=${arr[j + 1]}`);
                    if (arr[j] > arr[j + 1]) {
                        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
                        snap(5, 'swap', [j, j + 1], `${arr[j + 1]} > ${arr[j]}，交换位置`);
                    }
                }
                sorted.add(end);
                snap(8, 'set', [], `第 ${i + 1} 轮完成，arr[${end}]=${arr[end]} 已就位`);
            }
            return finish(10, '冒泡排序完成！时间复杂度 O(n²)');
        },

        selectionSort(data) {
            const { arr, sorted, snap, finish } = sortTrace(data);
            snap(1, 'highlight', [], '开始选择排序：每次找到未排序部分的最小值放到正确位置');
            for (let i = 0; i < arr.length - 1; i++) {
                let minIdx = i;
                snap(3, 'highlight', [i], `从位置 ${i} 开始寻找最小值，当前最小: arr[${i}]=${arr[i]}`);
                for (let j = i + 1; j < arr.length; j++) {
                    snap(5, 'compare', [minIdx, j], `比较最小值 arr[${minIdx}]=${arr[minIdx]} 和 arr[${j}]=${arr[j]}`);
                    if (arr[j] < arr[minIdx]) {
                        minIdx = j;
                        snap(6, 'highlight', [minIdx], `发现更小的值 arr[${minIdx}]=${arr[minIdx]}，更新最小值索引`);
                    }
                }
                if (minIdx !== i) {
                    [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
                    snap(10, 'swap', [i, minIdx], `将最小值 ${arr[i]} 交换到位置 ${i}`);
                }
                sorted.add(i);
                snap(11, 'set', [], `位置 ${i} 已排序完成，值为 ${arr[i]}`);
            }
            return finish(12, '选择排序完成！时间复杂度 O(n²)');
        },

        insertionSort(data) {
            const { arr, sorted, snap, finish } = sortTrace(data);
            if (arr.length) sorted.add(0);
            snap(1, 'highlight', [], '开始插入排序：逐个将元素插入已排序部分的正确位置');
            for (let i = 1; i < arr.length; i++) {
                const key = arr[i];
                const label = `暂存 key = ${key}`;
                let j = i - 1;
                snap(3, 'highlight', [i], `取出 arr[${i}]=${key}，准备插入已排序部分`, label);
                while (j >= 0) {
                    const move = arr[j] > key;
                    snap(5, 'compare', [j], `比较 arr[${j}]=${arr[j]} ${move ? '>' : '≤'} ${key}，${move ? '向右移动' : '停止移动'}`, label);
                    if (!move) break;
                    arr[j + 1] = arr[j];
                    snap(6, 'set', [j + 1], `将 arr[${j}]=${arr[j]} 移动到位置 ${j + 1}`, label);
                    j--;
                }
                arr[j + 1] = key;
                sorted.add(i);
                snap(9, 'set', [j + 1], `将 ${key} 插入到位置 ${j + 1}`);
            }
            return finish(11, '插入排序完成！时间复杂度 O(n²)，最好情况 O(n)');
        },

        mergeSort(data) {
            const { arr, snap, finish } = sortTrace(data);
            snap(1, 'highlight', [], '开始归并排序：分治法，递归地拆分数组再合并');

            function merge(start, mid, end) {
                const left = arr.slice(start, mid + 1);
                const right = arr.slice(mid + 1, end + 1);
                let i = 0, j = 0, k = start;
                snap(9, 'highlight', Array.from({ length: end - start + 1 }, (_, idx) => start + idx),
                    `合并子数组 [${start}..${end}]，复制左半 [${start}..${mid}] 和右半 [${mid + 1}..${end}]`);

                function write(line, name, source, idx) {
                    arr[k] = source[idx];
                    snap(line, 'set', [k], `将${name}[${idx}]=${arr[k]} 放入位置 ${k}`);
                    k++;
                }
                while (i < left.length && j < right.length) {
                    // 写过右段元素后，原左槽已被覆盖，只在顶部显示临时数组中的真实操作数。
                    const indices = j === 0 ? [start + i, mid + 1] : [mid + 1 + j];
                    snap(12, 'compare', indices, `比较左[${i}]=${left[i]} 和 右[${j}]=${right[j]}`,
                        `L[${i}] = ${left[i]}    R[${j}] = ${right[j]}`);
                    if (left[i] <= right[j]) write(13, '左', left, i++);
                    else write(15, '右', right, j++);
                }
                while (i < left.length) write(17, '剩余左', left, i++);
                while (j < right.length) write(18, '剩余右', right, j++);
            }

            function mergeSortHelper(start, end) {
                if (start >= end) return;
                const mid = Math.floor((start + end) / 2);
                mergeSortHelper(start, mid);
                mergeSortHelper(mid + 1, end);
                merge(start, mid, end);
            }
            mergeSortHelper(0, arr.length - 1);
            return finish(7, '归并排序完成！时间复杂度 O(n log n)');
        },

        quickSort(data) {
            const { arr, sorted, snap, finish } = sortTrace(data);
            snap(1, 'highlight', [], '开始快速排序：选择末元素为基准，将小于基准的放左边，其余放右边');

            function partition(low, high) {
                const pivot = arr[high];
                snap(8, 'highlight', [high], `选择基准元素 pivot = arr[${high}] = ${pivot}`);
                let i = low - 1;
                for (let j = low; j < high; j++) {
                    snap(11, 'compare', [j, high], `比较 arr[${j}]=${arr[j]} 和 pivot=${pivot}`);
                    if (arr[j] < pivot) {
                        i++;
                        if (i !== j) {
                            [arr[i], arr[j]] = [arr[j], arr[i]];
                            snap(13, 'swap', [i, j], `${arr[i]} < pivot ${pivot}，把它交换到左侧位置 ${i}`);
                        }
                    }
                }
                [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];
                sorted.add(i + 1);
                snap(16, 'swap', [i + 1, high], `将基准元素放到位置 ${i + 1}`);
                return i + 1;
            }

            function quickSortHelper(low, high) {
                if (low === high) sorted.add(low);
                if (low >= high) return;
                const pi = partition(low, high);
                quickSortHelper(low, pi - 1);
                quickSortHelper(pi + 1, high);
            }
            quickSortHelper(0, arr.length - 1);
            return finish(6, '快速排序完成！平均时间复杂度 O(n log n)，最坏 O(n²)');
        },

        heapSort(data) {
            const { arr, sorted, snap, finish } = sortTrace(data);
            snap(1, 'highlight', [], '开始堆排序：先构建最大堆，再逐个取出堆顶元素');

            function heapify(n, i) {
                let largest = i;
                const left = 2 * i + 1, right = left + 1;
                if (left < n) {
                    snap(12, 'compare', [left, largest], `比较左子节点 arr[${left}]=${arr[left]} 和当前最大 arr[${largest}]=${arr[largest]}`);
                    if (arr[left] > arr[largest]) largest = left;
                }
                if (right < n) {
                    snap(14, 'compare', [right, largest], `比较右子节点 arr[${right}]=${arr[right]} 和当前最大 arr[${largest}]=${arr[largest]}`);
                    if (arr[right] > arr[largest]) largest = right;
                }
                if (largest !== i) {
                    [arr[i], arr[largest]] = [arr[largest], arr[i]];
                    snap(17, 'swap', [i, largest], `交换 arr[${i}] 和 arr[${largest}]，维护堆性质`);
                    heapify(n, largest);
                }
            }

            const n = arr.length;
            for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
                snap(3, 'highlight', [i], `构建最大堆：对节点 ${i} 进行堆化`);
                heapify(n, i);
            }
            snap(4, 'highlight', [], '最大堆构建完成，开始排序');
            for (let i = n - 1; i > 0; i--) {
                [arr[0], arr[i]] = [arr[i], arr[0]];
                snap(5, 'swap', [0, i], `将堆顶 ${arr[i]} 与末尾 ${arr[0]} 交换`);
                sorted.add(i);
                snap(6, 'highlight', [0], `arr[${i}]=${arr[i]} 已排序就位，对剩余 ${i} 个元素从堆顶向下调整`);
                heapify(i, 0);
            }
            return finish(8, '堆排序完成！时间复杂度 O(n log n)');
        }
    };

    // 供 vizView 汇总为右侧代码面板的片段库（key 与注册表一致）
    SortViz.code = CODE;

    window.SortViz = SortViz;
})();
