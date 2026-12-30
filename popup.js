/* FileTools popup — compress an image to an exact KB target.
 * Fully self-contained and offline: no network requests, no remote code.
 * The size-fitting search below is a compact inline version of the same
 * algorithm the FileTools website uses (assets/js/core/compress-core.js):
 * binary search on encoder quality, then on pixel scale if needed. */
'use strict';

var MAX_TARGET_KB = 10 * 1024;
var MAX_FILE_BYTES = 100 * 1024 * 1024; // soft guard, mirrors the website

var img = null;          // HTMLImageElement of the loaded source
var imgURL = null;       // object URL for img
var fileName = 'image';
var origSize = 0;
var outType = 'image/jpeg';
var targetKB = 100;
var resultBlob = null;
var canvasCache = {};

var dz = document.getElementById('dz');
var fileInput = document.getElementById('file');
var statusEl = document.getElementById('status');
var resultEl = document.getElementById('result');

/* ---------- size-fitting core (adapted from compress-core.js) ---------- */

function dataUrlByteSize(dataUrl) {
  var i = dataUrl.indexOf(',');
  var b64 = i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
  var pad = 0;
  if (b64.slice(-2) === '==') pad = 2;
  else if (b64.slice(-1) === '=') pad = 1;
  return Math.floor(b64.length * 3 / 4) - pad;
}

function dataUrlToBytes(dataUrl) {
  var i = dataUrl.indexOf(',');
  var b64 = i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
  var bin = atob(b64);
  var out = new Uint8Array(bin.length);
  for (var j = 0; j < bin.length; j++) out[j] = bin.charCodeAt(j);
  return out;
}

function binarySearchQuality(measure, targetBytes) {
  var minQ = 0.05, maxQ = 1, iterations = 8;
  var sizeMax = measure(maxQ);
  if (sizeMax <= targetBytes) return { quality: maxQ, size: sizeMax, fits: true };
  var sizeMin = measure(minQ);
  if (sizeMin > targetBytes) return { quality: minQ, size: sizeMin, fits: false };
  var lo = minQ, hi = maxQ, bestQ = minQ, bestSize = sizeMin;
  for (var k = 0; k < iterations; k++) {
    var mid = (lo + hi) / 2;
    var size = measure(mid);
    if (size <= targetBytes) { bestQ = mid; bestSize = size; lo = mid; }
    else { hi = mid; }
  }
  return { quality: bestQ, size: bestSize, fits: true };
}

function fitToTarget(measure, targetBytes) {
  var scales = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.42, 0.35, 0.3, 0.25, 0.2, 0.15, 0.1];
  var last = null;
  for (var s = 0; s < scales.length; s++) {
    var scaleNow = scales[s];
    var res = binarySearchQuality(function (q) { return measure(scaleNow, q); }, targetBytes);
    res.scale = scaleNow;
    last = res;
    if (res.fits) return res;
  }
  return last;
}

function formatBytes(bytes) {
  if (bytes == null || isNaN(bytes)) return '–';
  if (bytes < 1024) return bytes + ' B';
  var kb = bytes / 1024;
  if (kb < 1024) return (kb >= 100 ? Math.round(kb) : Math.round(kb * 10) / 10) + ' KB';
  return (Math.round(kb / 1024 * 100) / 100) + ' MB';
}

/* ---------- UI wiring ---------- */

function setStatus(text, isErr) {
  statusEl.textContent = text || '';
  statusEl.classList.toggle('err', !!isErr);
}

dz.addEventListener('click', function () { fileInput.click(); });
dz.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
});
['dragenter', 'dragover'].forEach(function (ev) {
  dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); });
});
['dragleave', 'drop'].forEach(function (ev) {
  dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('drag'); });
});
dz.addEventListener('drop', function (e) {
  var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) loadFile(f);
});
fileInput.addEventListener('change', function () {
  if (fileInput.files[0]) loadFile(fileInput.files[0]);
});

document.querySelectorAll('.preset').forEach(function (b) {
  b.addEventListener('click', function () {
    document.querySelectorAll('.preset').forEach(function (x) { x.classList.remove('active'); });
    b.classList.add('active');
    targetKB = parseInt(b.getAttribute('data-kb'), 10);
    document.getElementById('custom-kb').value = '';
    process();
  });
});
document.getElementById('custom-kb').addEventListener('change', function () {
  var v = parseInt(this.value, 10);
  if (v > 0) {
    targetKB = Math.min(v, MAX_TARGET_KB);
    if (v > MAX_TARGET_KB) this.value = MAX_TARGET_KB;
    document.querySelectorAll('.preset').forEach(function (x) { x.classList.remove('active'); });
    process();
  }
});

document.getElementById('download').addEventListener('click', function () {
  if (!resultBlob) return;
  var a = document.createElement('a');
  var url = URL.createObjectURL(resultBlob);
  a.href = url;
  a.download = baseName(fileName) + '-min.' + (outType === 'image/webp' ? 'webp' : 'jpg');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
});

function baseName(name) {
  var n = String(name || 'image');
  var dot = n.lastIndexOf('.');
  return dot > 0 ? n.slice(0, dot) : n;
}

/* ---------- loading & compression ---------- */

function loadFile(file) {
  if (!/^image\//.test(file.type || '')) {
    setStatus('That file is not an image.', true);
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    setStatus('That image is over 100 MB — please use the full tool on the website.', true);
    return;
  }
  setStatus('Loading…');
  var url = URL.createObjectURL(file);
  var image = new Image();
  image.onload = function () {
    if (imgURL) URL.revokeObjectURL(imgURL);
    img = image;
    imgURL = url;
    fileName = file.name || 'image';
    origSize = file.size;
    outType = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    canvasCache = {};
    var fn = document.getElementById('fname');
    fn.textContent = fileName + ' · ' + formatBytes(origSize);
    fn.classList.remove('hidden');
    process();
  };
  image.onerror = function () {
    URL.revokeObjectURL(url);
    setStatus('Could not read that image.', true);
  };
  image.src = url;
}

function canvasAt(scale) {
  var key = String(scale);
  if (!canvasCache[key]) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    var ctx = c.getContext('2d');
    if (outType === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    canvasCache[key] = c;
  }
  return canvasCache[key];
}

function process() {
  if (!img) return;
  setStatus('Compressing…');
  resultEl.classList.add('hidden');
  // Let the status paint before the synchronous canvas work starts.
  setTimeout(function () {
    try {
      var target = targetKB * 1024;
      var res = fitToTarget(function (scale, q) {
        return dataUrlByteSize(canvasAt(scale).toDataURL(outType, q));
      }, target);
      var dataUrl = canvasAt(res.scale).toDataURL(outType, res.quality);
      resultBlob = new Blob([dataUrlToBytes(dataUrl)], { type: outType });
      var saved = origSize ? Math.max(0, Math.round((1 - resultBlob.size / origSize) * 100)) : 0;
      document.getElementById('stat-before').textContent = formatBytes(origSize);
      document.getElementById('stat-after').textContent = formatBytes(resultBlob.size);
      document.getElementById('stat-saved').textContent = saved + '%';
      document.getElementById('stat-dims').textContent =
        canvasAt(res.scale).width + ' × ' + canvasAt(res.scale).height;
      document.getElementById('preview').src = dataUrl;
      resultEl.classList.remove('hidden');
      setStatus(res.fits ? '' :
        'Even at the lowest quality this image stays above the target — try a larger target size.', !res.fits);
    } catch (e) {
      setStatus('Something went wrong while compressing that image.', true);
    }
  }, 30);
}
