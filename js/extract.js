// Turns an uploaded résumé file into plain text, entirely in the browser.
import * as pdfjs from 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';

export const MAX_BYTES = 10 * 1024 * 1024;

// mammoth's +esm build crashes on load (bluebird needs Node globals), so load its browser bundle on first DOCX.
let mammothReady;
function loadMammoth() {
  if (!mammothReady) mammothReady = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js';
    s.onload = () => resolve(window.mammoth);
    s.onerror = () => { mammothReady = null; reject(new Error('Couldn\'t load the DOCX reader. Check your connection and try again.')); };
    document.head.append(s);
  });
  return mammothReady;
}

async function pdfText(buf) {
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    pages.push(content.items.map(it => it.str).join(' '));
  }
  return pages.join('\n');
}

export async function extractText(file) {
  if (file.size > MAX_BYTES) throw new Error('That file is over 10 MB. Use a smaller export.');
  const name = file.name.toLowerCase();
  let text;
  if (name.endsWith('.pdf')) text = await pdfText(await file.arrayBuffer());
  else if (name.endsWith('.docx')) text = (await (await loadMammoth()).extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  else if (name.endsWith('.doc')) throw new Error('Old .doc files can\'t be read in the browser. Save it as .docx or PDF and try again.');
  else throw new Error('That file type isn\'t supported. Use a PDF or DOCX.');
  if (!text.trim()) throw new Error('No text found in this file. If it\'s a scanned PDF, export it from the original document instead.');
  return text;
}
