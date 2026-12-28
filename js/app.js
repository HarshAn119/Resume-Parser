// Wires the form: file picking, drag-and-drop, and sending the résumé and job description to the server.
import { extractText } from './extract.js';
import { renderResult } from './render.js';

const API = 'http://localhost:8000';

const byId = id => document.getElementById(id);
const drop = byId('drop');
const jd = byId('jd');
let resumeText = '';
let resumeFile = null;
let busy = false;

function setStatus(msg, err = false) {
  byId('status').textContent = msg;
  byId('status').classList.toggle('err', err);
}

const refresh = () => { byId('go').disabled = busy || !(resumeText && jd.value.trim()); };

function setDropLabel(title, sub) {
  byId('drop-title').textContent = title;
  byId('drop-sub').textContent = sub;
}

async function takeFile(file) {
  if (!file) return;
  resumeText = '';
  resumeFile = null;
  drop.classList.remove('has-file');
  refresh();
  setStatus(`Reading ${file.name}…`);
  try {
    resumeText = await extractText(file);
    drop.classList.add('has-file');
    setDropLabel(file.name, `${resumeText.trim().split(/\s+/).length} words read · click to replace`);
    setStatus(jd.value.trim() ? 'Ready to check.' : 'Now paste the job description.');
    resumeFile = file;
  } catch (e) {
    setDropLabel('Drop your résumé here', 'or click to choose a file');
    setStatus(e.message || 'Couldn\'t read that file. Try exporting it again as PDF.', true);
  }
  refresh();
}

byId('file').addEventListener('change', e => takeFile(e.target.files[0]));
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
drop.addEventListener('drop', e => { e.preventDefault(); takeFile(e.dataTransfer.files[0]); });
jd.addEventListener('input', refresh);

byId('form').addEventListener('submit', async e => {
  e.preventDefault();
  busy = true; // button stays disabled until this request finishes, so answers can't arrive out of order
  refresh();
  setStatus('Checking your résumé… this can take a few seconds.');
  const body = new FormData();
  body.append('file', resumeFile);
  body.append('jd', jd.value);
  body.append('resume', resumeText);
  try {
    const res = await fetch(`${API}/upload-pdf`, { method: 'POST', body });
    const data = await res.json();
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : res.statusText);
    renderResult(data.llm);
    setStatus('Checked.');
  } catch (err) {
    setStatus(`Couldn't check your résumé: ${err.message}`, true);
  } finally {
    busy = false;
    refresh();
  }
});
