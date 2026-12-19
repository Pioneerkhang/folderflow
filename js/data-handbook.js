/* FolderFlow — js/data-handbook.js (v1.5.1)
 * Đồng bộ design tokens tailwind-config.js, index.html & analyzer.js v1.5.1
 */
window.FOLDERFLOW_HANDBOOK = [
  {
    id: 'hb-01',
    title: '01 Bắt đầu nhanh',
    type: 'folder',
    summary: 'Quy trình 3 bước sử dụng FolderFlow gọn nhẹ ngay trên trình duyệt.',
    content: `
      <ol class="list-decimal pl-5 space-y-1 text-sm">
        <li>Chạy script lấy snapshot Drive để xuất file <code>.json</code>.</li>
        <li>Bấm <b>Nạp file JSON</b> (hoặc <b>Chọn file .json</b>) tại tab <b>Phân tích Drive</b> (file chỉ xử lý trong RAM).</li>
        <li>Xem cảnh báo cấu trúc, tùy chỉnh quy tắc ở tab <b>Mẫu sẵn</b>, phác thảo lại ở <b>Bảng thử nghiệm</b> và tick dần ở hộp <b>Checklist</b> góc phải dưới.</li>
      </ol>
    `
  },
  {
    id: 'hb-02',
    title: '02 Lấy dữ liệu Drive',
    type: 'doc',
    summary: 'Mã copy-paste cho Google Colab xuất đúng chuẩn đường dẫn "MyDrive > ...".',
    content: `
      <p class="text-sm mb-2">Dùng Google Colab để quét cây thư mục Drive ra file <code>drive_snapshot_YYYY-MM-DD.json</code>:</p>
      <pre class="bg-slate-900 text-slate-100 p-3 rounded text-xs leading-relaxed whitespace-pre overflow-x-auto">import os, json
from datetime import date
from google.colab import drive
drive.mount('/content/drive')

ROOT = '/content/drive/MyDrive'
ROOT_NAME = 'MyDrive'
out = {'rootName': ROOT_NAME, 'scanned_at': str(date.today()), 'items': []}

for root, dirs, files in os.walk(ROOT):
  dirs.sort()
  files.sort()
  rel = os.path.relpath(root, ROOT)
  parts = [] if rel == '.' else rel.split(os.sep)
  depth = len(parts)
  folder_path = ' &gt; '.join([ROOT_NAME] + parts)
  out['items'].append({
    'name': ROOT_NAME if not parts else parts[-1],
    'path': folder_path,
    'type': 'folder',
    'depth': depth,
    'size': 0
  })
  for f in files:
    fp = os.path.join(root, f)
    try: sz = os.path.getsize(fp)
    except OSError: sz = 0
    out['items'].append({
      'name': f,
      'path': folder_path + ' &gt; ' + f,
      'type': 'file',
      'depth': depth + 1,
      'size': sz
    })

out_name = f'drive_snapshot_{date.today()}.json'
with open(out_name, 'w', encoding='utf-8') as w:
  json.dump(out, w, ensure_ascii=False)
print('Đã xuất:', out_name, '| Tổng mục:', len(out['items']))</pre>
      <p class="text-xs text-on-surface-variant mt-2">Mẹo: Nếu chỉ muốn quét 1 thư mục dự án, đổi <code>ROOT</code> trỏ thẳng tới thư mục đó và cập nhật <code>ROOT_NAME</code> tương ứng.</p>
    `
  },
  {
    id: 'hb-03',
    title: '03 Quy tắc đặt tên',
    type: 'sheet',
    summary: 'Chuẩn tag phẳng dùng khoảng trắng, tránh chuỗi rác _final, _chot, (1).',
    content: `
      <p class="text-sm mb-2">Công thức mặc định trong <b>Naming Builder</b> (tab Mẫu sẵn) dùng <b>khoảng trắng</b> ngăn cách:</p>
      <p class="font-mono text-xs bg-surface-container-low text-on-surface border border-outline-variant p-2 rounded">DD MM YYYY [Tag] Tên gốc</p>
      <p class="text-xs text-on-surface-variant mt-1.5">Có thể đổi sang <code>YYYY-MM-DD</code> hoặc bật thêm thẻ <code>v1</code> trong tab <b>Mẫu sẵn</b>. FolderFlow tự quét chuẩn NFC nên bắt được cả tên tiếng Việt lưu dạng tách dấu.</p>
      <p class="text-sm mt-2">Tránh các từ khóa rác: <code>_final</code>, <code>_chot</code>/<code>_chốt</code>, <code>New Folder</code>, <code>Untitled</code>, <code>Copy of</code>, <code>Bản sao của</code>, <code>không có tiêu đề</code>, <code>chưa có tiêu đề</code> và đuôi <code>(1)</code>.</p>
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
        <li><b>image-bundle:</b> Gói ảnh đã gộp (<code>[N ảnh đã gộp]</code>) — vẫn tính đủ số lượng <code>N</code> khi kiểm tra thư mục quá tải (&gt; 400 mục).</li>
        <li><b>File:</b> Ảnh lẻ, PDF, video, file nén…</li>
      </ul>
    `
  },
  {
    id: 'hb-05',
    title: '05 Chốt an toàn và bảo mật',
    type: 'form',
    summary: 'Dữ liệu chỉ nằm trên trình duyệt, mọi script tạo folder đều bật DRY_RUN.',
    content: `
      <ul class="list-disc pl-5 space-y-1 text-sm">
        <li>File <code>.json</code> tải lên chỉ nằm trong RAM — <b>tắt hoặc tải lại trang là xóa khỏi bộ nhớ</b>.</li>
        <li>Chỉ các tùy chọn nhỏ (ghim cấp 1, quy tắc đặt tên, checklist và bản nháp Sandbox) mới lưu trong <code>localStorage</code> trên máy bạn.</li>
        <li>Mọi script Google Apps Script tạo folder xuất ra đều bật sẵn <code>DRY_RUN = true</code> mặc định để chạy thử Log trước khi tạo thật.</li>
        <li>FolderFlow không bao giờ sinh lệnh xóa hay ghi đè file cũ.</li>
      </ul>
    `
  },
  {
    id: 'hb-06',
    title: '06 Lỗi thường gặp',
    type: 'file',
    summary: 'Giải thích chênh lệch dung lượng Google One, Thùng rác, folder chia sẻ và cảnh báo trùng.',
    content: `
      <ul class="list-disc pl-5 space-y-1 text-sm">
        <li><b>Lệch dung lượng 1000 vs 1024:</b> Google One thường hiển thị theo hệ thập phân (1000), khác với phép chia nhị phân (1024) trên công cụ quét.</li>
        <li><b>Thùng rác:</b> File chưa xóa vĩnh viễn vẫn chiếm dung lượng Google One.</li>
        <li><b>Folder được chia sẻ:</b> File bạn tải lên thư mục do người khác làm chủ vẫn tính vào dung lượng tài khoản của bạn.</li>
        <li><b>Nghi ngờ trùng dung lượng:</b> Công cụ mới so bằng kích thước byte (≥ 1 MB, bỏ qua gói ảnh nhiều tấm) chứ chưa băm MD5 — hãy mở kiểm tra nội dung trước khi xóa bản đuôi <code>(1)</code>.</li>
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
