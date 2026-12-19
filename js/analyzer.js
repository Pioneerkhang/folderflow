window.FolderFlowAnalyzer = (function () {
  var BAD_NAME_REGEX = /(_final|_chot|new folder|untitled|copy of|bản sao)/i;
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

  function getItemName(it) {
    if (it.name) return String(it.name);
    var p = String(it.path || '');
    var parts = p.split(/\s*>\s*|\//).filter(Boolean);
    return parts.length ? parts[parts.length - 1] : 'unnamed';
  }

  function getParentKey(it) {
    if (it.parent) return String(it.parent);
    var p = String(it.path || '');
    var idx = p.lastIndexOf(' > ');
    if (idx > 0) return p.slice(0, idx);
    var slash = p.lastIndexOf('/');
    return slash > 0 ? p.slice(0, slash) : 'ROOT';
  }

  function detectErrors(it, name, size, sizeCountMap) {
    var errors = [];
    var isFile = it.type !== 'folder';

    if (isFile && it.depth === 1) {
      errors.push('File lẻ nằm trần ở cấp 1');
    }
    if (BAD_NAME_REGEX.test(name)) {
      errors.push('Chứa từ khóa đặt tên rác ("_final", "_chot", "New Folder"...)');
    }
    if (TOO_MANY_UNDERSCORES.test(name)) {
      errors.push('Lạm dụng dấu gạch dưới "_" — nên đổi sang khoảng trắng');
    }
    if (isFile && size >= 1024 * 1024 && (sizeCountMap[size] || 0) > 1) {
      errors.push('Nghi ngờ trùng dung lượng với tệp khác (' + formatBytes1024(size) + ')');
    }
    return errors;
  }

  function analyze(rawJson) {
    var items = Array.isArray(rawJson) ? rawJson : (rawJson && Array.isArray(rawJson.items) ? rawJson.items : []);
    var totalFolders = 0;
    var totalFiles = 0;
    var totalSize = 0;
    var rootFiles = 0;
    var namingErrors = 0;
    var sizeCountMap = {};
    var folderChildCount = {};

    items.forEach(function (it) {
      var isFolder = it.type === 'folder';
      if (isFolder) {
        totalFolders++;
      } else {
        totalFiles++;
        var sz = getItemSize(it);
        totalSize += sz;
        if (sz >= 1024 * 1024) {
          sizeCountMap[sz] = (sizeCountMap[sz] || 0) + 1;
        }
      }
      var parentKey = getParentKey(it);
      if (parentKey && parentKey !== 'ROOT') {
        folderChildCount[parentKey] = (folderChildCount[parentKey] || 0) + 1;
      }
    });

    var duplicates = 0;
    Object.keys(sizeCountMap).forEach(function (sz) {
      if (sizeCountMap[sz] > 1) duplicates += sizeCountMap[sz] - 1;
    });

    var overloaded = 0;
    Object.keys(folderChildCount).forEach(function (p) {
      if (folderChildCount[p] > 400) overloaded++;
    });

    var enriched = items.map(function (it, idx) {
      var name = getItemName(it);
      var size = getItemSize(it);
      var errs = detectErrors(it, name, size, sizeCountMap);
      var isOverloaded = it.type === 'folder' && (folderChildCount[name] || 0) > 400;
      if (isOverloaded) {
        errs.push('Thư mục quá tải (> 400 mục trực tiếp), nên chia nhỏ');
      }

      if (it.type !== 'folder' && it.depth === 1) rootFiles++;
      if (BAD_NAME_REGEX.test(name) || TOO_MANY_UNDERSCORES.test(name)) namingErrors++;

      return {
        id: 'scan-' + idx,
        name: name,
        path: it.path || name,
        parent: getParentKey(it),
        type: it.type || 'file',
        depth: Number(it.depth) || 0,
        size: size,
        modified: it.modified || '',
        errors: errs,
        status: errs.length === 0 ? 'ok' : (isOverloaded || (errs.length === 1 && errs[0].indexOf('trùng') !== -1) ? 'warn' : 'error')
      };
    });

    var penalty = Math.min(60, rootFiles * 3 + namingErrors * 2 + overloaded * 8 + duplicates * 4);
    var score = Math.max(10, 100 - penalty);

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
