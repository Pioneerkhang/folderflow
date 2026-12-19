window.FolderFlowAnalyzer = (function () {
  var BAD_NAME_REGEX = /(_final|_chot|_chốt|new folder|thư mục mới|thu muc moi|untitled|copy of|bản sao của|ban sao cua|bản sao|ban sao|không có tiêu đề|khong co tieu de|chưa có tiêu đề|chua co tieu de|\(\d+\)\s*(?=\.[^.]+$|$))/i;
  var TOO_MANY_UNDERSCORES = /_.*_.*_/;

  function formatBytes1024(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1) return '0 B';
    var k = 1024;
    var sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = Math.min(sizes.length - 1, Math.floor(Math.log(b) / Math.log(k)));
    return (b / Math.pow(k, i)).toFixed(i > 1 ? 2 : 0) + ' ' + sizes[i];
  }

  function normalizePath(p) {
    return String(p || '').replace(/[\\/]+$/, '').trim();
  }

  function getItemSize(it) {
    var raw = it && it.sizeBytes != null ? it.sizeBytes : (it ? it.size : 0);
    var n = Number(raw);
    return (!isNaN(n) && n > 0) ? n : 0;
  }

  function getItemCount(it) {
    var c = Number(it && it.count);
    return (!isNaN(c) && c > 0) ? Math.floor(c) : 1;
  }

  function isFolderItem(it) {
    return !!(it && (it.type === 'folder' || it.mimeType === 'application/vnd.google-apps.folder'));
  }

  function getItemName(it) {
    if (it && it.name) return String(it.name).normalize('NFC');
    var p = normalizePath(it && it.path);
    var parts = p.split(/\s*>\s*|[\\/]+/).filter(Boolean);
    return parts.length ? parts[parts.length - 1].normalize('NFC') : 'unnamed';
  }

  function getItemPath(it, name) {
    var p = normalizePath(it && it.path);
    return p ? p.normalize('NFC') : name;
  }

  function getParentPath(it, fullPath) {
    var p = normalizePath(fullPath);
    var idx = p.lastIndexOf(' > ');
    if (idx > 0) return p.slice(0, idx);
    var lastSep = Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\'));
    if (lastSep > 0) return p.slice(0, lastSep);
    return (it && it.parent) ? normalizePath(it.parent) : 'ROOT';
  }

  function analyze(rawJson, options) {
    options = options || {};
    var ignoreRootCheck = !!options.ignoreRootCheck;
    var pinnedRootPaths = options.pinnedRootPaths || {};

    var items = Array.isArray(rawJson)
      ? rawJson
      : (rawJson && Array.isArray(rawJson.items) ? rawJson.items : []);

    var totalFolders = 0;
    var totalFiles = 0;
    var totalSize = 0;
    var rootFiles = 0;
    var namingErrors = 0;

    var sizeItemsMap = {};
    var folderChildCount = {};

    // Lượt 1: Thống kê tổng, đếm mục trực tiếp (tính cả count gói gộp) & gom nhóm trùng dung lượng
    items.forEach(function (it, idx) {
      if (!it || typeof it !== 'object') return;
      var name = getItemName(it);
      var fullPath = getItemPath(it, name);
      var isFolder = isFolderItem(it);
      var count = isFolder ? 1 : getItemCount(it);

      if (isFolder) {
        totalFolders++;
      } else {
        totalFiles += count;
        var sz = getItemSize(it);
        totalSize += sz;
        if (sz >= 1024 * 1024) {
          if (!sizeItemsMap[sz]) sizeItemsMap[sz] = [];
          sizeItemsMap[sz].push({
            idx: idx,
            name: name,
            path: fullPath,
            size: sz
          });
        }
      }

      var parentPath = getParentPath(it, fullPath);
      if (parentPath && parentPath !== 'ROOT') {
        folderChildCount[parentPath] = (folderChildCount[parentPath] || 0) + count;
      }
    });

    var duplicates = 0;
    Object.keys(sizeItemsMap).forEach(function (sz) {
      if (sizeItemsMap[sz].length > 1) {
        duplicates += sizeItemsMap[sz].length - 1;
      }
    });

    var overloaded = 0;
    Object.keys(folderChildCount).forEach(function (p) {
      if (folderChildCount[p] > 400) overloaded++;
    });

    // Lượt 2: Gắn cờ 5 tiêu chí cố định + danh sách lỗi + file trùng khớp
    var enriched = [];
    items.forEach(function (it, idx) {
      if (!it || typeof it !== 'object') return;
      var name = getItemName(it);
      var fullPath = getItemPath(it, name);
      var parentPath = getParentPath(it, fullPath);
      var isFolder = isFolderItem(it);
      var isFile = !isFolder;
      var size = getItemSize(it);
      var depthRaw = Number(it.depth);
      var depth = (!isNaN(depthRaw) && depthRaw >= 0) ? Math.floor(depthRaw) : 0;
      var childCount = isFolder ? (folderChildCount[fullPath] || 0) : 0;

      var isPinnedRoot = !!pinnedRootPaths[fullPath];
      var flagRootFile = isFile && depth === 1 && !ignoreRootCheck && !isPinnedRoot;
      var flagBadName = BAD_NAME_REGEX.test(name);
      var flagFormat = TOO_MANY_UNDERSCORES.test(name);
      var dupGroup = (isFile && size >= 1024 * 1024 && sizeItemsMap[size] && sizeItemsMap[size].length > 1)
        ? sizeItemsMap[size].filter(function (x) { return x.idx !== idx; })
        : [];
      var flagDuplicate = dupGroup.length > 0;
      var flagOverloaded = isFolder && childCount > 400;

      var errors = [];
      if (flagRootFile) {
        errors.push('File lẻ nằm trần ở cấp 1');
      }
      if (flagBadName) {
        errors.push('Tên mặc định hoặc chứa từ khóa rác ("không có tiêu đề", "_final", "_chot", "Bản sao", "(1)"...)');
      }
      if (flagFormat) {
        errors.push('Lạm dụng dấu gạch dưới "_" — nên đổi sang khoảng trắng');
      }
      if (flagDuplicate) {
        errors.push('Nghi ngờ trùng dung lượng (' + formatBytes1024(size) + ') với ' + dupGroup.length + ' tệp khác');
      }
      if (flagOverloaded) {
        errors.push('Thư mục quá tải (' + childCount + ' mục trực tiếp > 400), nên chia nhỏ');
      }

      if (flagRootFile) rootFiles++;
      if (flagBadName || flagFormat) namingErrors++;

      var hasRed = flagRootFile || flagBadName;
      var hasWarn = flagFormat || flagDuplicate || flagOverloaded;

      enriched.push({
        id: 'scan-' + idx,
        name: name,
        path: fullPath,
        parent: parentPath,
        type: isFolder ? 'folder' : (it.type || 'file'),
        depth: depth,
        size: size,
        count: getItemCount(it),
        childCount: childCount,
        modified: it.modified || '',
        pinnedRoot: isPinnedRoot,
        dupMatches: dupGroup.slice(0, 5),
        flags: {
          rootFile: flagRootFile,
          badName: flagBadName,
          format: flagFormat,
          duplicate: flagDuplicate,
          overloaded: flagOverloaded
        },
        errors: errors,
        status: hasRed ? 'error' : (hasWarn ? 'warn' : 'ok')
      });
    });

    var totalDenominator = Math.max(1, enriched.length);
    var rootPenalty = Math.min(25, Math.round((rootFiles / Math.max(10, totalDenominator)) * 120) + (rootFiles > 0 ? 3 : 0));
    var namingPenalty = Math.min(25, Math.round((namingErrors / Math.max(10, totalDenominator)) * 140) + (namingErrors > 0 ? 2 : 0));
    var dupPenalty = Math.min(20, Math.round((duplicates / Math.max(10, totalDenominator)) * 90));
    var overPenalty = Math.min(15, overloaded * 5);
    var score = Math.max(10, 100 - (rootPenalty + namingPenalty + dupPenalty + overPenalty));

    return {
      rootName: rawJson && rawJson.rootName ? String(rawJson.rootName) : '',
      scannedAt: rawJson && (rawJson.exportedAt || rawJson.scanned_at) ? String(rawJson.exportedAt || rawJson.scanned_at) : '',
      metrics: {
        totalItems: enriched.length,
        totalFolders: totalFolders,
        totalFiles: totalFiles,
        totalSize: totalSize,
        totalSizeText: formatBytes1024(totalSize),
        rootFiles: rootFiles,
        namingErrors: namingErrors,
        overloaded: overloaded,
        duplicates: duplicates,
        score: score
      },
      items: enriched
    };
  }

  return {
    version: '1.5.1',
    analyze: analyze,
    formatBytes1024: formatBytes1024,
    normalizePath: normalizePath
  };
})();
