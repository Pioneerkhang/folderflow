window.FolderFlowAnalyzer = (function () {
  var BAD_NAME_REGEX = /(_final|_chot|new folder|untitled|copy of|bản sao của|bản sao|không có tiêu đề|chưa có tiêu đề|\(\d+\)\s*(?=\.[^.]+$|$))/i;
  var TOO_MANY_UNDERSCORES = /_.*_.*_/;

  function formatBytes1024(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    var k = 1024;
    var sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(i > 1 ? 2 : 0) + ' ' + sizes[i];
  }

  function getItemSize(it) {
    return Number(it.sizeBytes != null ? it.sizeBytes : it.size) || 0;
  }

  function getItemCount(it) {
    var c = Number(it.count);
    return (!isNaN(c) && c > 0) ? c : 1;
  }

  function getItemName(it) {
    if (it.name) return String(it.name);
    var p = String(it.path || '');
    var parts = p.split(/\s*>\s*|\//).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : 'unnamed';
  }

  function getItemPath(it, name) {
    return String(it.path || name);
  }

  function getParentPath(it, fullPath) {
    var p = String(fullPath || '');
    var idx = p.lastIndexOf(' > ');
    if (idx > 0) return p.slice(0, idx);
    var slash = p.lastIndexOf('/');
    if (slash > 0) return p.slice(0, slash);
    return it.parent ? String(it.parent) : 'ROOT';
  }

  function analyze(rawJson, options) {
    options = options || {};
    var ignoreRootCheck = !!options.ignoreRootCheck;
    var pinnedRootPaths = options.pinnedRootPaths || {};

    var items = Array.isArray(rawJson) ? rawJson : (rawJson && Array.isArray(rawJson.items) ? rawJson.items : []);
    var totalFolders = 0;
    var totalFiles = 0;
    var totalSize = 0;
    var rootFiles = 0;
    var namingErrors = 0;

    var sizeItemsMap = {};
    var folderChildCount = {};

    // Lượt 1: Thống kê tổng, đếm file theo đường dẫn cha & gom nhóm trùng dung lượng
    items.forEach(function (it, idx) {
      var name = getItemName(it);
      var fullPath = getItemPath(it, name);
      var isFolder = it.type === 'folder';

      if (isFolder) {
        totalFolders++;
      } else {
        totalFiles += getItemCount(it);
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
        folderChildCount[parentPath] = (folderChildCount[parentPath] || 0) + 1;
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

    // Lượt 2: Gắn cờ 5 đèn lỗi dọc cố định + chi tiết + file trùng khớp
    var enriched = items.map(function (it, idx) {
      var name = getItemName(it);
      var fullPath = getItemPath(it, name);
      var parentPath = getParentPath(it, fullPath);
      var isFolder = it.type === 'folder';
      var isFile = !isFolder;
      var size = getItemSize(it);
      var depth = Number(it.depth) || 0;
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

      return {
        id: 'scan-' + idx,
        name: name,
        path: fullPath,
        parent: parentPath,
        type: it.type || 'file',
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
      };
    });

    // Chấm điểm /100 cân bằng hơn theo tỷ lệ lỗi thực tế
    var totalDenominator = Math.max(1, enriched.length);
    var rootPenalty = Math.min(25, Math.round((rootFiles / Math.max(10, totalDenominator)) * 120) + (rootFiles > 0 ? 3 : 0));
    var namingPenalty = Math.min(25, Math.round((namingErrors / Math.max(10, totalDenominator)) * 140) + (namingErrors > 0 ? 2 : 0));
    var dupPenalty = Math.min(20, Math.round((duplicates / Math.max(10, totalDenominator)) * 90));
    var overPenalty = Math.min(15, overloaded * 5);
    var score = Math.max(10, 100 - (rootPenalty + namingPenalty + dupPenalty + overPenalty));

    return {
      rootName: rawJson && rawJson.rootName ? rawJson.rootName : '',
      scannedAt: rawJson && (rawJson.exportedAt || rawJson.scanned_at) ? (rawJson.exportedAt || rawJson.scanned_at) : '',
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
    analyze: analyze,
    formatBytes1024: formatBytes1024
  };
})();
