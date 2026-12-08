/* ========================================
   settingsView.js - 设置与存档视图
   板块内容：
   ① 自动存档：开关 + 状态 + 立即快照 / 恢复 / 下载（自动存档随数据变化防抖更新，
      另有 60s 定时兜底与页面关闭前强制快照）
   ② 启动恢复：上次浏览位置 / 代码评判草稿 / AI 对话 / 知识检索位置 四项开关
   ③ 手动存档：最多 10 份命名存档，支持保存 / 恢复 / 覆盖更新 / 重命名 /
      下载 JSON / 导入 JSON（恢复通过写回 localStorage 后刷新实现）
   ④ 数据概览：各模块数据占用一览
   ⑤ 危险区：清空全部数据
   依赖：Archive、Storage、DOM、APP_CONSTANTS
   ======================================== */

const SettingsView = (() => {
  'use strict';

  /* ---------------- 渲染 ---------------- */

  function render() {
    const container = DOM.$('#settings-container');
    if (!container) return;

    const s = Archive.getSettings();
    const auto = Archive.getAutoSnapshot();
    const slots = Archive.listSlots();

    container.innerHTML = `
      ${renderAutoCard(s, auto)}
      ${renderRestoreCard(s)}
      ${renderSlotsCard(slots)}
      ${renderDangerCard()}
    `;
  }

  function renderAutoCard(s, auto) {
    const lastTime = auto && auto.savedAt ? Archive.formatTime(auto.savedAt) : '暂无';
    const size = auto ? Archive.sizeOf(auto) : '-';
    const summary = auto && !Archive.isEmpty(auto)
      ? renderSummary(auto)
      : '<span class="text-muted text-sm">暂无内容</span>';
    const backup = Archive.getBeforeRestore();

    return `
      <div class="card set-card">
        <div class="set-card-head">
          <h3>💾 自动存档</h3>
          <label class="set-switch">
            <input type="checkbox" aria-label="自动存档" ${s.autoArchive ? 'checked' : ''}
                   onchange="SettingsView.toggleSetting('autoArchive', this.checked)">
            <span class="set-slider-ui"></span>
            <span class="set-switch-text">${s.autoArchive ? '已开启' : '已关闭'}</span>
          </label>
        </div>
        <p class="text-sm text-muted set-desc">
          学习数据（教学进度、错题本、测验历史、收藏、代码草稿、对话记录、可视化状态等）发生变化时自动生成快照；
          另有定时兜底与页面关闭前强制保存。若数据被误清，打开页面时会主动询问是否从自动存档恢复。
        </p>
        <div class="set-row">
          <span class="set-label">上次快照：</span><b>${lastTime}</b>
          <span class="set-label" style="margin-left:16px">大小：</span><b>${size}</b>
        </div>
        <div class="set-chips">${summary}</div>
        <div class="set-actions">
          <button class="btn btn-primary btn-sm" onclick="SettingsView.saveSnapshotNow()">立即保存快照</button>
          <button class="btn btn-outline btn-sm" onclick="SettingsView.restoreAuto()">从自动存档恢复</button>
          <button class="btn btn-outline btn-sm" onclick="SettingsView.downloadAuto()">导出当前状态</button>
          ${backup ? '<button class="btn btn-outline btn-sm" onclick="SettingsView.restoreBackup()">撤销上次恢复</button>' : ''}
        </div>
      </div>
    `;
  }

  function renderRestoreCard(s) {
    const items = [
      { key: 'restoreRoute', icon: '🧭', title: '恢复上次浏览位置', desc: '打开页面自动回到上次所在板块（含知识点位置）' },
      { key: 'restoreJudge', icon: '💻', title: '恢复代码评判草稿', desc: '保留上次编辑器中的代码与所选题目' },
      { key: 'restoreChat', icon: '🤖', title: '恢复 AI 对话记录', desc: '重新打开时显示历史对话（最多 100 条）' },
      { key: 'restoreKnowledge', icon: '📖', title: '恢复知识检索位置', desc: '回到上次阅读的知识点' },
    ];
    return `
      <div class="card set-card">
        <div class="set-card-head">
          <h3>🔄 打开时恢复</h3>
          <span class="text-sm text-muted">下列状态将在下次打开页面时自动还原</span>
        </div>
        <div class="set-restore-list">
          ${items.map(it => `
            <div class="set-restore-item">
              <div class="set-restore-info">
                <b>${it.icon} ${it.title}</b>
                <p class="text-sm text-muted">${it.desc}</p>
              </div>
              <label class="set-switch">
                <input type="checkbox" aria-label="${it.title}" ${s[it.key] ? 'checked' : ''}
                       onchange="SettingsView.toggleSetting('${it.key}', this.checked)">
                <span class="set-slider-ui"></span>
              </label>
            </div>`).join('')}
        </div>
      </div>
    `;
  }

  function renderSummary(snapshot) {
    return Archive.summarize(snapshot)
      .map(i => `<span class="set-chip">${i.icon} ${i.label} · ${DOM.escapeHtml(i.detail)}</span>`).join('');
  }

  function renderSlotsCard(slots) {
    const listHtml = slots.length === 0
      ? '<div class="set-empty">还没有手动存档。完成一阶段复习后存一份，随时可以回到这个状态。</div>'
      : slots.map(slot => {
          const summary = renderSummary(slot.data);
          return `
            <div class="set-slot">
              <div class="set-slot-main">
                <div class="set-slot-title">
                  <b>📦 ${DOM.escapeHtml(slot.name)}</b>
                  <span class="text-sm text-muted">${Archive.formatTime(slot.savedAt)} · ${Archive.sizeOf(slot.data)}</span>
                </div>
                <div class="set-chips">${summary || '<span class="text-muted text-sm">空存档</span>'}</div>
              </div>
              <div class="set-slot-actions">
                <button class="btn btn-primary btn-sm" onclick="SettingsView.restoreSlot('${slot.id}')">恢复</button>
                <button class="btn btn-outline btn-sm" onclick="SettingsView.overwriteSlot('${slot.id}')">覆盖更新</button>
                <button class="btn btn-outline btn-sm" onclick="SettingsView.renameSlot('${slot.id}')">重命名</button>
                <button class="btn btn-outline btn-sm" onclick="SettingsView.downloadSlot('${slot.id}')">下载</button>
                <button class="btn btn-outline btn-sm" style="color:var(--accent-danger)" onclick="SettingsView.deleteSlot('${slot.id}')">删除</button>
              </div>
            </div>`;
        }).join('');

    return `
      <div class="card set-card">
        <div class="set-card-head">
          <h3>🗂 手动存档（${slots.length}/${Archive.getSettings().maxSlots}）</h3>
        </div>
        <p class="text-sm text-muted set-desc">
          恢复前会备份当前状态，可用「撤销上次恢复」找回。存满后可覆盖指定存档，或删除一份再新建。
        </p>
        <div class="set-save-row">
          <input type="text" id="set-slot-name" class="set-input" maxlength="30"
                 placeholder="存档名称（留空自动按时间命名）">
          <button class="btn btn-primary" onclick="SettingsView.saveNamedSlot()">📦 保存当前状态</button>
        </div>
        <div class="set-slot-list">${listHtml}</div>
        <div class="set-import">
          <h4>📥 导入存档文件</h4>
          <p class="text-sm text-muted">选择本平台导出的 JSON 存档（自动存档或手动存档均可），导入后立即恢复。</p>
          <input type="file" id="set-import-file" accept=".json,application/json"
                 onchange="SettingsView.importFile(this)">
        </div>
      </div>
    `;
  }

  function renderDangerCard() {
    return `
      <div class="card set-card set-danger">
        <div class="set-card-head"><h3>⚠️ 危险区</h3></div>
        <p class="text-sm text-muted">清空后将删除本浏览器的全部学习数据（含存档），不可恢复。</p>
        <button class="btn btn-danger" onclick="SettingsView.clearAllData()">🗑 清空全部数据</button>
      </div>
    `;
  }

  /* ---------------- 交互动作 ---------------- */

  function toggleSetting(key, checked) {
    const saved = Archive.saveSettings({ [key]: !!checked });
    DOM.toast(saved ? '设置已保存' : '设置保存失败', saved ? 'success' : 'error');
    // 仅重绘受影响区域：整体重渲染最简单且开销极小
    render();
  }

  function saveSnapshotNow() {
    const saved = Archive.autoSave(true);
    DOM.toast(saved ? '已保存自动快照' : '快照保存失败，请检查浏览器存储空间', saved ? 'success' : 'error');
    render();
  }

  function restoreAuto() {
    const auto = Archive.getAutoSnapshot();
    if (Archive.isEmpty(auto)) {
      DOM.toast('暂无自动存档可恢复', 'warning');
      return;
    }
    if (confirm('恢复自动快照（' + Archive.formatTime(auto.savedAt) + '）？当前状态会先备份。')) {
      Archive.restoreAndReload(auto);
    }
  }

  function restoreBackup() {
    const backup = Archive.getBeforeRestore();
    if (backup && confirm('恢复到上次操作前的状态？')) Archive.restoreAndReload(backup);
  }

  function downloadAuto() {
    // 导出「当前实时状态」而非滞后的上次自动快照：
    // collect() 会先广播 archive:flush，把代码评测编辑器中
    // 防抖未落盘的最新代码一并采集进导出文件
    const snap = Archive.collect();
    if (Archive.isEmpty(snap)) {
      DOM.toast('暂无可导出的数据', 'warning');
      return;
    }
    Archive.exportSnapshot(snap);
    DOM.toast('已导出当前状态（含最新代码草稿）', 'success');
  }

  function saveNamedSlot() {
    const input = DOM.$('#set-slot-name');
    const name = input ? input.value : '';
    if (Archive.listSlots().length >= Archive.getSettings().maxSlots) {
      DOM.toast('存档已满，可覆盖一份存档，或删除一份后再新建', 'warning');
      return;
    }
    const slot = Archive.saveSlot(name);
    if (!slot) { DOM.toast('保存失败，请检查浏览器存储空间', 'error'); return; }
    if (input) input.value = '';
    DOM.toast(`已保存存档「${slot.name}」`, 'success');
    render();
  }

  function restoreSlot(id) {
    const slot = Archive.getSlot(id);
    if (!slot) { DOM.toast('存档不存在', 'error'); return; }
    if (confirm(`恢复存档「${slot.name}」？当前状态会先备份。`)) {
      Archive.restoreAndReload(slot.data);
    }
  }

  function overwriteSlot(id) {
    const slot = Archive.overwriteSlot(id);
    if (slot) {
      DOM.toast(`已覆盖更新「${slot.name}」`, 'success');
      render();
    } else DOM.toast('存档更新失败', 'error');
  }

  function renameSlot(id) {
    const slot = Archive.getSlot(id);
    if (!slot) return;
    const name = prompt('新的存档名称：', slot.name);
    if (name === null) return;
    if (!name.trim()) { DOM.toast('请输入存档名称', 'warning'); return; }
    if (!Archive.renameSlot(id, name)) { DOM.toast('存档重命名失败', 'error'); return; }
    render();
  }

  function deleteSlot(id) {
    const slot = Archive.getSlot(id);
    if (!slot) return;
    if (confirm(`删除存档「${slot.name}」？此操作不可恢复。`)) {
      if (!Archive.deleteSlot(id)) { DOM.toast('存档删除失败', 'error'); return; }
      DOM.toast('存档已删除', 'success');
      render();
    }
  }

  function downloadSlot(id) {
    const slot = Archive.getSlot(id);
    if (!slot) { DOM.toast('存档不存在', 'error'); return; }
    Archive.exportSnapshot(slot.data, 'dsa-archive-' + slot.name.replace(/[\\/:*?"<>|\s]+/g, '-') + '.json');
  }

  function importFile(inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      DOM.toast('文件过大（超过 8MB），不是有效的存档文件', 'error');
      inputEl.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = Archive.parseImport(String(reader.result || ''));
      if (!parsed.ok) {
        DOM.toast(parsed.msg, 'error');
        return;
      }
      const snap = parsed.snapshot;
      const when = snap.savedAt ? Archive.formatTime(snap.savedAt) : '未知时间';
      const skipNote = parsed.skipped > 0 ? `\n（${parsed.skipped} 项无法识别或格式非法的数据将被忽略）` : '';
      if (confirm(`导入存档（保存于 ${when}）并立即恢复？当前状态会先备份。${skipNote}`)) {
        Archive.restoreAndReload(snap);
      }
    };
    reader.onerror = () => DOM.toast('文件读取失败', 'error');
    reader.readAsText(file, 'utf-8');
    // 允许重复选择同一文件
    inputEl.value = '';
  }

  function clearAllData() {
    if (!confirm('确定清空全部学习数据（含存档）吗？此操作不可恢复！')) return;
    if (!confirm('再次确认：真的要清空吗？建议先在上方保存或下载一份存档。')) return;
    Archive.clearAllAndReload();
  }

  return {
    render,
    toggleSetting,
    saveSnapshotNow,
    restoreAuto,
    restoreBackup,
    downloadAuto,
    saveNamedSlot,
    restoreSlot,
    overwriteSlot,
    renameSlot,
    deleteSlot,
    downloadSlot,
    importFile,
    clearAllData,
  };
})();

window.SettingsView = SettingsView;

// 注册路由
if (typeof Router !== 'undefined' && Router.register) {
  Router.register(APP_CONSTANTS.ROUTES.SETTINGS, () => {
    SettingsView.render();
  });
}
