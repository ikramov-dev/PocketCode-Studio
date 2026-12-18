import {EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection} from '@codemirror/view';
import {EditorState} from '@codemirror/state';
import {defaultKeymap, history, historyKeymap} from '@codemirror/commands';
import {javascript} from '@codemirror/lang-javascript';
import {html} from '@codemirror/lang-html';
import {css} from '@codemirror/lang-css';
import {oneDark} from '@codemirror/theme-one-dark';
import {autocompletion} from '@codemirror/autocomplete';
import './style.css';

const $ = s => document.querySelector(s);
const DB='pocketcode-db', STORE='projects';
let db, project, activeFile='index.html', editor, theme=localStorage.theme||'dark';
const starterFiles={
 'index.html':`<!doctype html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My first website</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="card">
    <span class="tag">POCKETCODE STUDIO</span>
    <h1>Hello, world! 👋</h1>
    <p>Your coding journey starts here.</p>
    <button onclick="document.querySelector('p').textContent='It works! 🎉'">Try me</button>
  </main>
  <script src="script.js"><\/script>
</body>
</html>`,
 'style.css':`* { box-sizing: border-box; }
body {
  margin: 0; min-height: 100vh; display: grid; place-items: center;
  font-family: system-ui, sans-serif; background: #101827; color: white;
}
.card { padding: 32px; margin: 20px; max-width: 420px; border: 1px solid #334155; border-radius: 22px; background: #172235; }
.tag { color: #5eead4; font-size: 11px; letter-spacing: 2px; }
button { border: 0; border-radius: 12px; padding: 12px 18px; background: #14b8a6; color: #062b29; font-weight: 700; }`,
 'script.js':`console.log('PocketCode Studio is ready!');`
};
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
 });
}
function saveProject(){
 if(!db||!project)return;
 const tx=db.transaction(STORE,'readwrite'); tx.objectStore(STORE).put(project);
 $('#saveState').textContent='Saved'; setTimeout(()=>$('#saveState').textContent='All changes saved',1200);
}
function getLang(name){ if(name.endsWith('.html'))return html(); if(name.endsWith('.css'))return css(); return javascript(); }
function mountEditor(){
 if(editor)editor.destroy();
 const dark=theme==='dark';
 const state=EditorState.create({
  doc:project.files[activeFile]||'',
  extensions:[lineNumbers(),highlightActiveLine(),drawSelection(),history(),keymap.of([...defaultKeymap,...historyKeymap]),autocompletion(),getLang(activeFile),...(dark?[oneDark]:[]),
   EditorView.updateListener.of(update=>{if(update.docChanged){project.files[activeFile]=update.state.doc.toString();saveProject();}}),
   EditorView.theme({'&':{height:'100%',fontSize:'14px'},'.cm-scroller':{overflow:'auto',fontFamily:'ui-monospace, SFMono-Regular, Menlo, monospace'},'.cm-content':{padding:'14px 0'}})]
 });
 editor=new EditorView({state,parent:$('#editor')});
 renderTabs(); renderFiles();
}
function renderFiles(){
 const list=$('#fileList'); list.innerHTML='';
 Object.keys(project.files).forEach(name=>{
  const b=document.createElement('button'); b.className='file '+(name===activeFile?'selected':'');
  b.innerHTML=`<span>${name.endsWith('.html')?'◇':name.endsWith('.css')?'▧':'JS'}</span><span>${name}</span>`;
  b.onclick=()=>{activeFile=name;mountEditor();}; list.append(b);
 });
}
function renderTabs(){
 const tabs=$('#tabs'); tabs.innerHTML='';
 Object.keys(project.files).forEach(name=>{
  const b=document.createElement('button'); b.className='tab '+(name===activeFile?'active':''); b.textContent=name;
  b.onclick=()=>{activeFile=name;mountEditor();}; tabs.append(b);
 });
 $('#activeName').textContent=activeFile;
}
function preview(){
 let htmlText=project.files['index.html']||'<h2>No index.html found</h2>';
 for(const [name,content] of Object.entries(project.files)){
  if(name.endsWith('.css')) htmlText=htmlText.replace(/<link[^>]+href=["'][^"']+\\.css["'][^>]*>/gi,`<style>${content}</style>`);
  if(name.endsWith('.js')) htmlText=htmlText.replace(/<script[^>]+src=["'][^"']+\\.js["'][^>]*><\\/script>/gi,`<script>${content.replace(/<\\/script/gi,'<\\\\/script')}<\\/script>`);
 }
 $('#previewFrame').srcdoc=htmlText;
 $('#previewPanel').classList.add('visible'); $('#workspace').classList.add('previewing');
}
function closePreview(){ $('#previewPanel').classList.remove('visible'); $('#workspace').classList.remove('previewing'); }
async function init(){
 db=await openDB();
 const tx=db.transaction(STORE,'readonly');
 const req=tx.objectStore(STORE).get('starter');
 req.onsuccess=()=>{
  project=req.result||{id:'starter',name:'My first project',files:{...starterFiles}};
  if(!req.result)saveProject();
  $('#projectName').textContent=project.name; mountEditor();
 };
}
document.documentElement.dataset.theme=theme;
$('#themeBtn').onclick=()=>{theme=theme==='dark'?'light':'dark';localStorage.theme=theme;document.documentElement.dataset.theme=theme;mountEditor();};
$('#runBtn').onclick=preview; $('#closePreview').onclick=closePreview;
$('#newFileBtn').onclick=()=>{
 const name=prompt('New file name (example: about.html):'); if(!name)return;
 if(!/^[\\w.-]+$/.test(name)||name.includes('..')){alert('Use a simple file name.');return;}
 if(project.files[name]){alert('File already exists.');return;}
 project.files[name]=''; activeFile=name; saveProject(); mountEditor();
};
$('#newProjectBtn').onclick=()=>{
 const name=prompt('Project name:','Untitled project'); if(!name)return;
 project={id:crypto.randomUUID(),name,files:{...starterFiles}};activeFile='index.html';
 $('#projectName').textContent=name;saveProject();mountEditor();
};
$('#exportBtn').onclick=()=>{
 const blob=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(project.name||'project').replace(/[^\\w-]/g,'_')+'.pocketcode.json';a.click();URL.revokeObjectURL(a.href);
};
$('#importBtn').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{const p=JSON.parse(await f.text());if(!p.files||typeof p.files!=='object')throw Error();project={id:crypto.randomUUID(),name:p.name||f.name,files:p.files};activeFile=Object.keys(project.files)[0]||'index.html';$('#projectName').textContent=project.name;saveProject();mountEditor();}
 catch{alert('This is not a valid PocketCode project file.');}
 e.target.value='';
};
$('#githubBtn').onclick=()=>alert('GitHub integration is planned for the next milestone. It will use GitHub sign-in and repository permissions; no token is requested in this prototype.');
$('#aiBtn').onclick=()=>alert('AI assistant is planned for the next milestone. A provider/API connection will be required; never paste private keys into project files.');
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
init().catch(err=>{console.error(err);$('#saveState').textContent='Storage unavailable';});
