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
      headerFileName.textContent = 'naming_presets.json';
      headerFileIcon.textContent = 'style';
    } else if (mode === 'sandbox') {
      if (viewSandbox) viewSandbox.removeAttribute('hidden');
      headerFileName.textContent = 'sandbox_draft.json';
      headerFileIcon.textContent = 'edit_note';
    } else {
      if (viewAudit) viewAudit.removeAttribute('hidden');
      headerFileName.textContent = uploadedFiles.length > 0 ? uploadedFiles[0].name : 'drive_snapshot.json';
      headerFileIcon.textContent = 'description';
    }
  }

  modePills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      switchMode(pill.getAttribute('data-mode'));
    });
  });

  // =====================================
  // 1. QUẢN LÝ FILE .JSON TRÊN RAM + SPINNER
  // =====================================
  var uploadedFiles = [];
  var headerUploadInput = document.getElementById('json-upload-input');
  var panelUploadInput = document.getElementById('json-file-input');
  var uploadListEl = document.getElementById('uploaded-file-list');
  var uploadSpinnerEl = document.getElementById('upload-spinner');

  function formatBytes1024(bytes) {
    if (!bytes) return '0 B';
    var k = 1024;
    var sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(i > 1 ? 2 : 0) + ' ' + sizes[i];
  }

  function renderUploadedFiles() {
    if (!uploadListEl) return;
    uploadListEl.innerHTML = uploadedFiles.map(function (f) {
      return '<li class="flex items-center justify-between gap-2 px-2 py-1 rounded bg-surface-container-low border border-outline-variant">' +
        '<span class="truncate">' + f.name + '</span>' +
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

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function rerunAnalysis(keepSelectedId) {
    if (!lastRawJson || !window.FolderFlowAnalyzer) return;
    var result = window.FolderFlowAnalyzer.analyze(lastRawJson, auditPrefs);
    updateDashboardMetrics(result.metrics);
    renderAnalyzedTree(result, keepSelectedId);
  }

  function filterAnalyzedItems(items, mode) {
    if (mode === 'issues') return items.filter(function (it) { return it.errors.length > 0; });
    if (mode === 'root-file') return items.filter(function (it) { return it.type !== 'folder' && it.depth === 1; });
    if (mode === 'naming') {
      return items.filter(function (it) {
        return it.flags ? (it.flags.badName || it.flags.format) : it.errors.some(function (e) { return e.indexOf('từ khóa') !== -1 || e.indexOf('gạch dưới') !== -1; });
      });
    }
    if (mode === 'overloaded') {
      return items.filter(function (it) {
        return it.flags ? it.flags.overloaded : it.errors.some(function (e) { return e.indexOf('quá tải') !== -1; });
      });
    }
    if (mode === 'duplicate') {
      return items.filter(function (it) {
        return it.flags ? it.flags.duplicate : it.errors.some(function (e) { return e.indexOf('trùng') !== -1; });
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
        desc: flags.duplicate ? ('Trùng ' + window.FolderFlowAnalyzer.formatBytes1024(it.size) + ' với ' + (it.dupMatches ? it.dupMatches.length : 1) + ' tệp khác') : 'Đạt',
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
        '<span class="w-2.5 h-2.5 rounded-full ' + dot + ' mt-1 shrink-0"></span>' +
        '<div class="min-w-0">' +
          '<div class="text-xs font-medium text-on-surface">' + c.label + '</div>' +
          '<div class="text-[11px] opacity-85 break-words">' + escapeHtml(c.desc) + '</div>' +
        '</div>' +
      '</li>';
    }).join('');

    // Bước tiếp theo nên làm
    var nextSteps = [];
    if (flags.rootFile) {
      nextSteps.push('Di chuyển vào thư mục nhóm tương ứng, hoặc bấm <strong>Giữ ở cấp 1</strong> nếu cố tình để ngoài.');
    }
    if (flags.badName) {
      nextSteps.push('Đổi tên theo chuẩn <code>DD MM YYYY [Tag] Tên</code> (sẽ tự động gợi ý ở V1.4).');
    }
    if (flags.format) {
      nextSteps.push('Thay dấu gạch dưới <code>_</code> nối dài bằng khoảng trắng.');
    }
    if (flags.duplicate && it.dupMatches && it.dupMatches.length) {
      var dupList = it.dupMatches.map(function (d) {
        return '<li class="font-mono text-[11px] break-all">• ' + escapeHtml(d.path) + '</li>';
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
          '<span class="material-symbols-outlined text-[14px]">push_pin</span>' +
          '<span>' + (it.pinnedRoot ? 'Bỏ ghim cấp 1' : 'Giữ ở cấp 1 (Bỏ qua lỗi)') + '</span>' +
        '</button>'
      : '';

    var driveSearchUrl = 'https://drive.google.com/drive/search?q=' + encodeURIComponent(it.name);

    inspectorEl.innerHTML =
      '<div class="flex flex-col gap-2 pb-3 border-b border-outline-variant">' +
        '<span class="font-mono text-mono-xs text-primary uppercase">' + escapeHtml(it.type) + ' · cấp ' + it.depth + '</span>' +
        '<h2 class="font-headline text-headline-md text-on-surface break-words">' + escapeHtml(it.name) + '</h2>' +
        '<code class="font-mono text-mono-xs bg-surface-container-low p-2 rounded border border-outline-variant break-all">' + escapeHtml(it.path) + '</code>' +
        '<div class="flex flex-col gap-1.5 mt-1">' +
          '<button id="btn-copy-name" type="button" class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm hover:opacity-90">' +
            '<span class="material-symbols-outlined text-[14px]">content_copy</span>' +
            '<span>Copy tên file để tìm</span>' +
          '</button>' +
          '<a href="' + driveSearchUrl + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:border-primary">' +
            '<span class="material-symbols-outlined text-[14px]">open_in_new</span>' +
            '<span>Mở tìm trên Google Drive</span>' +
          '</a>' +
          pinBtnHtml +
        '</div>' +
      '</div>' +
      '<div class="flex flex-col gap-2 mt-2">' +
        '<h3 class="font-title text-title-sm text-on-surface">5 tiêu chí kiểm tra (' + it.errors.length + ' lưu ý)</h3>' +
        '<ul class="flex flex-col gap-1.5">' + lampsHtml + '</ul>' +
      '</div>' +
      nextStepHtml;

    var copyBtn = document.getElementById('btn-copy-name');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        navigator.clipboard.writeText(it.name).then(function () {
          copyBtn.querySelector('span:last-child').textContent = 'Đã copy tên file!';
        });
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
    var filtered = filterAnalyzedItems(allItems, currentFilter);
    var issueCount = allItems.filter(function (it) { return it.errors.length > 0; }).length;
    var rootFileCount = allItems.filter(function (it) { return it.type !== 'folder' && it.depth === 1; }).length;

    auditTreeEl.innerHTML = '';

    // Thanh tiêu đề + 3 nút lọc nhanh + công tắc bỏ qua cấp 1
    var header = document.createElement('div');
    header.className = 'flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 mb-2 rounded bg-surface-container-low border border-outline-variant text-xs';

    var info = document.createElement('span');
    info.className = 'font-medium text-on-surface';
    info.textContent = 'Đang xem: ' + filtered.length + ' / ' + allItems.length + ' mục (cấp 0–10)';
    header.appendChild(info);

    var controls = document.createElement('div');
    controls.className = 'flex flex-wrap items-center gap-2';

    var toggleLabel = document.createElement('label');
    toggleLabel.className = 'inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-on-surface-variant select-none';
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
      b.className = active
        ? 'px-2 py-1 rounded bg-primary text-on-primary font-label text-[11px]'
        : 'px-2 py-1 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:border-primary font-label text-[11px]';
      b.textContent = opt[1];
      b.addEventListener('click', function () {
        currentFilter = opt[0];
        renderAnalyzedTree(result, selectedItemId);
      });
      filterGroup.appendChild(b);
    });

    controls.appendChild(filterGroup);
    header.appendChild(controls);
    auditTreeEl.appendChild(header);

    var list = document.createElement('div');
    list.className = 'flex flex-col gap-0.5 max-h-[68vh] overflow-y-auto pr-1';

    if (!filtered.length) {
      list.innerHTML = '<p class="p-4 text-sm text-on-surface-variant text-center">Không có mục nào thuộc bộ lọc này.</p>';
      auditTreeEl.appendChild(list);
      return;
    }

    filtered.forEach(function (it) {
      var pad = currentFilter === 'all' ? it.depth * 14 : 0;
      var dotClass = it.status === 'ok' ? 'bg-success-dot' : (it.status === 'warn' ? 'bg-warning-dot' : 'bg-error-dot');
      var icon = it.type === 'folder' ? 'folder' : 'description';
      var errBadge = it.errors.length > 1
        ? '<span class="px-1.5 py-0.5 rounded bg-error-tint text-on-error-container font-mono text-[10px] shrink-0">' + it.errors.length + ' lỗi</span>'
        : '';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.style.paddingLeft = (10 + pad) + 'px';
      btn.className = 'w-full text-left flex items-center justify-between gap-2 pr-2.5 py-1.5 rounded hover:bg-surface-container-low text-sm' +
        (keepSelectedId && it.id === keepSelectedId ? ' bg-surface-container-low border border-outline-variant' : '');
      btn.innerHTML =
        '<div class="flex items-center gap-2 min-w-0">' +
          '<span class="material-symbols-outlined text-[16px] text-primary shrink-0">' + icon + '</span>' +
          '<span class="font-mono text-mono-xs text-on-surface truncate">' + escapeHtml(it.name) + '</span>' +
        '</div>' +
        '<div class="flex items-center gap-2 shrink-0">' +
          errBadge +
          '<span class="font-mono text-[10px] text-on-surface-variant">C' + it.depth + '</span>' +
          (it.type !== 'folder' ? '<span class="font-mono text-[10px] text-on-surface-variant">' + window.FolderFlowAnalyzer.formatBytes1024(it.size) + '</span>' : '') +
          '<span class="w-2 h-2 rounded-full ' + dotClass + '"></span>' +
        '</div>';

      btn.addEventListener('click', function () {
        renderInspector(it);
      });

      list.appendChild(btn);
    });

    auditTreeEl.appendChild(list);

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

  document.getElementById('btn-import-json').addEventListener('click', function () {
    if (headerUploadInput) headerUploadInput.click();
  });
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
    pathEl.textContent = data.path;
    suggestedNameEl.textContent = data.suggestedName;
    targetFolderEl.textContent = data.targetFolder;
    errorsEl.innerHTML = data.errors.map(function (err) {
      return '<li class="flex items-start gap-2 p-2.5 rounded bg-error-tint border border-error-container">' +
        '<span class="material-symbols-outlined text-[16px] text-error-dot mt-0.5 shrink-0" aria-hidden="true">close</span>' +
        '<span class="font-body text-body-sm text-on-error-container" data-design-text-token="body-sm">' + err + '</span>' +
        '</li>';
    }).join('');
    feedbackEl.setAttribute('hidden', '');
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
          '<span class="font-body text-body-sm text-on-surface truncate">' + item.title + '</span>' +
        '</div>' +
        '<span class="font-mono text-mono-xs text-on-surface-variant shrink-0">' + item.type + '</span>';

      btn.addEventListener('click', function () {
        listBox.querySelectorAll('.hb-row').forEach(function (r) {
          r.classList.remove('bg-surface-container-low', 'border', 'border-outline-variant');
        });
        btn.classList.add('bg-surface-container-low', 'border', 'border-outline-variant');
        inspectorEl.innerHTML =
          '<div class="flex flex-col gap-2 pb-3 border-b border-outline-variant">' +
            '<span class="font-mono text-mono-xs text-primary uppercase">' + item.type + '</span>' +
            '<h2 class="font-headline text-headline-md text-on-surface">' + item.title + '</h2>' +
            '<p class="font-body text-body-sm text-on-surface-variant">' + item.summary + '</p>' +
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

  // Preset toggles (đang nằm bên tab Mẫu sẵn)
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
        thumb.classList.remove('translate-x-0.5', 'bg-surface-container-lowest', 'border', 'border-outline');
        thumb.classList.add('translate-x-4.5', 'bg-on-primary');
      } else {
        btn.classList.remove('bg-primary');
        btn.classList.add('bg-surface-container-high', 'border', 'border-outline-variant');
        thumb.classList.remove('translate-x-4.5', 'bg-on-primary');
        thumb.classList.add('translate-x-0.5', 'bg-surface-container-lowest', 'border', 'border-outline');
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
      scoreValEl.textContent = String(score);
      scoreBarEl.style.width = score + '%';
      rootMetricEl.textContent = String(rootFiles);
      namingMetricEl.textContent = String(namingErrors);
      feedbackTextEl.textContent = 'Đã chuyển "' + (nodeData[currentId] ? nodeData[currentId].suggestedName : '') + '" vào thư mục đích.';
      feedbackEl.removeAttribute('hidden');
    });
  }
  if (dismissBtn) {
    dismissBtn.addEventListener('click', function () {
      feedbackTextEl.textContent = 'Đã bỏ qua cảnh báo cho mục này.';
      feedbackEl.removeAttribute('hidden');
    });
  }

  // =====================================
  // 3. MÀN HÌNH 3: BẢNG THỬ NGHIỆM (SANDBOX)
  // =====================================
  var tbody = document.getElementById('sandbox-table-body');
  var toast = document.getElementById('sandbox-toast');
  var toastText = document.getElementById('sandbox-toast-text');

  function showToast(msg) {
    toastText.textContent = msg;
    toast.removeAttribute('hidden');
  }

  document.getElementById('sandbox-toast-close').addEventListener('click', function () {
    toast.setAttribute('hidden', '');
  });

  function saveDraft() {
    try {
      var draftRows = [];
      tbody.querySelectorAll('tr').forEach(function (tr) {
        var inputs = tr.querySelectorAll('input');
        if (inputs.length >= 2) {
          draftRows.push({ name: inputs[0].value, note: inputs[1].value });
        }
      });
      window.localStorage.setItem('folderflow_sandbox_draft', JSON.stringify(draftRows));
    } catch (e) {
      // Bỏ qua lỗi khi chạy trong môi trường không hỗ trợ localStorage
    }
  }

  function createRowHtml(name, note, owner, indentLevel) {
    var indentClass = indentLevel === 1 ? 'pl-7 border-l-2 border-outline-variant ml-2' : (indentLevel >= 2 ? 'pl-12 border-l-2 border-outline-variant ml-2' : '');
    return '<tr class="group hover:bg-surface-container-low/60 transition-colors duration-state-change ease-state-change">' +
      '<td class="py-2 pl-4 pr-3">' +
        '<div class="flex items-center gap-2 ' + indentClass + '">' +
          '<span class="material-symbols-outlined text-[16px] text-outline cursor-grab shrink-0" aria-hidden="true">drag_indicator</span>' +
          '<span class="w-2 h-2 rounded-full bg-primary shrink-0" aria-hidden="true"></span>' +
          '<span class="material-symbols-outlined text-[18px] text-primary shrink-0" style="font-variation-settings: \'FILL\' 1;" aria-hidden="true">folder</span>' +
          '<input type="text" value="' + name + '" aria-label="Tên thư mục" class="w-full bg-transparent border border-transparent hover:border-outline-variant focus:border-primary focus:bg-surface-container-lowest rounded-sm px-1.5 py-1 font-mono text-mono-sm text-on-surface focus:outline-none" />' +
        '</div>' +
      '</td>' +
      '<td class="py-2 px-3">' +
        '<input type="text" value="' + note + '" aria-label="Ghi chú nội dung" class="w-full bg-transparent border border-transparent hover:border-outline-variant focus:border-primary focus:bg-surface-container-lowest rounded-sm px-1.5 py-1 font-body text-body-sm text-on-surface-variant focus:text-on-surface focus:outline-none" />' +
      '</td>' +
      '<td class="py-2 px-3">' +
        '<span class="inline-flex items-center px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface font-label text-label-sm" data-design-text-token="label-sm">' + owner + '</span>' +
      '</td>' +
      '<td class="py-2 pl-3 pr-4">' +
        '<div class="flex items-center justify-end gap-1">' +
          '<button type="button" title="Thêm thư mục con" aria-label="Thêm thư mục con" class="btn-add-child inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-state-change ease-state-change">' +
            '<span class="material-symbols-outlined text-[17px]" aria-hidden="true">add</span>' +
          '</button>' +
          '<button type="button" title="Xóa dòng" aria-label="Xóa dòng" class="btn-delete-row inline-flex items-center justify-center w-7 h-7 rounded-sm text-on-surface-variant hover:bg-error-tint hover:text-error-dot transition-colors duration-state-change ease-state-change">' +
            '<span class="material-symbols-outlined text-[17px]" aria-hidden="true">delete_outline</span>' +
          '</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }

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

  document.getElementById('btn-add-root').addEventListener('click', function () {
    tbody.insertAdjacentHTML('beforeend', createRowHtml('05 Thư mục mới', 'Ghi chú quy tắc đặt tên và nội dung lưu trữ', 'Admin', 0));
    saveDraft();
  });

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

    toggleBtn.addEventListener('click', function () {
      var collapsed = box.classList.toggle('is-collapsed');
      if (arrow) arrow.textContent = collapsed ? '▲' : '▼';
    });

    updateProgress();
  }

  // Khởi chạy V1.1.0
  initHandbookTree();
  initFloatingChecklist();
})();
