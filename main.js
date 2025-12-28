// Copyright (c) 2025 YA-androidapp(https://github.com/yzkn) All rights reserved.


import * as pdfjsLib from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';

const CMAP_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/';
const CMAP_PACKED = true;

let pdfDoc = null,
    pageNum = 1,
    pageRendering = false,
    pageNumPending = null,
    scale = 1.5,
    canvas = document.getElementById('the-canvas'),
    ctx = canvas.getContext('2d'),
    currentPdfData = null; // ダウンロード用

/**
 * PDFデータを読み込む共通関数
 * @param {string|Uint8Array} source - URL または PDFのバイナリデータ
 */
async function loadPDF(source) {
    try {
        const loadingTask = pdfjsLib.getDocument({
            data: source instanceof Uint8Array ? source : null,
            url: typeof source === 'string' ? source : null,
            cMapUrl: CMAP_URL,
            cMapPacked: CMAP_PACKED,
        });

        pdfDoc = await loadingTask.promise;
        document.getElementById('page-count').textContent = pdfDoc.numPages;

        // 1ページ目から表示
        pageNum = 1;
        renderPage(pageNum);
    } catch (err) {
        console.error('PDF読み込みエラー:', err);
        alert('PDFの読み込みに失敗しました。');
    }
}

/**
 * ページの描画
 */
async function renderPage(num) {
    pageRendering = true;
    const page = await pdfDoc.getPage(num);

    const viewport = page.getViewport({ scale: scale });
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
        canvasContext: ctx,
        viewport: viewport
    };

    await page.render(renderContext).promise;
    pageRendering = false;

    if (pageNumPending !== null) {
        renderPage(pageNumPending);
        pageNumPending = null;
    }

    // UI更新
    document.getElementById('page-num').value = num;
    document.getElementById('zoom-percent').textContent = `${Math.round(scale * 100)}%`;
}

function queueRenderPage(num) {
    if (pageRendering) { pageNumPending = num; }
    else { renderPage(num); }
}

/**
 * イベントリスナー：ファイル選択
 */
const fileInput = document.getElementById('file-input');
const openFileBtn = document.getElementById('open-file');

openFileBtn.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file || file.type !== 'application/pdf') return;

    document.getElementById('file-name').textContent = file.name;

    // ファイルを ArrayBuffer として読み込む
    const arrayBuffer = await file.arrayBuffer();
    currentPdfData = new Uint8Array(arrayBuffer);

    loadPDF(currentPdfData);
});

/**
 * その他のUIイベント
 */

// ページ移動
document.getElementById('prev').addEventListener('click', () => {
    if (pageNum <= 1) return;
    pageNum--;
    queueRenderPage(pageNum);
});

document.getElementById('next').addEventListener('click', () => {
    if (pageNum >= pdfDoc.numPages) return;
    pageNum++;
    queueRenderPage(pageNum);
});

// ズーム
document.getElementById('zoom-in').addEventListener('click', () => {
    scale += 0.2;
    if (pdfDoc) renderPage(pageNum);
});

document.getElementById('zoom-out').addEventListener('click', () => {
    if (scale <= 0.5) return;
    scale -= 0.2;
    if (pdfDoc) renderPage(pageNum);
});

// ダウンロード
document.getElementById('download').addEventListener('click', () => {
    if (!pdfDoc) return;
    const blob = new Blob([currentPdfData], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = document.getElementById('file-name').textContent;
    a.click();
    URL.revokeObjectURL(url);
});