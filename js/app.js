/* FolderFlow — js/app.js (v1.5.1)
- Đồng bộ 100% index.html v1.5.1 & css/style.css v1.5.1
 */
(function () {
  // =====================================
  // 0. CHUYỂN CHẾ ĐỘ (HEADER TABS — 3 TAB)
  // =====================================
  var viewAudit = document.getElementById('view-audit');
  var viewTemplates = document.getElementById('view-templates');
  var viewSandbox = document.getElementById('view-sandbox');
  var headerFileName = document.getElementById('header-file-name');
  var headerFileIcon = document.getElementById('header-file-icon');
  var modePills = document.querySelectorAll('.mode-pill');

  function switchMode(mode) {
    modePills.forEach(function (p) {
      var isActive = p.getAttribute('data-mode') === mode;
      if (isActive) {
        p.classList.add('bg-surface-container-lowest', 'text-on-surface', 'border', 'border-outline-variant');
        p.classList.remove('text-on-surface-variant');
        p.setAttribute('aria-current', 'page');
      } else {
        p.classList.remove('bg-surface-container-lowest', 'text-on-surface', 'border', 'border-outline-variant');
        p.classList.add('text-on-surface-variant');
        p.removeAttribute('aria-current');
      }
    });

    if (viewAudit) viewAudit.setAttribute('hidden', '');
    if (viewTemplates) viewTemplates.setAttribute('hidden', '');
    if (viewSandbox) viewSandbox.setAttribute('hidden', '');

    if (mode === 'templates') {
      if (viewTemplates) viewTemplates.removeAttribute('hidden');
      if (headerFileName) headerFileName.textContent = 'naming_presets.json';
      if (headerFileIcon) headerFileIcon.textContent = 'style';
    } else if (mode === 'sandbox') {
      if (viewSandbox) viewSandbox.removeAttribute('hidden');
      if (headerFileName) headerFileName.textContent = 'sandbox_draft.json';
      if (headerFileIcon) headerFileIcon.textContent = 'edit_note';
    } else {
      if (viewAudit) viewAudit.removeAttribute('hidden');
      if (headerFileName) {
        headerFileName.textContent = uploadedFiles.length > 0
          ? uploadedFiles[uploadedFiles.length - 1].name
          : 'drive_snapshot.json';
      }
      if (headerFileIcon) headerFileIcon.textContent = 'description';
    }
  }

  modePills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      switchMode(pill.getAttribute('data-mode'));
    });
  });

  // =====================================
  // 1. QUẢN LÝ FILE .JSON TRÊN RAM + TIỆN ÍCH CHUNG
  // =====================================
  var uploadedFiles = [];
  var headerUploadInput = document.getElementById('json-upload-input');
  var panelUploadInput = document.getElementById('json-file-input');
  var uploadListEl = document.getElementById('uploaded-file-list');
  var uploadSpinnerEl = document.getElementById('upload-spinner');

  function formatBytes1024(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    var k = 1024;
    var sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
    return (bytes / Math.pow(k, i)).toFixed(i > 1 ? 2 : 0) + ' ' + sizes[i];
  }

  function safeFormatBytes(bytes) {
    return (window.FolderFlowAnalyzer && typeof window.FolderFlowAnalyzer.formatBytes1024 === 'function')
      ? window.FolderFlowAnalyzer.formatBytes1024(bytes)
      : formatBytes1024(bytes);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function copyToClipboard(text, btn, labelEl, okLabel) {
    var origLabel = labelEl ? labelEl.textContent : '';

    function done(ok) {
      if (!labelEl) return;
      labelEl.textContent = ok ? okLabel : 'Không copy tự động được';
      if (btn && btn._copyTimer) clearTimeout(btn._copyTimer);
      if (btn) {
        btn._copyTimer = setTimeout(function () {
          labelEl.textContent = origLabel;
        }, 1800);
      }
    }

    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = String(text == null ? '' : text);
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      ta.remove();
      done(ok);
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(String(text == null ? '' : text)).then(
        function () { done(true); },
        fallbackCopy
      );
    } else {
      fallbackCopy();
    }
  }

  function renderUploadedFiles() {
    if (!uploadListEl) return;
    uploadListEl.innerHTML = uploadedFiles.map(function (f) {
      return '<li class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-surface-container-low border border-outline-variant">' +
        '<span class="truncate">' + escapeHtml(f.name) + '</span>' +
        '<span class="shrink-0 opacity-75">' + formatBytes1024(f.size) + '</span>' +
        '</li>';
    }).join('');
  }

  function updateDashboardMetrics(m) {
    var totalEl = document.getElementById('metric-total-items');
    var splitEl = document.getElementById('metric-items-split');
    var sizeEl = document.getElementById('metric-total-size');
    var statusEl = document.getElementById('health-status-label');

    if (totalEl) totalEl.textContent = String(m.totalItems);
    if (splitEl) splitEl.textContent = m.totalFolders + ' folder · ' + m.totalFiles + ' file';
    if (sizeEl) sizeEl.textContent = m.totalSizeText;
    if (rootMetricEl) rootMetricEl.textContent = String(m.rootFiles);
    if (namingMetricEl) namingMetricEl.textContent = String(m.namingErrors);

    var overEl = document.getElementById('metric-overloaded');
    var dupEl = document.getElementById('metric-duplicates');
    if (overEl) overEl.textContent = String(m.overloaded);
    if (dupEl) dupEl.textContent = String(m.duplicates);

    if (scoreValEl) scoreValEl.textContent = String(m.score);
    if (scoreBarEl) scoreBarEl.style.width = m.score + '%';
    if (statusEl) {
      statusEl.textContent = m.score >= 80 ? 'Tốt' : (m.score >= 55 ? 'Cần dọn dẹp' : 'Nghiêm trọng');
    }
  }

  var STORAGE_PREFS_KEY = 'folderflow_audit_prefs_v1';
  var lastRawJson = null;
  var currentAnalyzedResult = null;
  var currentFilter = 'all'; // 'all' | 'issues' | 'root-file' | 'naming' | 'overloaded' | 'duplicate'
  var selectedItemId = null;
  var currentViewMode = 'list'; // 'list' | 'tree'
  var searchQuery = '';
  var selectedDepthFilter = null; // null hoặc số 0..10
  var treeSelectedPath = []; // mảng đường dẫn folder đang mở theo từng cột [C1, C2, ...]
  var treeColOffsets = {}; // lưu vị trí cuộn 5 mục cho từng cột
  var treeShowAllInCol = {}; // lưu trạng thái "Hiện tất cả" cho từng cột
  var isSearchComposing = false;

  function normalizeVN(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function sendFoldersToSandbox(allItems) {
    if (!tbody) return;
    var folders = (allItems || []).filter(function (it) {
      return it.type === 'folder' && it.depth >= 1 && it.depth <= 3;
    });
    if (!folders.length) {
      alert('Không tìm thấy thư mục nào để chuyển sang Bảng thử nghiệm.');
      return;
    }
    var limited = folders.slice(0, 60); // giữ gọn 60 folder đầu cấp 1–3 để Sandbox mượt
    tbody.innerHTML = limited.map(function (f) {
      var indent = Math.max(0, Math.min(2, f.depth - 1));
      var note = f.childCount ? ('Chứa ' + f.childCount + ' mục trực tiếp (C' + f.depth + ')') : ('Cấp ' + f.depth);
      return createRowHtml(f.name, note, 'Team', indent);
    }).join('');
    saveDraft();
    switchMode('sandbox');
    showToast('Đã chép ' + limited.length + ' thư mục (cấp 1–3) từ Phân tích Drive sang Bảng thử nghiệm.');
  }

  var auditPrefs = { ignoreRootCheck: false, pinnedRootPaths: {} };
  try {
    var savedPrefs = JSON.parse(window.localStorage.getItem(STORAGE_PREFS_KEY) || '{}');
    if (savedPrefs && typeof savedPrefs === 'object') {
      auditPrefs.ignoreRootCheck = !!savedPrefs.ignoreRootCheck;
      auditPrefs.pinnedRootPaths = savedPrefs.pinnedRootPaths && typeof savedPrefs.pinnedRootPaths === 'object' ? savedPrefs.pinnedRootPaths : {};
    }
  } catch (e) {}

  function saveAuditPrefs() {
    try {
      window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(auditPrefs));
    } catch (e) {}
  }

  function rerunAnalysis(keepSelectedId) {
    if (!lastRawJson || !window.FolderFlowAnalyzer) return;
    var result = window.FolderFlowAnalyzer.analyze(lastRawJson, auditPrefs);
    updateDashboardMetrics(result.metrics);
    renderAnalyzedTree(result, keepSelectedId);
  }

  function refreshInspectorIfOpen() {
    if (!currentAnalyzedResult || !selectedItemId) return;
    var items = currentAnalyzedResult.items || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === selectedItemId) {
        renderInspector(items[i]);
        break;
      }
    }
  }

  function filterAnalyzedItems(items, mode) {
    if (mode === 'issues') return items.filter(function (it) { return it.errors.length > 0; });
    if (mode === 'root-file') return items.filter(function (it) { return it.type !== 'folder' && it.depth === 1; });
    if (mode === 'naming') {
      return items.filter(function (it) {
        return it.flags ? (it.flags.badName || it.flags.format) : it.errors.some(function (e) { return String(e).indexOf('từ khóa') !== -1 || String(e).indexOf('gạch dưới') !== -1; });
      });
    }
    if (mode === 'overloaded') {
      return items.filter(function (it) {
        return it.flags ? it.flags.overloaded : it.errors.some(function (e) { return String(e).indexOf('quá tải') !== -1; });
      });
    }
    if (mode === 'duplicate') {
      return items.filter(function (it) {
        return it.flags ? it.flags.duplicate : it.errors.some(function (e) { return String(e).indexOf('trùng') !== -1; });
      });
    }
    return items;
  }

  function bindMetricCardFilters() {
    var map = [
      ['metric-root-files', 'root-file'],
      ['metric-naming-errors', 'naming'],
      ['metric-overloaded', 'overloaded'],
      ['metric-duplicates', 'duplicate']
    ];
    map.forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      var card = el ? el.closest('article') : null;
      if (!card || card.dataset.filterBound) return;
      card.dataset.filterBound = '1';
      card.classList.add('cursor-pointer', 'hover:border-primary', 'transition-colors');
      card.title = 'Bấm để lọc danh sách này';
      card.addEventListener('click', function () {
        if (!currentAnalyzedResult) return;
        currentFilter = pair[1];
        renderAnalyzedTree(currentAnalyzedResult, selectedItemId);
      });
    });
  }

  function renderInspector(it) {
    if (!inspectorEl || !it) return;
    selectedItemId = it.id;

    var flags = it.flags || {};
    var checks = [
      {
        label: 'Vị trí cấp 1',
        desc: it.pinnedRoot ? 'Đã ghim giữ ở cấp 1' : (auditPrefs.ignoreRootCheck ? 'Đang tắt kiểm tra cấp 1' : (flags.rootFile ? 'File lẻ nằm trần ở cấp 1' : 'Đạt')),
        level: flags.rootFile ? 'error' : 'ok'
      },
      {
        label: 'Tên mặc định / rác',
        desc: flags.badName ? 'Chứa từ khóa mặc định hoặc rác ("không có tiêu đề", "_final", "(1)"...)' : 'Đạt',
        level: flags.badName ? 'error' : 'ok'
      },
      {
        label: 'Định dạng đặt tên',
        desc: flags.format ? 'Lạm dụng dấu "_" — nên đổi sang khoảng trắng' : 'Đạt',
        level: flags.format ? 'warn' : 'ok'
      },
      {
        label: 'Trùng dung lượng',
        desc: flags.duplicate ? ('Trùng ' + safeFormatBytes(it.size) + ' với ' + (it.dupMatches ? it.dupMatches.length : 1) + ' tệp khác') : 'Đạt',
        level: flags.duplicate ? 'warn' : 'ok'
      },
      {
        label: 'Thư mục quá tải',
        desc: flags.overloaded ? (it.childCount + ' mục trực tiếp (> 400), nên chia nhỏ') : 'Đạt',
        level: flags.overloaded ? 'warn' : 'ok'
      }
    ];

    var lampsHtml = checks.map(function (c) {
      var dot = c.level === 'error' ? 'bg-error-dot' : (c.level === 'warn' ? 'bg-warning-dot' : 'bg-success-dot');
      var box = c.level === 'error'
        ? 'bg-error-tint border-error-container text-on-error-container'
        : (c.level === 'warn' ? 'bg-surface-container-low border-warning-dot/40 text-on-surface' : 'bg-surface-container-low border-outline-variant text-on-surface-variant');
      return '<li class="flex items-start gap-2 p-2 rounded border ' + box + '">' +
        '<span class="w-2.5 h-2.5 rounded-full ' + dot + ' mt-1 shrink-0" aria-hidden="true"></span>' +
        '<div class="min-w-0">' +
          '<div class="text-xs font-medium text-on-surface">' + escapeHtml(c.label) + '</div>' +
          '<div class="text-xs opacity-85 break-words">' + escapeHtml(c.desc) + '</div>' +
        '</div>' +
      '</li>';
    }).join('');

    // Bước tiếp theo nên làm
    var nextSteps = [];
    if (flags.rootFile) {
      nextSteps.push('Di chuyển vào thư mục nhóm tương ứng, hoặc bấm <strong>Giữ ở cấp 1</strong> nếu cố tình để ngoài.');
    }
    if (flags.badName) {
      nextSteps.push('Đổi tên theo chuẩn <code>DD MM YYYY [Tag] Tên</code> (tùy chỉnh ở tab <strong>Mẫu sẵn</strong>).');
    }
    if (flags.format) {
      nextSteps.push('Thay dấu gạch dưới <code>_</code> nối dài bằng khoảng trắng.');
    }
    if (flags.duplicate && it.dupMatches && it.dupMatches.length) {
      var dupList = it.dupMatches.map(function (d) {
        return '<li class="font-mono text-xs break-all">• ' + escapeHtml(d.path) + '</li>';
      }).join('');
      nextSteps.push(
        'Kiểm tra các file trùng dung lượng bên dưới, giữ 1 bản gốc và cân nhắc xóa bản đuôi <code>(1)</code>:' +
        '<ul class="mt-1 space-y-0.5 text-on-surface-variant">' + dupList + '</ul>'
      );
    }
    if (flags.overloaded) {
      nextSteps.push('Tách nhỏ thư mục theo năm/dự án/ngày chụp (giới hạn khuyến nghị ≤ 400 mục/thư mục).');
    }

    var nextStepHtml = nextSteps.length
      ? '<div class="flex flex-col gap-1.5 mt-3 pt-3 border-t border-outline-variant">' +
          '<h3 class="font-title text-title-sm text-on-surface">Bước tiếp theo nên làm</h3>' +
          '<ul class="flex flex-col gap-1.5 text-xs text-on-surface">' +
            nextSteps.map(function (s) { return '<li class="p-2 rounded bg-surface-container-low border border-outline-variant leading-relaxed">' + s + '</li>'; }).join('') +
          '</ul>' +
        '</div>'
      : '';

    var pinBtnHtml = (it.type !== 'folder' && it.depth === 1)
      ? '<button id="btn-toggle-pin-root" type="button" class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary">' +
          '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">push_pin</span>' +
          '<span>' + (it.pinnedRoot ? 'Bỏ ghim cấp 1' : 'Giữ ở cấp 1 (Bỏ qua lỗi)') + '</span>' +
        '</button>'
      : '';

    var suggestedName = window.FolderFlowNaming
      ? window.FolderFlowNaming.suggestName(it.name, it.type === 'folder')
      : it.name;
    var renameBoxHtml =
      '<div class="flex flex-col gap-1.5 mt-3 pt-3 border-t border-outline-variant">' +
        '<h3 class="font-title text-title-sm text-on-surface">Gợi ý tên mới (Naming Builder)</h3>' +
        '<input id="inspector-suggested-name" type="text" aria-label="Tên mới gợi ý" value="' + escapeHtml(suggestedName) + '" class="w-full px-2 py-1.5 rounded border border-outline-variant bg-surface-container-low font-mono text-xs text-on-surface focus:outline-none focus:border-primary" />' +
        '<button id="btn-copy-suggested" type="button" class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary">' +
          '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">drive_file_rename_outline</span>' +
          '<span>Copy tên mới</span>' +
        '</button>' +
      '</div>';

    var driveSearchUrl = 'https://drive.google.com/drive/search?q=' + encodeURIComponent(it.name);

    inspectorEl.innerHTML =
      '<div class="flex flex-col gap-2 pb-3 border-b border-outline-variant">' +
        '<span class="font-mono text-mono-xs text-primary uppercase">' + escapeHtml(it.type) + ' · cấp ' + it.depth + '</span>' +
        '<h2 class="font-headline text-headline-md text-on-surface break-words">' + escapeHtml(it.name) + '</h2>' +
        '<code class="font-mono text-mono-xs bg-surface-container-low p-2 rounded border border-outline-variant break-all">' + escapeHtml(it.path) + '</code>' +
        '<div class="flex flex-col gap-1.5 mt-1">' +
          '<button id="btn-copy-name" type="button" class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm hover:opacity-90">' +
            '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">content_copy</span>' +
            '<span>Copy tên file để tìm</span>' +
          '</button>' +
          '<a href="' + driveSearchUrl + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary">' +
            '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">open_in_new</span>' +
            '<span>Mở tìm trên Google Drive</span>' +
          '</a>' +
          pinBtnHtml +
        '</div>' +
      '</div>' +
      '<div class="flex flex-col gap-2 mt-2">' +
        '<h3 class="font-title text-title-sm text-on-surface">5 tiêu chí kiểm tra (' + (it.errors ? it.errors.length : 0) + ' lưu ý)</h3>' +
        '<ul class="flex flex-col gap-1.5">' + lampsHtml + '</ul>' +
      '</div>' +
      nextStepHtml +
      renameBoxHtml;

    var copyBtn = document.getElementById('btn-copy-name');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyToClipboard(it.name, copyBtn, copyBtn.querySelector('span:last-child'), 'Đã copy tên file!');
      });
    }

    var copyNewBtn = document.getElementById('btn-copy-suggested');
    if (copyNewBtn) {
      copyNewBtn.addEventListener('click', function () {
        var inp = document.getElementById('inspector-suggested-name');
        var val = inp ? inp.value : suggestedName;
        copyToClipboard(val, copyNewBtn, copyNewBtn.querySelector('span:last-child'), 'Đã copy tên mới!');
      });
    }

    var pinBtn = document.getElementById('btn-toggle-pin-root');
    if (pinBtn) {
      pinBtn.addEventListener('click', function () {
        if (auditPrefs.pinnedRootPaths[it.path]) {
          delete auditPrefs.pinnedRootPaths[it.path];
        } else {
          auditPrefs.pinnedRootPaths[it.path] = true;
        }
        saveAuditPrefs();
        rerunAnalysis(it.id);
      });
    }
  }

  function renderAnalyzedTree(result, keepSelectedId) {
    if (!auditTreeEl || !inspectorEl) return;
    currentAnalyzedResult = result;
    bindMetricCardFilters();

    var allItems = (result.items || []).filter(function (it) { return it.depth <= 10; });
    var issueCount = allItems.filter(function (it) { return it.errors.length > 0; }).length;
    var rootFileCount = allItems.filter(function (it) { return it.type !== 'folder' && it.depth === 1; }).length;

    // 1. Giữ cố định thanh công cụ trên cùng để ô tìm kiếm không mất focus / gãy Telex-VNI
    var topBar = auditTreeEl.querySelector('#audit-top-bar');
    var dynamicBody = auditTreeEl.querySelector('#audit-dynamic-body');

    if (!topBar || !dynamicBody) {
      auditTreeEl.innerHTML = '';

      topBar = document.createElement('div');
      topBar.id = 'audit-top-bar';
      topBar.className = 'flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 mb-2 rounded bg-surface-container-low border border-outline-variant text-xs';

      var viewSwitch = document.createElement('div');
      viewSwitch.id = 'audit-view-switch';
      viewSwitch.className = 'inline-flex items-center rounded border border-outline-variant overflow-hidden bg-surface-container-lowest';
      [
        ['list', 'Danh sách'],
        ['tree', 'Sơ đồ nhánh']
      ].forEach(function (v) {
        var vb = document.createElement('button');
        vb.type = 'button';
        vb.setAttribute('data-audit-view', v[0]);
        vb.textContent = v[1];
        vb.addEventListener('click', function () {
          currentViewMode = v[0];
          if (currentAnalyzedResult) renderAnalyzedTree(currentAnalyzedResult, selectedItemId);
        });
        viewSwitch.appendChild(vb);
      });
      topBar.appendChild(viewSwitch);

      var searchWrap = document.createElement('div');
      searchWrap.className = 'flex items-center gap-1.5 flex-1 min-w-[180px]';
      var searchInput = document.createElement('input');
      searchInput.id = 'audit-search-input';
      searchInput.type = 'search';
      searchInput.value = searchQuery;
      searchInput.placeholder = 'Tìm folder hoặc file (không dấu)...';
      searchInput.setAttribute('aria-label', 'Tìm folder hoặc file');
      searchInput.className = 'w-full px-2.5 py-1 rounded bg-surface-container-lowest border border-outline-variant text-xs text-on-surface focus:outline-none focus:border-primary';

      searchInput.addEventListener('compositionstart', function () {
        isSearchComposing = true;
      });
      searchInput.addEventListener('compositionend', function () {
        isSearchComposing = false;
        searchQuery = searchInput.value;
        if (currentAnalyzedResult) renderAnalyzedTree(currentAnalyzedResult, selectedItemId);
      });
      searchInput.addEventListener('input', function (e) {
        if (isSearchComposing || (e && e.isComposing)) return;
        searchQuery = searchInput.value;
        if (currentAnalyzedResult) renderAnalyzedTree(currentAnalyzedResult, selectedItemId);
      });

      searchWrap.appendChild(searchInput);
      topBar.appendChild(searchWrap);

      var sendBtn = document.createElement('button');
      sendBtn.type = 'button';
      sendBtn.className = 'inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary font-label text-xs shrink-0';
      sendBtn.innerHTML = '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">schema</span><span>Đưa khung sang Sandbox</span>';
      sendBtn.addEventListener('click', function () {
        var latestItems = ((currentAnalyzedResult && currentAnalyzedResult.items) || []).filter(function (it) {
          return it.depth <= 10;
        });
        sendFoldersToSandbox(latestItems);
      });
      topBar.appendChild(sendBtn);

      dynamicBody = document.createElement('div');
      dynamicBody.id = 'audit-dynamic-body';

      auditTreeEl.appendChild(topBar);
      auditTreeEl.appendChild(dynamicBody);
    }

    // Đồng bộ trạng thái nút chuyển chế độ xem + giá trị ô tìm kiếm (khi không focus)
    topBar.querySelectorAll('[data-audit-view]').forEach(function (vb) {
      var isAct = vb.getAttribute('data-audit-view') === currentViewMode;
      vb.setAttribute('aria-pressed', String(isAct));
      vb.className = isAct
        ? 'px-2.5 py-1 bg-primary text-on-primary font-label text-xs'
        : 'px-2.5 py-1 text-on-surface-variant hover:text-on-surface font-label text-xs';
    });
    var activeSearchEl = topBar.querySelector('#audit-search-input');
    if (activeSearchEl && document.activeElement !== activeSearchEl && activeSearchEl.value !== searchQuery) {
      activeSearchEl.value = searchQuery;
    }

    dynamicBody.innerHTML = '';

    // Thống kê số mục theo cấp C0..C10
    var depthCounts = {};
    allItems.forEach(function (it) {
      if (currentViewMode === 'tree' && it.type !== 'folder') return;
      depthCounts[it.depth] = (depthCounts[it.depth] || 0) + 1;
    });

    // Lọc theo bộ lọc + cấp độ + từ khóa không dấu
    var normQ = normalizeVN(searchQuery);
    var filtered = filterAnalyzedItems(allItems, currentFilter).filter(function (it) {
      if (selectedDepthFilter !== null && it.depth !== selectedDepthFilter) return false;
      if (normQ) {
        return normalizeVN(it.name).indexOf(normQ) !== -1 || normalizeVN(it.path).indexOf(normQ) !== -1;
      }
      return true;
    });

    // 2. Thanh ngang thống kê theo cấp C0..C10
    var depthBar = document.createElement('div');
    depthBar.className = 'flex flex-wrap items-center gap-1 px-2.5 py-1.5 mb-2 rounded bg-surface-container-lowest border border-outline-variant text-xs';

    var allDepthBtn = document.createElement('button');
    allDepthBtn.type = 'button';
    allDepthBtn.setAttribute('aria-pressed', String(selectedDepthFilter === null));
    allDepthBtn.className = selectedDepthFilter === null
      ? 'px-2 py-0.5 rounded bg-primary text-on-primary font-mono'
      : 'px-2 py-0.5 rounded bg-surface-container-low text-on-surface-variant hover:border-primary font-mono';
    allDepthBtn.textContent = 'Mọi cấp';
    allDepthBtn.addEventListener('click', function () {
      selectedDepthFilter = null;
      renderAnalyzedTree(result, selectedItemId);
    });
    depthBar.appendChild(allDepthBtn);

    Object.keys(depthCounts).sort(function (a, b) { return Number(a) - Number(b); }).forEach(function (d) {
      var dn = Number(d);
      var db = document.createElement('button');
      db.type = 'button';
      var isSel = selectedDepthFilter === dn;
      var warnClass = dn >= 4 ? ' text-on-error-container' : '';
      db.setAttribute('aria-pressed', String(isSel));
      db.className = isSel
        ? 'px-2 py-0.5 rounded bg-primary text-on-primary font-mono'
        : 'px-2 py-0.5 rounded bg-surface-container-low text-on-surface hover:bg-surface-container font-mono' + warnClass;
      db.textContent = 'C' + d + ': ' + depthCounts[d];
      db.title = dn >= 4 ? 'Cấp sâu (khuyến nghị làm phẳng bớt)' : 'Lọc các mục ở cấp ' + d;
      db.addEventListener('click', function () {
        selectedDepthFilter = isSel ? null : dn;
        renderAnalyzedTree(result, selectedItemId);
      });
      depthBar.appendChild(db);
    });
    dynamicBody.appendChild(depthBar);

    // 3. Nếu đang ở chế độ SƠ ĐỒ NHÁNH (Visual Tree dạng cột)
    if (currentViewMode === 'tree') {
      var allFolders = allItems.filter(function (it) {
        if (it.type !== 'folder') return false;
        if (normQ) {
          return normalizeVN(it.name).indexOf(normQ) !== -1 || normalizeVN(it.path).indexOf(normQ) !== -1;
        }
        return true;
      });

      var columnsWrap = document.createElement('div');
      columnsWrap.className = 'flex gap-2 overflow-x-auto pb-2 min-h-[340px] max-h-[64vh]';

      var colConfigs = [{ colIdx: 0, label: 'Cấp 1 (Gốc)', parentPath: null, items: allFolders.filter(function (f) { return f.depth === 1; }) }];

      if (normQ || selectedDepthFilter !== null) {
        colConfigs = [{
          colIdx: 0,
          label: selectedDepthFilter !== null ? ('Thư mục cấp ' + selectedDepthFilter) : 'Kết quả tìm folder',
          parentPath: null,
          items: allFolders.filter(function (f) {
            return selectedDepthFilter === null ? true : f.depth === selectedDepthFilter;
          })
        }];
      } else {
        for (var i = 0; i < treeSelectedPath.length; i++) {
          var pPath = treeSelectedPath[i];
          var children = allFolders.filter(function (f) { return f.parent === pPath; });
          if (children.length > 0) {
            colConfigs.push({
              colIdx: i + 1,
              label: 'Cấp ' + (i + 2),
              parentPath: pPath,
              items: children
            });
          } else {
            break;
          }
        }
      }

      colConfigs.forEach(function (cfg) {
        var col = document.createElement('div');
        col.className = 'w-[220px] shrink-0 flex flex-col gap-1.5 p-2 rounded bg-surface-container-low border border-outline-variant';

        var colHead = document.createElement('div');
        colHead.className = 'flex items-center justify-between text-xs font-mono text-on-surface-variant pb-1 border-b border-outline-variant';
        colHead.innerHTML = '<span>' + escapeHtml(cfg.label) + '</span><span>' + cfg.items.length + ' folder</span>';
        col.appendChild(colHead);

        var showAll = !!treeShowAllInCol[cfg.colIdx];
        var limit = showAll ? cfg.items.length : 5;
        var offset = showAll ? 0 : (treeColOffsets[cfg.colIdx] || 0);
        if (offset >= cfg.items.length) offset = 0;
        var sliceItems = cfg.items.slice(offset, offset + limit);

        if (!sliceItems.length) {
          var emptyMsg = document.createElement('p');
          emptyMsg.className = 'text-xs text-on-surface-variant py-4 text-center';
          emptyMsg.textContent = 'Không có thư mục con.';
          col.appendChild(emptyMsg);
        } else {
          var bodyCol = document.createElement('div');
          bodyCol.className = 'flex flex-col gap-1 overflow-y-auto';

          sliceItems.forEach(function (f) {
            var isPicked = treeSelectedPath[cfg.colIdx] === f.path;
            var hasSub = allFolders.some(function (x) { return x.parent === f.path; });
            var dotColor = f.status === 'error' ? 'bg-error-dot' : (f.status === 'warn' ? 'bg-warning-dot' : 'bg-success-dot');
            var card = document.createElement('button');
            card.type = 'button';
            card.setAttribute('aria-pressed', String(isPicked));
            card.className = 'w-full text-left flex flex-col gap-1 px-2 py-2 rounded border transition-colors ' +
              (isPicked
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary');
            card.innerHTML =
              '<div class="flex items-center justify-between gap-1.5">' +
                '<span class="flex items-center gap-1 min-w-0">' +
                  '<span class="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">folder</span>' +
                  '<span class="font-mono text-xs truncate">' + escapeHtml(f.name) + '</span>' +
                '</span>' +
                (hasSub ? '<span class="material-symbols-outlined text-[14px] shrink-0" aria-hidden="true">chevron_right</span>' : '') +
              '</div>' +
              '<div class="flex items-center justify-between text-xs opacity-80 font-mono">' +
                '<span>C' + f.depth + ' · ' + (f.childCount || 0) + ' mục</span>' +
                '<span class="w-2 h-2 rounded-full ' + dotColor + '" aria-hidden="true"></span>' +
              '</div>';

            card.addEventListener('click', function () {
              if (!normQ && selectedDepthFilter === null) {
                treeSelectedPath = treeSelectedPath.slice(0, cfg.colIdx);
                treeSelectedPath[cfg.colIdx] = f.path;
                treeColOffsets[cfg.colIdx + 1] = 0;
              }
              renderInspector(f);
              renderAnalyzedTree(result, f.id);
            });
            bodyCol.appendChild(card);
          });
          col.appendChild(bodyCol);
        }

        // Thanh điều hướng ▲ 1–5 / N ▼ + Hiện tất cả
        if (cfg.items.length > 5) {
          var pager = document.createElement('div');
          pager.className = 'mt-auto pt-1.5 border-t border-outline-variant flex items-center justify-between gap-1 text-xs font-mono';

          var navBtns = document.createElement('div');
          navBtns.className = 'flex items-center gap-1';

          var prevB = document.createElement('button');
          prevB.type = 'button';
          prevB.textContent = '▲';
          prevB.setAttribute('aria-label', 'Xem 5 mục trước');
          prevB.disabled = showAll || offset === 0;
          prevB.className = 'inline-flex items-center justify-center min-w-[28px] min-h-[28px] px-2 py-1 rounded border border-outline-variant bg-surface-container-lowest disabled:opacity-40';          prevB.addEventListener('click', function () {
            treeColOffsets[cfg.colIdx] = Math.max(0, offset - 5);
            renderAnalyzedTree(result, selectedItemId);
          });

          var rangeTxt = document.createElement('span');
          rangeTxt.textContent = showAll ? ('All ' + cfg.items.length) : ((offset + 1) + '–' + Math.min(offset + 5, cfg.items.length) + '/' + cfg.items.length);

          var nextB = document.createElement('button');
          nextB.type = 'button';
          nextB.textContent = '▼';
          nextB.setAttribute('aria-label', 'Xem 5 mục tiếp theo');
          nextB.disabled = showAll || (offset + 5 >= cfg.items.length);
          nextB.className = 'inline-flex items-center justify-center min-w-[28px] min-h-[28px] px-2 py-1 rounded border border-outline-variant bg-surface-container-lowest disabled:opacity-40';          nextB.addEventListener('click', function () {
            treeColOffsets[cfg.colIdx] = offset + 5;
            renderAnalyzedTree(result, selectedItemId);
          });

          navBtns.appendChild(prevB);
          navBtns.appendChild(rangeTxt);
          navBtns.appendChild(nextB);

          var toggleAllB = document.createElement('button');
          toggleAllB.type = 'button';
          toggleAllB.textContent = showAll ? 'Thu 5' : 'All';
          toggleAllB.className = 'inline-flex items-center justify-center min-h-[28px] px-2 py-1 rounded border border-outline-variant bg-surface-container-lowest hover:border-primary';          toggleAllB.addEventListener('click', function () {
            treeShowAllInCol[cfg.colIdx] = !showAll;
            renderAnalyzedTree(result, selectedItemId);
          });

          pager.appendChild(navBtns);
          pager.appendChild(toggleAllB);
          col.appendChild(pager);
        }

        columnsWrap.appendChild(col);
      });

      dynamicBody.appendChild(columnsWrap);

      if (keepSelectedId) {
        var foundT = allItems.find(function (x) { return x.id === keepSelectedId; });
        if (foundT) renderInspector(foundT);
      }
      return;
    }

    // 4. Chế độ DANH SÁCH PHẲNG (giữ nguyên bộ lọc + công tắc bỏ qua cấp 1)
    var header = document.createElement('div');
    header.className = 'flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 mb-2 rounded bg-surface-container-low border border-outline-variant text-xs';

    var info = document.createElement('span');
    info.className = 'font-medium text-on-surface';
    info.textContent = 'Đang xem: ' + filtered.length + ' / ' + allItems.length + ' mục (cấp 0–10)';
    header.appendChild(info);

    var controls = document.createElement('div');
    controls.className = 'flex flex-wrap items-center gap-2';

    var toggleLabel = document.createElement('label');
    toggleLabel.className = 'inline-flex items-center gap-1.5 cursor-pointer text-xs text-on-surface-variant select-none';
    var toggleCb = document.createElement('input');
    toggleCb.type = 'checkbox';
    toggleCb.checked = !!auditPrefs.ignoreRootCheck;
    toggleCb.addEventListener('change', function () {
      auditPrefs.ignoreRootCheck = toggleCb.checked;
      saveAuditPrefs();
      rerunAnalysis(selectedItemId);
    });
    toggleLabel.appendChild(toggleCb);
    var toggleText = document.createElement('span');
    toggleText.textContent = 'Bỏ qua lỗi cấp 1';
    toggleLabel.appendChild(toggleText);
    controls.appendChild(toggleLabel);

    var filterGroup = document.createElement('div');
    filterGroup.className = 'flex flex-wrap items-center gap-1';

    [
      ['all', 'Tất cả (' + allItems.length + ')'],
      ['issues', 'Lỗi & cảnh báo (' + issueCount + ')'],
      ['root-file', 'File cấp 1 (' + rootFileCount + ')']
    ].forEach(function (opt) {
      var b = document.createElement('button');
      b.type = 'button';
      var active = currentFilter === opt[0];
      b.setAttribute('aria-pressed', String(active));
      b.className = active
        ? 'px-2 py-1 rounded bg-primary text-on-primary font-label text-xs'
        : 'px-2 py-1 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:border-primary font-label text-xs';
      b.textContent = opt[1];
      b.addEventListener('click', function () {
        currentFilter = opt[0];
        renderAnalyzedTree(result, selectedItemId);
      });
      filterGroup.appendChild(b);
    });

    controls.appendChild(filterGroup);
    header.appendChild(controls);
    dynamicBody.appendChild(header);

    var list = document.createElement('div');
    list.className = 'flex flex-col gap-0.5 max-h-[64vh] overflow-y-auto pr-1';

    if (!filtered.length) {
      var noItemMsg = document.createElement('p');
      noItemMsg.className = 'p-4 text-sm text-on-surface-variant text-center';
      noItemMsg.textContent = 'Không có mục nào khớp bộ lọc / từ khóa.';
      list.appendChild(noItemMsg);
      dynamicBody.appendChild(list);
      return;
    }

    filtered.forEach(function (it) {
      var pad = (currentFilter === 'all' && !normQ && selectedDepthFilter === null) ? it.depth * 14 : 0;
      var dotClass = it.status === 'ok' ? 'bg-success-dot' : (it.status === 'warn' ? 'bg-warning-dot' : 'bg-error-dot');
      var icon = it.type === 'folder' ? 'folder' : 'description';
      var isSel = !!(keepSelectedId && it.id === keepSelectedId);
      var errBadge = it.errors.length > 1
        ? '<span class="px-1.5 py-0.5 rounded bg-error-tint text-on-error-container font-mono text-xs shrink-0">' + it.errors.length + ' lỗi</span>'
        : '';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.style.paddingLeft = (10 + pad) + 'px';
      btn.setAttribute('aria-pressed', String(isSel));
      btn.className = 'audit-list-row w-full text-left flex items-center justify-between gap-2 pr-2.5 py-1.5 rounded hover:bg-surface-container-low text-sm' +
        (isSel ? ' bg-surface-container-low border border-outline-variant' : '');
      btn.innerHTML =
        '<div class="flex items-center gap-2 min-w-0">' +
          '<span class="material-symbols-outlined text-[16px] text-primary shrink-0" aria-hidden="true">' + icon + '</span>' +
          '<span class="font-mono text-mono-xs text-on-surface truncate">' + escapeHtml(it.name) + '</span>' +
        '</div>' +
        '<div class="flex items-center gap-2 shrink-0">' +
          errBadge +
          '<span class="font-mono text-xs text-on-surface-variant">C' + it.depth + '</span>' +
          (it.type !== 'folder' ? '<span class="font-mono text-xs text-on-surface-variant">' + safeFormatBytes(it.size) + '</span>' : '') +
          '<span class="w-2 h-2 rounded-full ' + dotClass + '" aria-hidden="true"></span>' +
        '</div>';

      btn.addEventListener('click', function () {
        list.querySelectorAll('.audit-list-row').forEach(function (r) {
          r.classList.remove('bg-surface-container-low', 'border', 'border-outline-variant');
          r.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('bg-surface-container-low', 'border', 'border-outline-variant');
        btn.setAttribute('aria-pressed', 'true');
        renderInspector(it);
      });

      list.appendChild(btn);
    });

    dynamicBody.appendChild(list);

    if (keepSelectedId) {
      var found = allItems.find(function (x) { return x.id === keepSelectedId; });
      if (found) renderInspector(found);
    }
  }

  function handleJsonFiles(fileList) {
    if (!fileList || !fileList.length) return;
    if (uploadSpinnerEl) uploadSpinnerEl.removeAttribute('hidden');

    var file = fileList[0];
    uploadedFiles.push(file);
    renderUploadedFiles();
    if (headerFileName) headerFileName.textContent = file.name;

    var reader = new FileReader();
    reader.onload = function (ev) {
      setTimeout(function () {
        try {
          lastRawJson = JSON.parse(ev.target.result);
          if (window.FolderFlowAnalyzer) {
            var result = window.FolderFlowAnalyzer.analyze(lastRawJson, auditPrefs);
            updateDashboardMetrics(result.metrics);
            renderAnalyzedTree(result);
          }
        } catch (err) {
          alert('File JSON không hợp lệ: ' + err.message);
        } finally {
          if (uploadSpinnerEl) uploadSpinnerEl.setAttribute('hidden', '');
        }
      }, 200);
    };
    reader.onerror = function () {
      if (uploadSpinnerEl) uploadSpinnerEl.setAttribute('hidden', '');
      alert('Không đọc được file.');
    };
    reader.readAsText(file);
  }

  var importBtn = document.getElementById('btn-import-json');
  if (importBtn) {
    importBtn.addEventListener('click', function () {
      if (headerUploadInput) headerUploadInput.click();
    });
  }
  if (headerUploadInput) {
    headerUploadInput.addEventListener('change', function (e) {
      handleJsonFiles(e.target.files);
      e.target.value = '';
    });
  }
  if (panelUploadInput) {
    panelUploadInput.addEventListener('change', function (e) {
      handleJsonFiles(e.target.files);
      e.target.value = '';
    });
  }

  // =====================================
  // 2. MÀN HÌNH 1: PHÂN TÍCH DRIVE (AUDIT & HANDBOOK)
  // =====================================
  var nodeData = {
    'err-caption-beevent': {
      badge: 'Lỗi cấu trúc & đặt tên',
      badgeType: 'error',
      title: 'Caption Beevent tháng 9',
      path: '/[Chạm Crew] master folder/Caption Beevent tháng 9',
      errors: [
        'File lẻ nằm trần ở cấp 1',
        'Thiếu tiền tố dự án/ngày chuẩn YYYY-MM'
      ],
      suggestedName: '2026-09 Beevent Caption',
      targetFolder: '03 Các dự án > Beevent'
    },
    'err-kich-ban': {
      badge: 'Lỗi đặt tên',
      badgeType: 'error',
      title: 'kịch bản 5/12',
      path: '/[Chạm Crew] master folder/kịch bản 5/12',
      errors: [
        'Chứa ký tự "/" và dấu tiếng Việt không chuẩn trong tên tệp',
        'File lẻ nằm trần ở cấp 1'
      ],
      suggestedName: '2026-12-05 Beevent KichBan',
      targetFolder: '03 Các dự án > Beevent'
    },
    'err-budget-final': {
      badge: 'File lẻ ở cấp 1',
      badgeType: 'error',
      title: 'Budget_final_v2_CHOT.xlsx',
      path: '/[Chạm Crew] master folder/Budget_final_v2_CHOT.xlsx',
      errors: [
        'File lẻ nằm trần ở cấp 1',
        'Hậu tố phiên bản không chuẩn ("_final_v2_CHOT")'
      ],
      suggestedName: '2026-09 ChạmCrew Budget v02.xlsx',
      targetFolder: '01 Thông tin tổng quan'
    },
    'folder-05': {
      badge: 'Cảnh báo trùng lặp',
      badgeType: 'warning',
      title: '05 Trạm nhận ảnh nhanh (Hiện trường)',
      path: '/[Chạm Crew] master folder/05 Trạm nhận ảnh nhanh (Hiện trường)',
      errors: [
        'Phát hiện bản sao lưu .zip trùng dung lượng (1.15 GB)',
        'Thư mục vượt ngưỡng 400 tệp, nên chia theo ngày chụp'
      ],
      suggestedName: '05 Trạm nhận ảnh nhanh/2026-09 RAW Day1',
      targetFolder: 'Xóa bản RAW_HienTruong_backup (1).zip'
    },
    'file-zip-dup': {
      badge: 'Trùng dung lượng',
      badgeType: 'warning',
      title: 'RAW_HienTruong_backup (1).zip',
      path: '/[Chạm Crew] master folder/05 Trạm nhận ảnh nhanh (Hiện trường)/RAW_HienTruong_backup (1).zip',
      errors: [
        'Trùng MD5 checksum với RAW_HienTruong_backup.zip (1.15 GB)'
      ],
      suggestedName: 'Lưu trữ 1 bản duy nhất',
      targetFolder: 'Thùng rác (Tiết kiệm 1.15 GB)'
    }
  };

  var currentId = 'err-caption-beevent';
  var score = 64;
  var rootFiles = 8;
  var namingErrors = 5;

  var auditTreeEl = document.getElementById('audit-tree');
  var inspectorEl = document.getElementById('audit-inspector');
  var rows = document.querySelectorAll('.tree-row');
  var titleEl = document.getElementById('inspector-title');
  var pathEl = document.getElementById('inspector-path');
  var errorsEl = document.getElementById('inspector-errors');
  var suggestedNameEl = document.getElementById('inspector-suggested-name');
  var targetFolderEl = document.getElementById('inspector-target-folder');
  var feedbackEl = document.getElementById('inspector-feedback');
  var feedbackTextEl = document.getElementById('inspector-feedback-text');
  var scoreValEl = document.getElementById('health-score-value');
  var scoreBarEl = document.getElementById('health-score-bar');
  var rootMetricEl = document.getElementById('metric-root-files');
  var namingMetricEl = document.getElementById('metric-naming-errors');

  function selectNode(id) {
    var data = nodeData[id];
    if (!data || !titleEl) return;
    currentId = id;
    rows.forEach(function (r) {
      var isTarget = r.getAttribute('data-node-id') === id;
      r.setAttribute('aria-selected', isTarget ? 'true' : 'false');
      if (isTarget) {
        r.classList.add('bg-error-tint', 'border-error-container');
      } else if (r.getAttribute('data-node-id') && r.getAttribute('data-node-id').indexOf('err-') === 0) {
        r.classList.remove('bg-error-tint', 'border-error-container');
      }
    });
    titleEl.textContent = data.title;
    if (pathEl) pathEl.textContent = data.path;
    if (suggestedNameEl) suggestedNameEl.textContent = data.suggestedName;
    if (targetFolderEl) targetFolderEl.textContent = data.targetFolder;
    if (errorsEl) {
      errorsEl.innerHTML = data.errors.map(function (err) {
        return '<li class="flex items-start gap-2 p-2.5 rounded bg-error-tint border border-error-container">' +
          '<span class="material-symbols-outlined text-[16px] text-on-error-container mt-0.5 shrink-0" aria-hidden="true">close</span>' +
          '<span class="font-body text-body-sm text-on-error-container">' + escapeHtml(err) + '</span>' +
          '</li>';
      }).join('');
    }
    if (feedbackEl) feedbackEl.setAttribute('hidden', '');
  }

  rows.forEach(function (row) {
    row.addEventListener('click', function () {
      var id = row.getAttribute('data-node-id');
      if (nodeData[id]) {
        selectNode(id);
      }
    });
  });

  // Nạp Handbook 6 mục làm cây mặc định (nếu có dữ liệu từ js/data-handbook.js)
  function initHandbookTree() {
    if (!auditTreeEl || !inspectorEl || !window.FOLDERFLOW_HANDBOOK) return;

    var iconMap = {
      folder: 'folder',
      doc: 'article',
      sheet: 'table_chart',
      slide: 'slideshow',
      form: 'assignment',
      file: 'description'
    };

    var wrapper = document.createElement('div');
    wrapper.className = 'flex flex-col gap-1';

    var rootHeader = document.createElement('div');
    rootHeader.className = 'flex items-center justify-between gap-3 px-2.5 py-2 rounded bg-surface-container-low border border-outline-variant mb-1';
    rootHeader.innerHTML =
      '<div class="flex items-center gap-2 min-w-0">' +
        '<span class="material-symbols-outlined text-[18px] text-primary shrink-0" style="font-variation-settings: \'FILL\' 1;" aria-hidden="true">menu_book</span>' +
        '<span class="font-mono text-mono-sm text-on-surface font-medium truncate">Handbook hướng dẫn FolderFlow</span>' +
      '</div>' +
      '<span class="font-mono text-mono-xs text-on-surface-variant shrink-0">' + window.FOLDERFLOW_HANDBOOK.length + ' mục</span>';
    wrapper.appendChild(rootHeader);

    var listBox = document.createElement('div');
    listBox.className = 'pl-4 ml-2.5 border-l border-outline-variant flex flex-col gap-0.5';

    window.FOLDERFLOW_HANDBOOK.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hb-row w-full text-left flex items-center justify-between gap-3 px-2.5 py-2 rounded hover:bg-surface-container-low transition-colors duration-state-change ease-state-change';
      btn.innerHTML =
        '<div class="flex items-center gap-2 min-w-0">' +
          '<span class="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">' + (iconMap[item.type] || 'description') + '</span>' +
          '<span class="font-body text-body-sm text-on-surface truncate">' + escapeHtml(item.title) + '</span>' +
        '</div>' +
        '<span class="font-mono text-mono-xs text-on-surface-variant shrink-0">' + escapeHtml(item.type) + '</span>';

      btn.addEventListener('click', function () {
        listBox.querySelectorAll('.hb-row').forEach(function (r) {
          r.classList.remove('bg-surface-container-low', 'border', 'border-outline-variant');
          r.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('bg-surface-container-low', 'border', 'border-outline-variant');
        btn.setAttribute('aria-pressed', 'true');
        inspectorEl.innerHTML =
          '<div class="flex flex-col gap-2 pb-3 border-b border-outline-variant">' +
            '<span class="font-mono text-mono-xs text-primary uppercase">' + escapeHtml(item.type) + '</span>' +
            '<h2 class="font-headline text-headline-md text-on-surface">' + escapeHtml(item.title) + '</h2>' +
            '<p class="font-body text-body-sm text-on-surface-variant">' + escapeHtml(item.summary) + '</p>' +
          '</div>' +
          '<div class="font-body text-body-sm text-on-surface leading-relaxed">' + item.content + '</div>';
      });

      listBox.appendChild(btn);
      if (idx === 0) btn.click();
    });

    wrapper.appendChild(listBox);
    auditTreeEl.innerHTML = '';
    auditTreeEl.appendChild(wrapper);
  }

  // Preset toggles (đồng bộ translate-x-6 / translate-x-1 theo index.html & style.css v1.5.1)
  var toggles = document.querySelectorAll('.preset-toggle');
  toggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var checked = btn.getAttribute('aria-checked') === 'true';
      var next = !checked;
      btn.setAttribute('aria-checked', String(next));
      var thumb = btn.querySelector('.toggle-thumb');
      if (next) {
        btn.classList.remove('bg-surface-container-high', 'border', 'border-outline-variant');
        btn.classList.add('bg-primary');
        if (thumb) {
          thumb.classList.remove('translate-x-1', 'translate-x-0.5', 'bg-surface-container-lowest', 'border', 'border-outline');
          thumb.classList.add('translate-x-6', 'bg-on-primary');
        }
      } else {
        btn.classList.remove('bg-primary');
        btn.classList.add('bg-surface-container-high', 'border', 'border-outline-variant');
        if (thumb) {
          thumb.classList.remove('translate-x-6', 'translate-x-4.5', 'bg-on-primary');
          thumb.classList.add('translate-x-1', 'bg-surface-container-lowest', 'border', 'border-outline');
        }
      }
    });
  });

  // Accept / Dismiss inspector actions (khi dùng dữ liệu demo cũ)
  var acceptBtn = document.getElementById('btn-accept-suggestion');
  var dismissBtn = document.getElementById('btn-dismiss-suggestion');
  if (acceptBtn) {
    acceptBtn.addEventListener('click', function () {
      score = Math.min(100, score + 6);
      rootFiles = Math.max(0, rootFiles - 1);
      namingErrors = Math.max(0, namingErrors - 1);
      if (scoreValEl) scoreValEl.textContent = String(score);
      if (scoreBarEl) scoreBarEl.style.width = score + '%';
      if (rootMetricEl) rootMetricEl.textContent = String(rootFiles);
      if (namingMetricEl) namingMetricEl.textContent = String(namingErrors);
      if (feedbackTextEl) {
        feedbackTextEl.textContent = 'Đã chuyển "' + (nodeData[currentId] ? nodeData[currentId].suggestedName : '') + '" vào thư mục đích.';
      }
      if (feedbackEl) feedbackEl.removeAttribute('hidden');
    });
  }
  if (dismissBtn) {
    dismissBtn.addEventListener('click', function () {
      if (feedbackTextEl) feedbackTextEl.textContent = 'Đã bỏ qua cảnh báo cho mục này.';
      if (feedbackEl) feedbackEl.removeAttribute('hidden');
    });
  }

  // =====================================
  // 3. MÀN HÌNH 3: BẢNG THỬ NGHIỆM (SANDBOX)
  // =====================================
  var tbody = document.getElementById('sandbox-table-body');
  var toast = document.getElementById('sandbox-toast');
  var toastText = document.getElementById('sandbox-toast-text');
  var toastCloseBtn = document.getElementById('sandbox-toast-close');

  function showToast(msg) {
    if (!toast || !toastText) return;
    toastText.textContent = msg;
    toast.removeAttribute('hidden');
  }

  if (toastCloseBtn && toast) {
    toastCloseBtn.addEventListener('click', function () {
      toast.setAttribute('hidden', '');
    });
  }

function saveDraft() {
    if (!tbody) return;
    try {
      var draftRows = [];
      tbody.querySelectorAll('tr').forEach(function (tr) {
        var inputs = tr.querySelectorAll('input');
        var ownerEl = tr.querySelector('td:nth-child(3) span');
        if (inputs.length >= 2) {
          draftRows.push({
            name: inputs[0].value,
            note: inputs[1].value,
            owner: ownerEl ? ownerEl.textContent.trim() : 'Team',
            level: getRowIndentLevel(tr)
          });
        }
      });
      window.localStorage.setItem('folderflow_sandbox_draft', JSON.stringify(draftRows));
    } catch (e) {
      // Bỏ qua lỗi khi chạy trong môi trường không hỗ trợ localStorage
    }
  }

  function loadDraft() {
    if (!tbody) return;
    try {
      var raw = window.localStorage.getItem('folderflow_sandbox_draft');
      if (!raw) return;
      var draftRows = JSON.parse(raw);
      if (!Array.isArray(draftRows) || !draftRows.length) return;
      tbody.innerHTML = draftRows.map(function (r) {
        return createRowHtml(
          r.name || '',
          r.note || '',
          r.owner || 'Team',
          Number(r.level) || 0
        );
      }).join('');
    } catch (e) {
      // Bỏ qua nếu dữ liệu nháp cũ lỗi định dạng
    }
  }

  function createRowHtml(name, note, owner, indentLevel) {
    var indentClass = indentLevel === 1
      ? 'pl-7 border-l-2 border-outline-variant ml-2'
      : (indentLevel >= 2 ? 'pl-12 border-l-2 border-outline-variant ml-2' : '');
    return '<tr class="group hover:bg-surface-container-low/60 transition-colors duration-state-change ease-state-change">' +
      '<td class="py-2 pl-4 pr-3">' +
        '<div class="flex items-center gap-2 ' + indentClass + '">' +
          '<span class="material-symbols-outlined text-[16px] text-outline cursor-grab shrink-0" aria-hidden="true">drag_indicator</span>' +
          '<span class="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true"></span>' +
          '<span class="material-symbols-outlined text-[18px] text-primary shrink-0" style="font-variation-settings: \'FILL\' 1;" aria-hidden="true">folder</span>' +
          '<input type="text" value="' + escapeHtml(name) + '" aria-label="Tên thư mục" class="w-full bg-transparent border border-transparent hover:border-outline-variant focus:border-primary focus:bg-surface-container-lowest rounded-sm px-1.5 py-1 font-mono text-mono-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary" />' +
        '</div>' +
      '</td>' +
      '<td class="py-2 px-3">' +
        '<input type="text" value="' + escapeHtml(note) + '" aria-label="Ghi chú nội dung" class="w-full bg-transparent border border-transparent hover:border-outline-variant focus:border-primary focus:bg-surface-container-lowest rounded-sm px-1.5 py-1 font-body text-body-sm text-on-surface-variant focus:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary" />' +
      '</td>' +
      '<td class="py-2 px-3">' +
        '<span class="inline-flex items-center px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface font-label text-label-sm">' + escapeHtml(owner) + '</span>' +
      '</td>' +
      '<td class="py-2 pl-3 pr-4">' +
        '<div class="flex items-center justify-end gap-1">' +
          '<button type="button" title="Thêm thư mục con" aria-label="Thêm thư mục con" class="btn-add-child inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-state-change ease-state-change">' +
            '<span class="material-symbols-outlined text-[17px]" aria-hidden="true">add</span>' +
          '</button>' +
          '<button type="button" title="Xóa dòng" aria-label="Xóa dòng" class="btn-delete-row inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-surface-variant hover:bg-error-tint hover:text-on-error-container transition-colors duration-state-change ease-state-change">' +
            '<span class="material-symbols-outlined text-[17px]" aria-hidden="true">delete_outline</span>' +
          '</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }

  if (tbody) {
    tbody.addEventListener('click', function (e) {
      var addBtn = e.target.closest('.btn-add-child');
      var delBtn = e.target.closest('.btn-delete-row');
      if (addBtn) {
        var tr = addBtn.closest('tr');
        tr.insertAdjacentHTML('afterend', createRowHtml('00 Thư mục con mới', 'Mô tả ngắn những gì được phép lưu ở đây', 'Team', 1));
        saveDraft();
      } else if (delBtn) {
        var row = delBtn.closest('tr');
        if (tbody.querySelectorAll('tr').length > 1) {
          row.remove();
          saveDraft();
        }
      }
    });

    tbody.addEventListener('input', saveDraft);
  }

  var addRootBtn = document.getElementById('btn-add-root');
  if (addRootBtn && tbody) {
    addRootBtn.addEventListener('click', function () {
      tbody.insertAdjacentHTML('beforeend', createRowHtml('05 Thư mục mới', 'Ghi chú quy tắc đặt tên và nội dung lưu trữ', 'Admin', 0));
      saveDraft();
    });
  }

  // Template selector pills
  var templates = {
    'event-agency': [
      ['01 Thông tin tổng quan', 'Brief khách hàng, hợp đồng, timeline tổng & bảng phân công', 'Admin', 0],
      ['02 Các dự án đang chạy', 'Mỗi sự kiện 1 thư mục con đặt tên theo YYYY-MM TênSựKiện', 'Leader', 0],
      ['2026-09 Beevent', 'Kịch bản MC, danh sách khách mời & file chạy chương trình', 'Content', 1],
      ['01 Ảnh chỉnh màu', 'Chỉ up ảnh đã chỉnh màu, không up file gốc', 'Media', 2],
      ['03 Ấn phẩm thiết kế & In ấn', 'File PDF xuất in, backdrop, standee và bộ nhận diện sự kiện', 'Design', 0],
      ['04 Kho lưu trữ (Archive)', 'Chuyển các dự án đã kết thúc > 30 ngày vào đây để nhẹ Drive', 'Admin', 0]
    ],
    'engineering': [
      ['01 Tài liệu đặc tả (Specs)', 'PRD, sơ đồ kiến trúc hệ thống và tài liệu API', 'PM', 0],
      ['02 Mã nguồn & Cấu hình', 'Tài liệu môi trường, env mẫu và hướng dẫn cài đặt', 'Tech Lead', 0],
      ['03 Kiểm thử & Nghiệm thu', 'Test case, log lỗi và biên bản bàn giao sản phẩm', 'QA', 0]
    ],
    'youtube': [
      ['01 Kịch bản & Nghiên cứu', 'Ý tưởng chủ đề, outline kịch bản và tài liệu tham khảo', 'Script', 0],
      ['02 Footage & Âm thanh', 'Quay thô theo ngày YYYY-MM-DD, nhạc nền bản quyền', 'Editor', 0],
      ['03 Thumbnail & Xuất bản', 'File PSD thumbnail, bản dựng cuối MP4 và phụ đề SRT', 'Design', 0]
    ],
    'blank': [
      ['01 Thư mục gốc', 'Nhập mô tả nội dung cho thư mục này', 'Admin', 0]
    ]
  };

  var templatePills = document.querySelectorAll('.template-pill');
  templatePills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      if (!tbody) return;
      var key = pill.getAttribute('data-template');
      templatePills.forEach(function (p) {
        p.setAttribute('aria-pressed', 'false');
        p.classList.remove('bg-primary', 'text-on-primary');
        p.classList.add('bg-surface-container-lowest', 'text-on-surface-variant', 'border', 'border-outline-variant');
      });
      pill.setAttribute('aria-pressed', 'true');
      pill.classList.remove('bg-surface-container-lowest', 'text-on-surface-variant', 'border', 'border-outline-variant');
      pill.classList.add('bg-primary', 'text-on-primary');

      var items = templates[key] || templates['blank'];
      tbody.innerHTML = items.map(function (item) {
        return createRowHtml(item[0], item[1], item[2], item[3]);
      }).join('');
      saveDraft();
    });
  });

  // =====================================
  // 3B. V1.3.0-2B: SƠ ĐỒ NHÁNH CHO BẢNG THỬ NGHIỆM (SANDBOX)
  // =====================================
  var sandboxViewMode = 'table'; // 'table' | 'tree'
  var sandboxSelectedRowIdx = 0;

  function getRowIndentLevel(tr) {
    var firstDiv = tr.querySelector('td > div');
    if (!firstDiv) return 0;
    if (firstDiv.classList.contains('pl-12')) return 2;
    if (firstDiv.classList.contains('pl-7')) return 1;
    return 0;
  }

  function readSandboxRows() {
    var outRows = [];
    if (!tbody) return outRows;
    tbody.querySelectorAll('tr').forEach(function (tr, idx) {
      var inputs = tr.querySelectorAll('input');
      var ownerEl = tr.querySelector('td:nth-child(3) span');
      outRows.push({
        idx: idx,
        tr: tr,
        name: inputs[0] ? inputs[0].value : '',
        note: inputs[1] ? inputs[1].value : '',
        owner: ownerEl ? ownerEl.textContent.trim() : 'Team',
        level: getRowIndentLevel(tr)
      });
    });
    return outRows;
  }

  function getSandboxChildren(allRows, parentIdx, parentLevel) {
    var children = [];
    for (var i = parentIdx + 1; i < allRows.length; i++) {
      if (allRows[i].level <= parentLevel) break;
      if (allRows[i].level === parentLevel + 1) {
        children.push(allRows[i]);
      }
    }
    return children;
  }

  function getSandboxAncestorChain(allRows, targetIdx) {
    var chain = [];
    if (!allRows[targetIdx]) return chain;
    var cur = allRows[targetIdx];
    chain.unshift(cur);
    var needLevel = cur.level - 1;
    for (var i = targetIdx - 1; i >= 0 && needLevel >= 0; i--) {
      if (allRows[i].level === needLevel) {
        chain.unshift(allRows[i]);
        needLevel--;
      }
    }
    return chain;
  }

  function initSandboxViewSwitcher() {
    var tableEl = tbody ? tbody.closest('table') : null;
    if (!tableEl) return;
    var tableWrapper = tableEl.parentElement;
    if (!tableWrapper || document.getElementById('sandbox-view-bar')) return;

    var bar = document.createElement('div');
    bar.id = 'sandbox-view-bar';
    bar.className = 'flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-outline-variant bg-surface-container-low/60 text-xs';

    var label = document.createElement('span');
    label.className = 'text-on-surface-variant font-label text-xs';
    label.textContent = 'Góc nhìn cấu trúc Sandbox:';
    bar.appendChild(label);

    var sw = document.createElement('div');
    sw.className = 'inline-flex items-center rounded border border-outline-variant overflow-hidden bg-surface-container-lowest';
    bar.appendChild(sw);

    var treeContainer = document.createElement('div');
    treeContainer.id = 'sandbox-tree-view';
    treeContainer.className = 'p-4 hidden';

    tableWrapper.parentNode.insertBefore(bar, tableWrapper);
    tableWrapper.parentNode.insertBefore(treeContainer, tableWrapper.nextSibling);

    function renderSwitchButtons() {
      sw.innerHTML = '';
      [
        ['table', 'Dạng bảng'],
        ['tree', 'Sơ đồ nhánh']
      ].forEach(function (opt) {
        var b = document.createElement('button');
        b.type = 'button';
        var act = sandboxViewMode === opt[0];
        b.setAttribute('aria-pressed', String(act));
        b.className = act
          ? 'px-3 py-1 bg-primary text-on-primary font-label text-xs'
          : 'px-3 py-1 text-on-surface-variant hover:text-on-surface font-label text-xs';
        b.textContent = opt[1];
        b.addEventListener('click', function () {
          sandboxViewMode = opt[0];
          syncSandboxView();
        });
        sw.appendChild(b);
      });
    }

    function renderSandboxTree() {
      var sbRows = readSandboxRows();
      if (!sbRows.length) {
        treeContainer.innerHTML = '<p class="text-sm text-on-surface-variant text-center py-6">Chưa có thư mục nào trong Bảng thử nghiệm.</p>';
        return;
      }
      if (sandboxSelectedRowIdx >= sbRows.length) sandboxSelectedRowIdx = 0;

      var chain = getSandboxAncestorChain(sbRows, sandboxSelectedRowIdx);
      var activeRow = sbRows[sandboxSelectedRowIdx];

      treeContainer.innerHTML = '';

      var layout = document.createElement('div');
      layout.className = 'flex flex-col lg:flex-row gap-3';

      var colsWrap = document.createElement('div');
      colsWrap.className = 'flex gap-2 overflow-x-auto pb-2 flex-1';

      var colConfigs = [
        { level: 0, title: 'Cấp 1 (Gốc)', items: sbRows.filter(function (r) { return r.level === 0; }) }
      ];
      chain.forEach(function (node) {
        if (node.level < 2) {
          var kids = getSandboxChildren(sbRows, node.idx, node.level);
          if (kids.length > 0) {
            colConfigs.push({
              level: node.level + 1,
              title: 'Cấp ' + (node.level + 2) + ' (' + node.name + ')',
              items: kids
            });
          }
        }
      });

      colConfigs.forEach(function (cfg) {
        var col = document.createElement('div');
        col.className = 'w-[215px] shrink-0 flex flex-col gap-1.5 p-2 rounded bg-surface-container-low border border-outline-variant';

        var head = document.createElement('div');
        head.className = 'text-xs font-mono text-on-surface-variant pb-1 border-b border-outline-variant truncate';
        head.title = cfg.title;
        head.textContent = cfg.title;
        col.appendChild(head);

        cfg.items.forEach(function (item) {
          var isPicked = item.idx === sandboxSelectedRowIdx || chain.some(function (c) { return c.idx === item.idx; });
          var hasKids = getSandboxChildren(sbRows, item.idx, item.level).length > 0;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.setAttribute('aria-pressed', String(item.idx === sandboxSelectedRowIdx));
          btn.className = 'w-full text-left flex flex-col gap-1 px-2.5 py-2 rounded border transition-colors ' +
            (item.idx === sandboxSelectedRowIdx
              ? 'bg-primary text-on-primary border-primary'
              : (isPicked
                ? 'bg-surface-container border-primary/50 text-on-surface'
                : 'bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary'));
          btn.innerHTML =
            '<div class="flex items-center justify-between gap-1">' +
              '<span class="flex items-center gap-1 min-w-0">' +
                '<span class="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">folder</span>' +
                '<span class="font-mono text-xs truncate">' + escapeHtml(item.name || '(Chưa đặt tên)') + '</span>' +
              '</span>' +
              (hasKids ? '<span class="material-symbols-outlined text-[14px] shrink-0" aria-hidden="true">chevron_right</span>' : '') +
            '</div>' +
            '<div class="flex items-center justify-between text-xs opacity-80">' +
              '<span>' + escapeHtml(item.owner) + '</span>' +
              '<span class="font-mono">C' + (item.level + 1) + '</span>' +
            '</div>';

          btn.addEventListener('click', function () {
            sandboxSelectedRowIdx = item.idx;
            renderSandboxTree();
          });
          col.appendChild(btn);
        });

        colsWrap.appendChild(col);
      });

      layout.appendChild(colsWrap);

      var side = document.createElement('div');
      side.className = 'w-full lg:w-[270px] shrink-0 flex flex-col gap-2 p-3 rounded bg-surface-container-lowest border border-outline-variant';
      side.innerHTML =
        '<div class="text-xs font-mono text-primary uppercase">Chỉnh sửa nhánh · Cấp ' + (activeRow.level + 1) + '</div>' +
        '<label class="flex flex-col gap-1 text-xs">' +
          '<span class="text-on-surface-variant">Tên thư mục / file</span>' +
          '<input id="sb-edit-name" type="text" value="' + escapeHtml(activeRow.name) + '" class="px-2 py-1.5 rounded border border-outline-variant font-mono text-xs bg-surface-container-low focus:outline-none focus:border-primary" />' +
        '</label>' +
        '<label class="flex flex-col gap-1 text-xs">' +
          '<span class="text-on-surface-variant">Bỏ gì vào đây?</span>' +
          '<textarea id="sb-edit-note" rows="3" class="px-2 py-1.5 rounded border border-outline-variant text-xs bg-surface-container-low focus:outline-none focus:border-primary">' + escapeHtml(activeRow.note) + '</textarea>' +
        '</label>' +
        '<div class="flex flex-col gap-1.5 pt-1">' +
          (activeRow.level < 2
            ? '<button id="sb-btn-add-child" type="button" class="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-primary text-on-primary text-xs hover:opacity-90">+ Thêm nhánh con</button>'
            : '') +
          '<button id="sb-btn-del" type="button" class="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-surface-container-low border border-outline-variant text-on-error-container text-xs hover:bg-error-tint">Xóa nhánh này</button>' +
        '</div>';

      layout.appendChild(side);
      treeContainer.appendChild(layout);

      var nameInput = document.getElementById('sb-edit-name');
      var noteInput = document.getElementById('sb-edit-note');
      var addChildBtn = document.getElementById('sb-btn-add-child');
      var delNodeBtn = document.getElementById('sb-btn-del');

      if (nameInput) {
        nameInput.addEventListener('input', function () {
          var rowInputs = activeRow.tr.querySelectorAll('input');
          if (rowInputs[0]) rowInputs[0].value = nameInput.value;
          saveDraft();
        });
      }
      if (noteInput) {
        noteInput.addEventListener('input', function () {
          var rowInputs = activeRow.tr.querySelectorAll('input');
          if (rowInputs[1]) rowInputs[1].value = noteInput.value;
          saveDraft();
        });
      }
      if (addChildBtn) {
        addChildBtn.addEventListener('click', function () {
          activeRow.tr.insertAdjacentHTML('afterend', createRowHtml('00 Nhánh con mới', 'Mô tả ngắn nội dung lưu trữ', 'Team', activeRow.level + 1));
          sandboxSelectedRowIdx = activeRow.idx + 1;
          saveDraft();
          renderSandboxTree();
        });
      }
      if (delNodeBtn) {
        delNodeBtn.addEventListener('click', function () {
          if (tbody.querySelectorAll('tr').length <= 1) return;
          activeRow.tr.remove();
          sandboxSelectedRowIdx = Math.max(0, activeRow.idx - 1);
          saveDraft();
          renderSandboxTree();
        });
      }
    }

    function syncSandboxView() {
      renderSwitchButtons();
      if (sandboxViewMode === 'tree') {
        tableWrapper.classList.add('hidden');
        treeContainer.classList.remove('hidden');
        renderSandboxTree();
      } else {
        treeContainer.classList.add('hidden');
        tableWrapper.classList.remove('hidden');
      }
    }

    if (addRootBtn) {
      addRootBtn.addEventListener('click', function () {
        if (sandboxViewMode === 'tree') {
          sandboxSelectedRowIdx = tbody.querySelectorAll('tr').length - 1;
          renderSandboxTree();
        }
      });
    }
    templatePills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        if (sandboxViewMode === 'tree') {
          sandboxSelectedRowIdx = 0;
          renderSandboxTree();
        }
      });
    });

    syncSandboxView();
  }

  // Export action buttons
  document.querySelectorAll('.export-action').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.getAttribute('data-action');
      showToast('Đã sẵn sàng: "' + action + '" cho cấu trúc hiện tại.');
    });
  });

  // =====================================
  // 4. FLOATING CHECKLIST (THU GỌN / MỞ RỘNG)
  // =====================================
  function initFloatingChecklist() {
    var box = document.getElementById('floating-checklist');
    var toggleBtn = document.getElementById('checklist-toggle');
    var body = document.getElementById('checklist-body');
    var progress = document.getElementById('checklist-progress');
    var arrow = document.getElementById('checklist-arrow');
    if (!box || !toggleBtn || !body || !window.FOLDERFLOW_CHECKLIST) return;

    var KEY = 'folderflow_checklist_v1';
    var saved = {};
    try {
      saved = JSON.parse(window.localStorage.getItem(KEY) || '{}');
    } catch (e) {
      saved = {};
    }

    var items = window.FOLDERFLOW_CHECKLIST;

    function updateProgress() {
      var done = items.filter(function (_, i) { return !!saved[i]; }).length;
      if (progress) progress.textContent = done + '/' + items.length;
    }

    body.innerHTML = '';
    items.forEach(function (label, i) {
      var row = document.createElement('label');
      row.className = 'ff-checklist-item';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!saved[i];
      cb.addEventListener('change', function () {
        saved[i] = cb.checked;
        try {
          window.localStorage.setItem(KEY, JSON.stringify(saved));
        } catch (e) {}
        updateProgress();
      });
      var span = document.createElement('span');
      span.textContent = label;
      row.appendChild(cb);
      row.appendChild(span);
      body.appendChild(row);
    });

    toggleBtn.setAttribute('aria-controls', 'checklist-body');
    toggleBtn.setAttribute('aria-expanded', String(!box.classList.contains('is-collapsed')));

    toggleBtn.addEventListener('click', function () {
      var collapsed = box.classList.toggle('is-collapsed');
      toggleBtn.setAttribute('aria-expanded', String(!collapsed));
      if (arrow) arrow.textContent = collapsed ? '▲' : '▼';
    });

    updateProgress();
  }

  // =====================================
  // 4B. V1.4.0: NAMING BUILDER (GẮN ĐÚNG #naming-builder-slot)
  // =====================================
  var NAMING_STORAGE_KEY = 'folderflow_naming_rule_v1';
  var DEFAULT_NAMING_RULE = {
    dateFormat: 'DD MM YYYY', // 'DD MM YYYY' | 'YYYY-MM-DD'
    separator: ' ',           // ' ' | ' - ' | '_'
    defaultTag: 'Dự án',
    tokens: [
      { id: 'date', label: 'Ngày', enabled: true },
      { id: 'tag', label: '[Tag]', enabled: true },
      { id: 'name', label: 'Tên gốc', enabled: true },
      { id: 'ver', label: 'v1', enabled: false }
    ]
  };

  function loadNamingRule() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(NAMING_STORAGE_KEY) || 'null');
      if (saved && Array.isArray(saved.tokens) && saved.tokens.length) return saved;
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_NAMING_RULE));
  }

  var namingRule = loadNamingRule();

  function saveNamingRule() {
    try {
      window.localStorage.setItem(NAMING_STORAGE_KEY, JSON.stringify(namingRule));
    } catch (e) {}
  }

  function formatTodayByRule(fmt) {
    var d = new Date();
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var yyyy = String(d.getFullYear());
    return fmt === 'YYYY-MM-DD' ? (yyyy + '-' + mm + '-' + dd) : (dd + ' ' + mm + ' ' + yyyy);
  }

  function cleanBaseName(rawName, isFolder) {
    var s = String(rawName || '').normalize('NFC').replace(/\u00A0/g, ' ').trim();
    var ext = '';
    if (!isFolder) {
      var dot = s.lastIndexOf('.');
      if (dot > 0) {
        ext = s.slice(dot);
        s = s.slice(0, dot);
      }
    }
    s = s
      .replace(/((bản|ban)\s+sao\s+(của|cua)|copy\s+of)\s*[-_:]?\s*/gi, ' ')
      .replace(/(_final|_chot|không có tiêu đề|chưa có tiêu đề|untitled|new folder)/gi, ' ')
      .replace(/\s*\(\d+\)\s*$/g, '')
      .replace(/_/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!s) s = 'Tài liệu';
    return { base: s, ext: ext };
  }

  function buildSuggestedName(rawName, isFolder) {
    var cleaned = cleanBaseName(rawName, isFolder);
    var parts = [];
    namingRule.tokens.forEach(function (tk) {
      if (!tk.enabled) return;
      if (tk.id === 'date') parts.push(formatTodayByRule(namingRule.dateFormat));
      else if (tk.id === 'tag') parts.push('[' + (String(namingRule.defaultTag || '').trim() || 'Tag') + ']');
      else if (tk.id === 'name') parts.push(cleaned.base);
      else if (tk.id === 'ver') parts.push('v1');
    });
    if (!parts.length) parts.push(cleaned.base);
    return parts.join(namingRule.separator) + cleaned.ext;
  }

  window.FolderFlowNaming = {
    getRule: function () { return namingRule; },
    suggestName: buildSuggestedName
  };

  function initNamingBuilder() {
    var slot = document.getElementById('naming-builder-slot');
    var host = slot ||
      document.getElementById('view-templates') ||
      document.getElementById('screen-templates') ||
      document.querySelector('[data-screen="templates"]');
    if (!host || document.getElementById('naming-builder-card')) return;

    var card = document.createElement('div');
    card.id = 'naming-builder-card';
    card.className = 'w-full p-4 rounded-lg bg-surface-container-lowest border border-outline-variant';

    function renderBuilder() {
      var preview = buildSuggestedName('Bao_cao_su_kien_final (1).pdf', false);
      var tokensHtml = namingRule.tokens.map(function (tk, idx) {
        var chipCls = tk.enabled
          ? 'bg-primary text-on-primary border-primary'
          : 'bg-surface-container-low text-on-surface-variant border-outline-variant opacity-70';
        return '<div class="inline-flex items-center gap-1 px-2 py-1 rounded border text-xs ' + chipCls + '">' +
          '<button type="button" data-nb-left="' + idx + '" class="inline-flex items-center justify-center min-w-[28px] min-h-[28px] hover:opacity-75 disabled:opacity-30" ' + (idx === 0 ? 'disabled' : '') + ' title="Sang trái" aria-label="Di chuyển ' + escapeHtml(tk.label) + ' sang trái">◀</button>' +
          '<button type="button" data-nb-toggle="' + idx + '" class="font-mono font-medium min-h-[28px] px-1" aria-pressed="' + (tk.enabled ? 'true' : 'false') + '">' + escapeHtml(tk.label) + '</button>' +
          '<button type="button" data-nb-right="' + idx + '" class="inline-flex items-center justify-center min-w-[28px] min-h-[28px] hover:opacity-75 disabled:opacity-30" ' + (idx === namingRule.tokens.length - 1 ? 'disabled' : '') + ' title="Sang phải" aria-label="Di chuyển ' + escapeHtml(tk.label) + ' sang phải">▶</button>' +        '</div>';
      }).join('');

      card.innerHTML =
        '<div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-outline-variant">' +
          '<div>' +
            '<h3 class="font-title text-title-sm text-on-surface">Quy tắc đặt tên (Naming Builder)</h3>' +
            '<p class="text-xs text-on-surface-variant">Bấm vào thẻ để bật/tắt, dùng ◀ ▶ để đổi thứ tự. Áp dụng tự động sang cột phải tab Phân tích Drive.</p>' +
          '</div>' +
          '<button id="nb-reset-btn" type="button" class="px-2.5 py-1 rounded border border-outline-variant text-xs text-on-surface-variant hover:border-primary">Mặc định VN</button>' +
        '</div>' +
        '<div class="flex flex-wrap items-center gap-2 mb-3">' + tokensHtml + '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-3 gap-2 mb-3 text-xs">' +
          '<label class="flex flex-col gap-1">' +
            '<span class="text-on-surface-variant">Định dạng ngày</span>' +
            '<select id="nb-date-fmt" class="px-2 py-1.5 rounded border border-outline-variant bg-surface-container-low font-mono">' +
              '<option value="DD MM YYYY"' + (namingRule.dateFormat === 'DD MM YYYY' ? ' selected' : '') + '>DD MM YYYY (Mặc định VN)</option>' +
              '<option value="YYYY-MM-DD"' + (namingRule.dateFormat === 'YYYY-MM-DD' ? ' selected' : '') + '>YYYY-MM-DD (Chuẩn xếp thời gian)</option>' +
            '</select>' +
          '</label>' +
          '<label class="flex flex-col gap-1">' +
            '<span class="text-on-surface-variant">Dấu ngăn cách</span>' +
            '<select id="nb-sep" class="px-2 py-1.5 rounded border border-outline-variant bg-surface-container-low font-mono">' +
              '<option value=" "' + (namingRule.separator === ' ' ? ' selected' : '') + '>Khoảng trắng (sạch)</option>' +
              '<option value=" - "' + (namingRule.separator === ' - ' ? ' selected' : '') + '>Gạch ngang ( - )</option>' +
              '<option value="_"' + (namingRule.separator === '_' ? ' selected' : '') + '>Gạch dưới (_)</option>' +
            '</select>' +
          '</label>' +
          '<label class="flex flex-col gap-1">' +
            '<span class="text-on-surface-variant">Tag mặc định</span>' +
            '<input id="nb-tag" type="text" value="' + escapeHtml(namingRule.defaultTag) + '" class="px-2 py-1.5 rounded border border-outline-variant bg-surface-container-low font-mono" />' +
          '</label>' +
        '</div>' +
        '<div class="p-2.5 rounded bg-surface-container-low border border-outline-variant flex flex-wrap items-center justify-between gap-2">' +
          '<span class="text-xs text-on-surface-variant">Xem trước từ <code>Bao_cao_su_kien_final (1).pdf</code>:</span>' +
          '<code id="nb-preview-code" class="font-mono text-xs text-primary font-medium break-all">' + escapeHtml(preview) + '</code>' +
        '</div>';

      card.querySelectorAll('[data-nb-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = Number(btn.getAttribute('data-nb-toggle'));
          namingRule.tokens[i].enabled = !namingRule.tokens[i].enabled;
          saveNamingRule();
          renderBuilder();
          refreshInspectorIfOpen();
        });
      });
      card.querySelectorAll('[data-nb-left]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = Number(btn.getAttribute('data-nb-left'));
          if (i <= 0) return;
          var tmp = namingRule.tokens[i - 1];
          namingRule.tokens[i - 1] = namingRule.tokens[i];
          namingRule.tokens[i] = tmp;
          saveNamingRule();
          renderBuilder();
          refreshInspectorIfOpen();
        });
      });
      card.querySelectorAll('[data-nb-right]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = Number(btn.getAttribute('data-nb-right'));
          if (i >= namingRule.tokens.length - 1) return;
          var tmp = namingRule.tokens[i + 1];
          namingRule.tokens[i + 1] = namingRule.tokens[i];
          namingRule.tokens[i] = tmp;
          saveNamingRule();
          renderBuilder();
          refreshInspectorIfOpen();
        });
      });

      var dateSel = document.getElementById('nb-date-fmt');
      var sepSel = document.getElementById('nb-sep');
      var tagInput = document.getElementById('nb-tag');
      var resetBtn = document.getElementById('nb-reset-btn');

      if (dateSel) {
        dateSel.addEventListener('change', function (e) {
          namingRule.dateFormat = e.target.value;
          saveNamingRule();
          renderBuilder();
          refreshInspectorIfOpen();
        });
      }
      if (sepSel) {
        sepSel.addEventListener('change', function (e) {
          namingRule.separator = e.target.value;
          saveNamingRule();
          renderBuilder();
          refreshInspectorIfOpen();
        });
      }
      if (tagInput) {
        tagInput.addEventListener('input', function (e) {
          namingRule.defaultTag = e.target.value;
          saveNamingRule();
          var prevCode = document.getElementById('nb-preview-code');
          if (prevCode) prevCode.textContent = buildSuggestedName('Bao_cao_su_kien_final (1).pdf', false);
          refreshInspectorIfOpen();
        });
      }
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          namingRule = JSON.parse(JSON.stringify(DEFAULT_NAMING_RULE));
          saveNamingRule();
          renderBuilder();
          refreshInspectorIfOpen();
        });
      }
    }

    if (slot) {
      slot.className = 'flex flex-col gap-2 min-w-0';
      slot.innerHTML = '';
      slot.appendChild(card);
    } else {
      card.classList.add('mb-4');
      host.insertBefore(card, host.firstChild);
    }
    renderBuilder();
  }

  // =====================================
  // 5. V1.5.0: EXPORT & AUTO-ORGANIZE [PRE]
  // =====================================
  function csvCell(val) {
    var s = String(val == null ? '' : val).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function downloadTextFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function buildAuditCsv() {
    var res = currentAnalyzedResult;
    if (!res || !Array.isArray(res.items)) return null;
    var header = ['Loại', 'Cấp', 'Tên cũ', 'Tên gợi ý (V1.4)', 'Trạng thái', 'Số lỗi', 'Chi tiết lỗi', 'Dung lượng', 'Đường dẫn'];
    var lines = [header.map(csvCell).join(',')];

    res.items.forEach(function (it) {
      var suggested = window.FolderFlowNaming
        ? window.FolderFlowNaming.suggestName(it.name, it.type === 'folder')
        : it.name;
      var errText = (it.errors || []).map(function (e) {
        return typeof e === 'string' ? e : (e.label || e.msg || e.message || e.code || '');
      }).filter(Boolean).join(' | ');
      var sizeStr = it.type === 'folder' ? '' : safeFormatBytes(it.size);

      lines.push([
        it.type,
        'C' + it.depth,
        it.name,
        suggested,
        it.status,
        (it.errors || []).length,
        errText,
        sizeStr,
        it.path
      ].map(csvCell).join(','));
    });
    return '\uFEFF' + lines.join('\r\n');
  }

  function buildAuditMarkdown() {
    var res = currentAnalyzedResult;
    if (!res || !Array.isArray(res.items)) return null;
    var issues = res.items.filter(function (it) { return (it.errors || []).length > 0; });
    var today = new Date().toISOString().slice(0, 10);
    var out = [
      '# Báo cáo dọn dẹp Google Drive (' + today + ')',
      '',
      '- Tổng số mục: **' + res.items.length + '**',
      '- Số mục có lỗi / cảnh báo: **' + issues.length + '**',
      '',
      '## Top 50 mục cần ưu tiên sửa',
      '',
      '| Cấp | Loại | Tên cũ | Tên gợi ý (V1.4) | Số lỗi |',
      '| --- | --- | --- | --- | --- |'
    ];

    issues.slice(0, 50).forEach(function (it) {
      var suggested = window.FolderFlowNaming
        ? window.FolderFlowNaming.suggestName(it.name, it.type === 'folder')
        : it.name;
      var oldSafe = String(it.name || '').replace(/\|/g, '\\|').replace(/`/g, '\'');
      var newSafe = String(suggested || '').replace(/\|/g, '\\|').replace(/`/g, '\'');
      out.push('| C' + it.depth + ' | ' + it.type + ' | `' + oldSafe + '` | `' + newSafe + '` | ' + it.errors.length + ' |');
    });
    return out.join('\n');
  }

  function buildSandboxAppsScript() {
    var sbRows = (typeof readSandboxRows === 'function') ? readSandboxRows() : [];
    var cleanTree = sbRows.map(function (r) {
      return {
        name: (r.name || 'Thu muc moi').trim(),
        level: r.level || 0
      };
    });
    var jsonStr = JSON.stringify(cleanTree, null, 2);

    return [
      '/**',
      ' * FolderFlow V1.5.0 [PRE] — Tự động tạo khung thư mục trên Google Drive',
      ' * Cách dùng: Mở script.google.com -> Dự án mới -> Dán code -> Chạy hàm createFolderFlowStructure()',
      ' */',
      'const ROOT_FOLDER_NAME = "[FolderFlow] Khung thu muc moi";',
      'const DRY_RUN = true; // Đổi thành false khi đã kiểm tra Log và muốn tạo thật trên Drive',
      '',
      'const STRUCTURE = ' + jsonStr + ';',
      '',
      'function createFolderFlowStructure() {',
      '  let root = null;',
      '  if (!DRY_RUN) {',
      '    root = DriveApp.createFolder(ROOT_FOLDER_NAME);',
      '  }',
      '  const stack = {}; // lưu folder cha theo từng cấp level',
      '',
      '  STRUCTURE.forEach((item) => {',
      '    const parent = item.level === 0 ? root : (stack[item.level - 1] || root);',
      '    if (DRY_RUN) {',
      '      Logger.log("[DRY_RUN] C" + (item.level + 1) + " -> " + item.name);',
      '      return;',
      '    }',
      '    const created = parent.createFolder(item.name);',
      '    stack[item.level] = created;',
      '    Logger.log("Đã tạo: C" + (item.level + 1) + " -> " + item.name);',
      '  });',
      '',
      '  Logger.log(DRY_RUN ? "Hoàn tất chạy thử (chưa tạo folder nào)." : "Hoàn tất tạo khung trên Drive: " + root.getUrl());',
      '}'
    ].join('\n');
  }

  function openExportModal() {
    var existing = document.getElementById('ff-export-modal');
    if (existing) existing.remove();

    var prevFocus = document.activeElement;
    var hasAudit = !!(currentAnalyzedResult && Array.isArray(currentAnalyzedResult.items) && currentAnalyzedResult.items.length);
    var scriptPreview = buildSandboxAppsScript();

    var modal = document.createElement('div');
    modal.id = 'ff-export-modal';
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4';
    modal.innerHTML =
      '<div role="dialog" aria-modal="true" aria-labelledby="ff-exp-title" class="w-full max-w-2xl rounded-lg bg-surface-container-lowest border border-outline-variant shadow-xl overflow-hidden flex flex-col max-h-[88vh]">' +
        '<div class="flex items-center justify-between px-4 py-3 border-b border-outline-variant bg-surface-container-low">' +
          '<div>' +
            '<h3 id="ff-exp-title" class="font-title text-title-sm text-on-surface">Xuất báo cáo & AutoOrganize [PRE]</h3>' +
            '<p class="text-xs text-on-surface-variant">Xử lý hoàn toàn trên trình duyệt của bạn (V1.5.1).</p>' +
          '</div>' +
          '<button id="ff-exp-close" type="button" class="px-2 py-1 rounded border border-outline-variant text-xs hover:border-primary">Đóng</button>' +
        '</div>' +
        '<div class="p-4 flex flex-col gap-3 overflow-y-auto text-xs">' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
            '<button id="ff-btn-csv" type="button" ' + (hasAudit ? '' : 'disabled ') + 'class="px-3 py-2 rounded border border-outline-variant bg-surface-container-low hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed text-left">' +
              '<div class="font-medium text-on-surface">Tải bảng CSV (.csv)</div>' +
              '<div class="text-xs text-on-surface-variant">' + (hasAudit ? ('Gồm ' + currentAnalyzedResult.items.length + ' mục kèm Tên gợi ý V1.4') : 'Cần nạp file JSON ở Phân tích Drive trước') + '</div>' +
            '</button>' +
            '<button id="ff-btn-md" type="button" ' + (hasAudit ? '' : 'disabled ') + 'class="px-3 py-2 rounded border border-outline-variant bg-surface-container-low hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed text-left">' +
              '<div class="font-medium text-on-surface">Tải báo cáo Markdown (.md)</div>' +
              '<div class="text-xs text-on-surface-variant">' + (hasAudit ? 'Tóm tắt điểm & Top 50 mục cần sửa' : 'Cần nạp file JSON ở Phân tích Drive trước') + '</div>' +
            '</button>' +
          '</div>' +
          '<div class="pt-2 border-t border-outline-variant flex flex-col gap-1.5">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<span class="font-medium text-on-surface">Google Apps Script từ Bảng thử nghiệm (DRY_RUN = true)</span>' +
              '<div class="flex items-center gap-1.5">' +
                '<button id="ff-btn-copy-gs" type="button" class="px-2.5 py-1 rounded bg-primary text-on-primary text-xs">Copy Script</button>' +
                '<button id="ff-btn-dl-gs" type="button" class="px-2.5 py-1 rounded border border-outline-variant text-xs hover:border-primary">Tải .gs</button>' +
              '</div>' +
            '</div>' +
            '<textarea id="ff-gs-preview" readonly aria-label="Xem trước Google Apps Script" rows="10" class="w-full p-2.5 rounded border border-outline-variant bg-surface-container-low font-mono text-xs leading-relaxed">' + escapeHtml(scriptPreview) + '</textarea>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

    function onKeyDown(e) {
      if (e.key === 'Escape') closeModal();
    }

    function closeModal() {
      document.removeEventListener('keydown', onKeyDown);
      modal.remove();
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try { prevFocus.focus(); } catch (err) {}
      }
    }

    document.addEventListener('keydown', onKeyDown);

    var closeBtn = document.getElementById('ff-exp-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
      closeBtn.focus();
    }
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    var csvBtn = document.getElementById('ff-btn-csv');
    if (csvBtn && hasAudit) {
      csvBtn.addEventListener('click', function () {
        var csv = buildAuditCsv();
        if (csv) downloadTextFile('folderflow_report_' + new Date().toISOString().slice(0, 10) + '.csv', csv, 'text/csv;charset=utf-8');
      });
    }

    var mdBtn = document.getElementById('ff-btn-md');
    if (mdBtn && hasAudit) {
      mdBtn.addEventListener('click', function () {
        var md = buildAuditMarkdown();
        if (md) downloadTextFile('folderflow_report_' + new Date().toISOString().slice(0, 10) + '.md', md, 'text/markdown;charset=utf-8');
      });
    }

    var copyGsBtn = document.getElementById('ff-btn-copy-gs');
    if (copyGsBtn) {
      copyGsBtn.addEventListener('click', function () {
        copyToClipboard(scriptPreview, copyGsBtn, copyGsBtn, 'Đã copy!');
      });
    }

    var dlGsBtn = document.getElementById('ff-btn-dl-gs');
    if (dlGsBtn) {
      dlGsBtn.addEventListener('click', function () {
        downloadTextFile('folderflow_auto_organize.gs', scriptPreview, 'text/plain;charset=utf-8');
      });
    }
  }

  function initExportTools() {
    var btns = Array.prototype.slice.call(document.querySelectorAll('button'));
    var attached = false;
    btns.forEach(function (b) {
      var txt = (b.textContent || '').trim();
      if (txt === 'Xuất báo cáo' || txt === 'Script tạo Drive') {
        b.addEventListener('click', openExportModal);
        attached = true;
      }
    });
    if (!attached) {
      var floatBtn = document.createElement('button');
      floatBtn.type = 'button';
      floatBtn.textContent = 'Xuất V1.5';
      floatBtn.className = 'fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-4 z-40 px-3 py-1.5 rounded bg-primary text-on-primary text-xs shadow';
      floatBtn.addEventListener('click', openExportModal);
      document.body.appendChild(floatBtn);
    }
  }

  // Khởi chạy V1.5.1
  initHandbookTree();
  initFloatingChecklist();
  loadDraft();
  initSandboxViewSwitcher();
  initNamingBuilder();
  initExportTools();
})();
