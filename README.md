# 📊 DSA Review — 数据结构与算法交互复习平台

一个无需构建的数据结构与算法复习网站，基于王贝贝老师《数据结构与算法》课程（2025 秋季）整理。包含 10 章知识点、20 门交互课程、40 种算法动画、21 道在线评测编程题和 150 道自测题。

> 无需安装任何依赖，双击 `index.html` 即可使用。

---

## ✨ 功能总览

| 模块 | 内容 |
|------|------|
| 📖 知识检索 | 10 章 80 个知识点，逐节详述 + 复杂度徽章 + C++ 代码；倒排索引全文搜索；每章末一键跳转章节测验 |
| 🎓 交互教学 | 20 门分步课程（136 步），支持答题解锁、代码逐行阅读、键盘翻页和进度恢复 |
| 📈 算法可视化 | 40 种 Canvas 演示，涵盖排序、线性表、树、图、查找、广义表和动态规划。支持播放、单步、调速、保存步骤位置。多数算法可自定义输入，循环队列与拓扑排序通过滑杆调整演示规模 |
| 💻 代码评判 | 21 道 C++17 编程题，使用 Piston 和 Godbolt 在线执行，提交后并行比对用例。模板库提供 55 个模板，支持搜索、复制和载入 |
| 📝 练习测验 | 150 道独立单选题，支持章节与综合抽题、难度筛选、按题计时、答案与解析回顾 |
| 📕 错题本 | 收藏答错或未作答的题，支持逐题重做、按筛选重练和 JSON 导入导出 |
| 🤖 AI 助教 | 37 条课程知识规则，支持关键词问答、相关话题、对话保存和清空 |
| 🔗 拓展资源 | 17 条学习资源，支持按类别浏览和收藏 |
| ⚙️ 设置与存档 | 自动快照、最多 10 份手动存档、JSON 导入导出、撤销上次恢复和清空数据 |

---

## 🚀 快速开始

```bash
# 方式一：直接打开
双击 index.html

# 方式二：本地服务器（推荐）
cd dsa-review
python -m http.server 8000    # 或 npx http-server -p 8000
# 浏览器访问 http://localhost:8000
```

详细使用说明见 [QUICKSTART.md](QUICKSTART.md)。

浏览、答题、动画、写代码和使用模板可在本地进行。运行和提交代码需要联网。CodeMirror 未能加载时，代码评判仍可用普通文本编辑器编写代码。拓展资源中的外部页面需要联网打开。

## 📝 自测题库

10 章各 15 题，共 150 题。所有题干都可独立作答。

| 难度 | 判断依据 | 建议时间 |
|------|----------|----------|
| 简单（58 题） | 理解一个概念或完成一步操作 | 30 至 45 秒 |
| 中等（62 题） | 按规则追踪几步或完成一次推算 | 60 至 90 秒 |
| 困难（30 题） | 多步推理、比较多种方案或检查边界条件 | 120 至 180 秒 |

限时等于抽中题目的建议秒数之和。整卷共用倒计时，时间到自动交卷。做错或未作答的题可在错题本中重练。

升级题库后，历史成绩和仍有对应题目的错题次数继续保留。旧的选项编号可能已改变，重新答错后才会标记上次选择。已下架题目的记录会在错题本底部单独显示。

---

## 📁 项目结构

```
dsa-review/
├── index.html                    # 单页应用入口（SPA，hash 路由）
├── css/
│   ├── main.css                  # 主题变量 + 全局样式（亮/暗主题）
│   ├── layout.css                # 布局（侧边栏 + 主区域）
│   ├── components.css            # 通用组件 + 教学/可视化新增样式
│   ├── judge.css                 # 代码评判样式
│   └── mistakes.css              # 错题本样式
├── js/
│   ├── app.js                    # 应用入口 + 全局搜索/快捷键
│   ├── store.js                  # 发布-订阅状态管理
│   ├── core/
│   │   ├── router.js             # hash 路由（支持 #/quiz/chX 带参跳转）
│   │   ├── eventBus.js           # 事件总线
│   │   └── storage.js            # localStorage 封装
│   ├── utils/
│   │   ├── dom.js                # DOM 工具（$、create、toast、codeBlock…）
│   │   └── constants.js          # 路由/存储键/常量
│   └── modules/
│       ├── knowledge/            # 知识检索（searchEngine 倒排索引）
│       ├── teaching/            # 交互教学（20 门课程及代码走读）
│       ├── visualization/       # 算法可视化（40 种演示）
│       │   └── algorithms/courseViz.js  # 教学配套算法合集（顺序表/队列/表达式/
│       │                                  #   汉诺塔/遍历/堆/哈夫曼/AVL/散列/
│       │                                  #   拓扑/DP填表/B树/正交链表 + 渲染器）
│       ├── codeJudge/            # 代码评判（CodeMirror + 双引擎执行器 + 并行评测）
│       ├── quiz/                 # 练习测验（出题/评分/视图）
│       ├── mistakes/             # 错题本（数据层 + 视图）
│       ├── aiChat/               # AI 助教（规则引擎 + 聊天视图）
│       └── resources/            # 拓展资源
├── data/
│   ├── chapters.js               # 10 章章节树（80 个小节）
│   ├── knowledge.js              # 80 条知识点详情（与章节树一一对应）
│   ├── questions.js             # 150 道测验题
│   ├── codeExamples.js           # 代码示例 + 21 道评测题
│   └── resources.js             # 17 条拓展资源
└── tools/                        # 开发者工具（需 Node.js）
    ├── validate-knowledge.js     # 校验章节树与知识点一一对应
    ├── validate-questions.js    # 校验题库结构、答案索引和建议用时
    ├── verify-viz-codelines.js  # 校验动画与旁边代码的行号联动
    └── verify-judge-tests.js     # 用参考解 + Godbolt 真实编译验证题库用例
```

---

## ⚙️ 代码执行引擎（双通道自动回退）

代码评判的在线编译按以下顺序尝试，对用户透明：

1. **Piston API**（emkc.org）。遇到未授权或服务不可用时自动回退
2. **Godbolt（Compiler Explorer）公共执行 API**——GCC 12.2 / C++17，免费无需注册

运行或提交时，所选代码和对应测试输入会发送给在线执行服务。两个通道都不可达时会提示服务错误。评测按预期输出比对，忽略行尾空格和首尾空白。

---

## 💾 数据保存与重置

复习进度和草稿保存在当前浏览器的 `localStorage`。同一浏览器中，用本地文件打开与用服务器地址打开会分别存储：

| 键 | 内容 |
|----|------|
| `dsa-theme` | 亮/暗主题偏好 |
| `dsa-sidebar` | 侧边栏折叠状态 |
| `dsa-lesson-progress-v1` | 交互教学：每门课学到第几步、完成状态、未掌握步骤 |
| `dsa-quiz-history` | 测验历史（最近 50 次） |
| `dsa-mistake-book` | 错题本记录 |
| `dsa-mistake-custom-questions` | 手动导入的自定义题目 |
| `dsa-bookmarks` | 收藏的拓展资源 |
| `dsa-last-route` | 上次浏览位置（板块 + 参数） |
| `dsa-judge-state` | 代码评判草稿（编辑器代码 + 当前题目） |
| `dsa-chat-history` | AI 助教对话记录（最多 100 条） |
| `dsa-knowledge-pos` | 知识检索上次阅读的知识点 |
| `dsa-viz-state` | 可视化算法、输入和播放步骤 |
| `dsa-archive-auto` | 自动存档快照（上述数据的定期合集） |
| `dsa-archive-before-restore` | 恢复前保存的状态，可用于撤销恢复 |
| `dsa-archive-slots` | 手动存档槽位列表（默认最多 10 份） |
| `dsa-settings` | 设置板块偏好（自动存档/恢复项开关） |

开启自动存档后，通常在学习数据停止变化约 1.5 秒时保存，另外每 60 秒及离开页面时尝试保存。完整快照会恢复保存时的学习数据。旧格式或有无效项目的导入文件，只覆盖其中能识别且通过校验的项目。每次恢复前会先保留当前状态，可在「设置与存档」撤销。

**重置方法**（任选其一）：
- 「⚙️ 设置与存档」→ 危险区 → 清空全部数据（建议先保存/下载一份存档）
- 模块内重置：错题本「🗑 清空」、AI 助教清空聊天
- 控制台（F12）执行 `localStorage.clear()` 后刷新 —— 清除全部数据
- 只清进度：删除对应键，如 `localStorage.removeItem('dsa-lesson-progress-v1')`

---

## 🔧 自定义与扩展

题库、知识点和资源数据位于 `data/`。课程步骤位于 `js/modules/teaching/lessons-data-*.js`。修改后刷新网页即可查看。

```js
// data/knowledge.js —— 添加知识点（id 须与 chapters.js 的章节小节对应）
'chX-Y': {
  title: '标题',
  content: '<h3>HTML 内容</h3>',
  code: 'C++ 代码',
  complexity: { time: 'O(n)', space: 'O(1)' },
  related: ['chX-Z']
}

// data/questions.js —— 使用尚未分配的编号新增测验题
{ id: 'ch1-27', chapter: 'ch1', difficulty: 'easy', seconds: 45,
  type: 'choice', question: '完整题干',
  options: ['A', 'B', 'C', 'D'], answer: 0, explanation: '解题过程' }

// data/codeExamples.js —— 添加评测题
{ id: 'xxx', title: '题名', description: '题面', difficulty: '...', category: '...',
  template: 'C++ 模板代码', testCases: [{ stdin: '...', expected: '...' }] }
```

**修改后请运行校验工具**：

```bash
node tools/validate-knowledge.js     # 章节树 ⇆ 知识点 一一对应
node tools/validate-questions.js     # 题库结构/答案索引/难度分布
node tools/verify-viz-codelines.js   # 动画代码行号
node tools/verify-judge-tests.js     # 需联网：参考解真实编译验证全部测试用例
```

---

## 🎓 课程对应

基于《数据结构与算法（王贝贝，2025 秋季）》课件整理：

| 课件 | 网站章节 |
|------|----------|
| 第1章 绪论 / 第2章 线性表 / 第3章 栈和队列 / 第4章 数组、串与广义表 / 第5章 树与二叉树 | 网站第 1~5 章（同名） |
| 第6章 集合与字典（并查集、散列） | 网站第 7 章查找（7.7 散列、7.8 并查集） |
| 第7章 搜索结构（BST、AVL） | 网站第 7 章查找（7.1~7.5） |
| 第8章 图 / 第9章 排序 | 网站第 6 章图 / 第 8 章排序 |
| 第10章 多级索引结构（B/B+ 树） | 网站第 7 章（7.6） |
| 算法部分：分治策略 / 动态规划 | 网站第 9 章 / 第 10 章 |

> 章节编号沿用项目既有的教材式编排，与课件章节号不完全一致，但内容一一对应。

---

## 🧪 浏览器兼容

✅ Chrome 90+ / Edge 90+ / Firefox 88+ / Safari 14+
❌ 不支持 IE（依赖 ES6+）

---

## 🤝 参与贡献

1. Fork / 克隆仓库
2. 修改数据文件或模块（无需构建，保持原生 JS 全局命名空间风格）
3. 运行对应的 `tools/` 校验脚本，检查修改的数据和功能
4. 提交 PR，附上改动说明与自测结果

## 📄 许可证

[MIT](LICENSE)（学习资料内容基于课程课件整理，仅供学习交流使用）

---

**如果这个项目对你的复习有帮助，欢迎点亮 Star ⭐**
