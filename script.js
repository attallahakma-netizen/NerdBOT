const $ = (s) => document.querySelector(s);
const form = $('#chatForm'), input = $('#messageInput'), messagesEl = $('#messages');
const KEY = 'nerdbot_chat_flat_v1';
let history = [];
let busy = false;

function timeNow(){return new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function save(){localStorage.setItem(KEY,JSON.stringify(history));$('#savedLabel').textContent='Saved';setTimeout(()=>$('#savedLabel').textContent='Auto-save on',900);}
function addMessage(role,text,saveIt=true){
  const article=document.createElement('article'); article.className=`message ${role}`;
  const avatar=role==='bot'?'N':'Y', label=role==='bot'?'NerdBOT':'You';
  article.innerHTML=`<div class="avatar">${avatar}</div><div class="bubble-wrap"><div class="sender">${label}<time>${timeNow()}</time></div><div class="bubble">${escapeHTML(text)}</div><div class="message-actions"><button class="copy-btn" type="button">Copy</button></div></div>`;
  article.querySelector('.copy-btn').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(text);article.querySelector('.copy-btn').textContent='Copied!';setTimeout(()=>article.querySelector('.copy-btn').textContent='Copy',1200);}catch{$('#notice').hidden=false;$('#notice').textContent='Clipboard tidak tersedia di browser ini.';}});
  messagesEl.appendChild(article); messagesEl.scrollTop=messagesEl.scrollHeight;
  if(saveIt){history.push({role,text});save();}
  if(role==='bot' && $('#ttsToggle').checked) speak(text);
}
function renderSaved(){
  try{const parsed=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(parsed)&&parsed.length){history=parsed;messagesEl.innerHTML='';for(const m of history)addMessage(m.role,m.text,false);}}
  catch{history=[];}
}
function speak(text){if(!('speechSynthesis' in window))return; speechSynthesis.cancel();const utter=new SpeechSynthesisUtterance(text);utter.lang='en-US';speechSynthesis.speak(utter);}
function setBusy(v){busy=v;$('#sendBtn').disabled=v;$('#typing').hidden=!v;input.disabled=v;}
async function send(text){
  if(busy||!text.trim())return;
  $('#notice').hidden=true;addMessage('user',text.trim());input.value='';setBusy(true);
  try{
    const recent=history.slice(-18).map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.text}]}));
    const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text.trim(),history:recent.slice(0,-1)})});
    let data={};try{data=await response.json();}catch{}
    if(!response.ok)throw new Error(data.error||`HTTP_${response.status}: server tidak memberi detail error`);
    if(!data.reply)throw new Error('EMPTY_REPLY: server mengirim balasan kosong');
    addMessage('bot',data.reply);
  }catch(err){
    const msg=String(err.message||err);
    $('#notice').hidden=false;
    $('#notice').textContent=`Chat gagal: ${msg}\nPeriksa Secret GEMINI_API_KEY dan deployment Cloudflare.`;
    addMessage('bot',`I couldn't answer just now. The connection seems to be having a moment. (${msg})`);
  }finally{setBusy(false);input.focus();}
}
form.addEventListener('submit',e=>{e.preventDefault();send(input.value);});
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit();}});
$('#clearBtn').addEventListener('click',()=>{if(!confirm('Hapus seluruh percakapan tersimpan?'))return;history=[];localStorage.removeItem(KEY);messagesEl.innerHTML='';addMessage('bot',"Fresh start. Who are you, and why are we both here? 🤓");});
$('#stopVoice').addEventListener('click',()=>{if('speechSynthesis'in window)speechSynthesis.cancel();});
renderSaved();
