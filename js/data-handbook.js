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
        <li>Xem cảnh báo cấu trúc, sửa mẫu bên <b>Bảng thử nghiệm</b> hoặc chỉnh quy tắc ở <b>Mẫu sẵn</b>.</li>
      </ol>
    `
  },
  {
    id: 'hb-02',
    title: '02 Lấy dữ liệu Drive',
    type: 'doc',
    summary: 'Mã copy-paste chuẩn cho Google Colab để xuất snapshot đúng schema.',
    content: `
      <p class="text-sm mb-2">Dùng Google Colab để quét nhanh toàn bộ cây thư mục Drive ra file <code>drive_snapshot.json</code>:</p>
      <pre class="bg-slate-900 text-slate-100 p-3 rounded text-xs overflow-x-auto">import os, json
from datetime import date
from google.colab import drive
drive.mount('/content/drive')

ROOT = '/content/drive/MyDrive'
SKIP_DIRS = {'.Trash', '.shortcut-targets-by-id'}
root_name = os.path.basename(ROOT.rstrip('/'))
out = {'rootName': root_name, 'exportedAt': str(date.today()), 'items': []}

for root, dirs, files in os.walk(ROOT):
  dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
  rel = os.path.relpath(root, ROOT)
  depth = 0 if rel == '.' else rel.count(os.sep) + 1
  name = root_name if rel == '.' else os.path.basename(root)
  rel_path = root_name if rel == '.' else root_name + '/' + rel.replace(os.sep, '/')
  out['items'].append({'name': name, 'path': rel_path, 'type': 'folder', 'depth': depth, 'sizeBytes': 0, 'count': 1})
  for f in files:
    fp = os.path.join(root, f)
    try: sz = os.path.getsize(fp)
    except OSError: sz = 0
    out['items'].append({'name': f, 'path': rel_path + '/' + f, 'type': 'file', 'depth': depth + 1, 'sizeBytes': sz, 'count': 1})

out_name = f"drive_snapshot_{date.today()}.json"
with open(out_name, 'w', encoding='utf-8') as w:
  json.dump(out, w, ensure_ascii=False)
print('Đã xuất:', out_name, '| Tổng mục:', len(out['items']))</pre>
      <p class="text-xs text-on-surface-variant mt-2">Mẹo: Nếu chỉ muốn quét 1 thư mục dự án, sửa biến <code>ROOT</code> trỏ thẳng tới folder đó.</p>
    `
  },
  {
    id: 'hb-03',
    title: '03 Quy tắc đặt tên',
    type: 'sheet',
    summary: 'Chuẩn tag phẳng dùng khoảng trắng, tránh chuỗi rác _final_chot.',
    content: `
      <p class="text-sm mb-2">Công thức mặc định (Việt Nam) dùng <b>khoảng trắng</b> ngăn cách:</p>
      <p class="font-mono text-xs bg-surface-container-low text-on-surface border border-outline-variant p-2 rounded">DD MM YYYY [Tag] Tên gốc</p>
      <p class="text-xs text-on-surface-variant mt-2">Nếu cần xếp tự động theo thời gian, bạn có thể đổi sang <code>YYYY-MM-DD</code> trong Naming Builder ở tab <b>Mẫu sẵn</b>.</p>
      <p class="text-sm mt-2">Tránh các từ khóa rác: <code>_final</code>, <code>_chot</code>, <code>_chốt</code>, <code>New Folder</code>, <code>Thư mục mới</code>, <code>Untitled</code>.</p>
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
        <li><b>Docs / Sheets / Slides / Forms:</b> Các tệp Google Workspace chuẩn (dung lượng hiển thị có thể là 0 B).</li>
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
        <li>File <code>.json</code> tải lên chỉ nằm trong RAM — <b>tải lại trang hoặc đóng tab là xóa sạch</b>.</li>
        <li><code>localStorage</code> chỉ lưu cấu hình giao diện, quy tắc đặt tên, checklist và bản nháp bảng thử nghiệm.</li>
        <li>Mọi script Google Apps Script tạo folder đều bật sẵn <code>DRY_RUN = true</code> mặc định để in log thử trước khi tạo thật.</li>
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
        <li><b>Lệch dung lượng 1000 vs 1024:</b> Google One thường hiển thị theo hệ thập phân (1000), khác phép chia nhị phân (1024) trên máy.</li>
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
