(function () {
  // =====================================
  // 0. CHUYỂN CHẾ ĐỘ (HEADER TABS)
  // =====================================
  var viewAudit = document.getElementById('view-audit');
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

    if (mode === 'sandbox' || mode === 'templates') {
      viewAudit.setAttribute('hidden', '');
      viewSandbox.removeAttribute('hidden');
      headerFileName.textContent = 'sandbox_draft.json';
      headerFileIcon.textContent = 'edit_note';
    } else {
      viewSandbox.setAttribute('hidden', '');
      viewAudit.removeAttribute('hidden');
      headerFileName.textContent = 'drive_snapshot.json';
      headerFileIcon.textContent = 'description';
    }
  }

  modePills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      switchMode(pill.getAttribute('data-mode'));
    });
  });

  // Import JSON trigger
  document.getElementById('btn-import-json').addEventListener('click', function () {
    document.getElementById('json-upload-input').click();
  });

  // =====================================
  // 1. MÀN HÌNH 1: PHÂN TÍCH DRIVE (AUDIT)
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
      suggestedName: '2026-09_Beevent_Caption',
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
      suggestedName: '2026-12-05_Beevent_KichBan',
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
      suggestedName: '2026-09_ChạmCrew_Budget_v02.xlsx',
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
      suggestedName: '05 Trạm nhận ảnh nhanh/2026-09_RAW_Day1',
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
    if (!data) return;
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

  // Preset toggles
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

  // Accept / Dismiss inspector actions
  document.getElementById('btn-accept-suggestion').addEventListener('click', function () {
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

  document.getElementById('btn-dismiss-suggestion').addEventListener('click', function () {
    feedbackTextEl.textContent = 'Đã bỏ qua cảnh báo cho mục này.';
    feedbackEl.removeAttribute('hidden');
  });

  // =====================================
  // 2. MÀN HÌNH 2: BẢNG THỬ NGHIỆM (SANDBOX)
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
      // Bỏ qua lỗi khi chạy trong sandbox không hỗ trợ localStorage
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
      tr.insertAdjacentHTML('afterend', createRowHtml('00_ThuMucConMoi', 'Mô tả ngắn những gì được phép lưu ở đây', 'Team', 1));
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
      ['02 Các dự án đang chạy', 'Mỗi sự kiện 1 thư mục con đặt tên theo YYYY-MM_TênSựKiện', 'Leader', 0],
      ['2026-09_Beevent', 'Kịch bản MC, danh sách khách mời & file chạy chương trình', 'Content', 1],
      ['01_AnhChinhMau', 'Chỉ up ảnh đã chỉnh màu, không up file gốc', 'Media', 2],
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
})();
