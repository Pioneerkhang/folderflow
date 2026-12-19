(function () {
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

  // Mode switcher pills
  var modePills = document.querySelectorAll('.mode-pill');
  modePills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      modePills.forEach(function (p) {
        p.classList.remove('bg-surface-container-lowest', 'text-on-surface', 'border', 'border-outline-variant');
        p.classList.add('text-on-surface-variant');
        p.removeAttribute('aria-current');
      });
      pill.classList.add('bg-surface-container-lowest', 'text-on-surface', 'border', 'border-outline-variant');
      pill.classList.remove('text-on-surface-variant');
      pill.setAttribute('aria-current', 'page');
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

  // Import JSON trigger
  document.getElementById('btn-import-json').addEventListener('click', function () {
    document.getElementById('json-upload-input').click();
  });
})();
