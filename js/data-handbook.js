window.FOLDERFLOW_HANDBOOK = [
  {
    id: 'hb-01',
    title: '01 Bắt đầu nhanh',
    type: 'folder',
    summary: 'Quy trình 3 bước sử dụng FolderFlow gọn nhẹ ngay trên trình duyệt.',
    content: `
      <ol class="list-decimal pl-5 space-y-1 text-sm">
        <li>Chạy script lấy snapshot Drive để xuất file <code>.json</code>.</li>
        <li>Tải file <code>.json</code> lên tab <b>Phân tích Drive</b> (chỉ xử lý trong RAM).</li>
        <li>Xem cảnh báo cấu trúc, sửa mẫu bên <b>Bảng thử nghiệm</b> hoặc <b>Mẫu sẵn</b>.</li>
      </ol>
    `
  },
  {
    id: 'hb-02',
    title: '02 Lấy dữ liệu Drive',
    type: 'doc',
    summary: 'Mã copy-paste cho Google Colab hoặc Google Apps Script (GAS).',
    content: `
      <p class="text-sm mb-2">Dùng Google Colab để quét nhanh toàn bộ cây thư mục Drive ra file <code>drive_snapshot.json</code>:</p>
      <pre class="bg-slate-900 text-slate-100 p-3 rounded text-xs overflow-x-auto">import os, json
from datetime import date
from google.colab import drive
drive.mount('/content/drive')

ROOT = '/content/drive/MyDrive'
out = {'scanned_at': str(date.today()), 'items': []}
for root, dirs, files in os.walk(ROOT):
  depth = root.replace(ROOT, '').count(os.sep)
  out['items'].append({'path': root, 'type': 'folder', 'depth': depth, 'size': 0})
  for f in files:
    fp = os.path.join(root, f)
    try: sz = os.path.getsize(fp)
    except OSError: sz = 0
    out['items'].append({'path': fp, 'type': 'file', 'depth': depth + 1, 'size': sz})

with open(f'drive_snapshot_{date.today()}.json', 'w', encoding='utf-8') as w:
  json.dump(out, w, ensure_ascii=False)</pre>
      <p class="text-xs text-slate-400 mt-2">Mẹo: Nếu chỉ muốn quét 1 thư mục dự án, sửa biến <code>ROOT</code> trỏ thẳng tới folder đó.</p>
    `
  },
  {
    id: 'hb-03',
    title: '03 Quy tắc đặt tên',
    type: 'sheet',
    summary: 'Chuẩn tag phẳng dùng khoảng trắng, tránh chuỗi rác _final_chot.',
    content: `
      <p class="text-sm mb-2">Công thức chuẩn dùng <b>khoảng trắng</b> ngăn cách:</p>
      <p class="font-mono text-xs bg-slate-800 p-2 rounded">[YYYY-MM] [Tag] [Tên dự án] [Loại tài liệu] [Phiên bản]</p>
      <p class="text-sm mt-2">Tránh các từ khóa rác: <code>_final</code>, <code>_chot</code>, <code>New Folder</code>, <code>Untitled</code>.</p>
    `
  },
  {
    id: 'hb-04',
    title: '04 Phân loại Workspace',
    type: 'slide',
    summary: 'Phân biệt nhanh loại tệp bằng icon (chỉ mô phỏng khung, không soạn thảo).',
    content: `
      <ul class="list-disc pl-5 space-y-1 text-sm">
        <li><b>Folder:</b> Nhóm chứa tài liệu.</li>
        <li><b>Docs / Sheets / Slides / Forms:</b> Các tệp Google Workspace chuẩn.</li>
        <li><b>File:</b> Ảnh, PDF, video, zip…</li>
      </ul>
    `
  },
  {
    id: 'hb-05',
    title: '05 Chốt an toàn và bảo mật',
    type: 'form',
    summary: 'Dữ liệu chỉ nằm trên trình duyệt, mọi script sinh ra đều có DRY_RUN.',
    content: `
      <ul class="list-disc pl-5 space-y-1 text-sm">
        <li>File <code>.json</code> tải lên chỉ nằm trong RAM — <b>tắt trình duyệt là mất sạch</b>.</li>
        <li>Mọi script Python / GAS tạo folder đều bật sẵn <code>DRY_RUN = true</code> mặc định để in thử trước khi tạo thật.</li>
        <li>Không bao giờ sinh lệnh xóa hay ghi đè file cũ.</li>
      </ul>
    `
  },
  {
    id: 'hb-06',
    title: '06 Lỗi thường gặp',
    type: 'file',
    summary: 'Giải thích chênh lệch dung lượng với Google One, Thùng rác và folder chia sẻ.',
    content: `
      <ul class="list-disc pl-5 space-y-1 text-sm">
        <li><b>Lệch dung lượng 1000 vs 1024:</b> Google One thường hiển thị khác với phép chia nhị phân (1024) trên máy.</li>
        <li><b>Thùng rác:</b> File chưa xóa vĩnh viễn vẫn chiếm dung lượng Google One.</li>
        <li><b>Folder được chia sẻ:</b> File bạn tải lên thư mục do người khác làm chủ vẫn tính vào dung lượng tài khoản của bạn.</li>
      </ul>
    `
  }
];

window.FOLDERFLOW_CHECKLIST = [
  'Lấy file drive_snapshot.json từ Colab hoặc GAS',
  'Tải file .json vào tab Phân tích Drive',
  'Kiểm tra tổng số mục và dung lượng',
  'Đối chiếu quy tắc đặt tên ở tab Mẫu sẵn',
  'Thử phác thảo cấu trúc ở Bảng thử nghiệm'
];
