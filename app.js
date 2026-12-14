const $ = id => document.getElementById(id);
let recipients = [], successes = 0, failures = 0, attempted = 0, running = false, paused = false, connected = false, stopRequested = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function log(message, type='') {
  const box=$('log'); const empty=box.querySelector('.log-empty'); if(empty) empty.remove();
  const row=document.createElement('div'); row.className='log-item '+type;
  const time=document.createElement('span'); time.className='time'; time.textContent=new Date().toLocaleTimeString();
  const msg=document.createElement('span'); msg.textContent=message; row.append(time,msg); box.prepend(row);
}
function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
function renderRecipients(){
  $('recipientChips').innerHTML='';
  if(!recipients.length){$('recipientChips').innerHTML='<span class="empty">Your recipients will appear here.</span>'}
  recipients.forEach((email,i)=>{const chip=document.createElement('span');chip.className='chip';chip.textContent=email+' ';
    if(!running){const b=document.createElement('button');b.textContent='×';b.title='Remove';b.onclick=()=>{recipients.splice(i,1);renderRecipients();update()};chip.append(b)}
    $('recipientChips').append(chip)});
  $('recipientCount').textContent=`${recipients.length} / 50 added`; update();
}
function addEmails(values){
  let added=0; values.forEach(raw=>{const e=raw.trim().replace(/^<|>$/g,'').toLowerCase();if(validEmail(e)&&!recipients.includes(e)&&recipients.length<50){recipients.push(e);added++}});
  renderRecipients(); log(`${added} recipient(s) added.`); 
}
$('addBtn').onclick=()=>{const v=$('recipientInput').value;if(!validEmail(v)){alert('Enter a valid email address.');return}addEmails([v]);$('recipientInput').value=''};
$('recipientInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('addBtn').click()});
$('bulkAddBtn').onclick=()=>{const vals=$('bulkInput').value.split(/[\s,;]+/).filter(Boolean);addEmails(vals);$('bulkInput').value=''};
function update(){
 const total=recipients.length; $('totalStat').textContent=total;$('successStat').textContent=successes;$('failedStat').textContent=failures;
 $('remainingStat').textContent=Math.max(0,total-attempted);
 const pct=total?Math.round(attempted/total*100):0;$('progressPercent').textContent=pct+'%';$('progressText').textContent=`${attempted} of ${total} attempted`;$('progressBar').style.width=pct+'%';
 $('startBtn').disabled=running||!connected;$('pauseBtn').disabled=!running;$('connectBtn').disabled=running;
}
async function checkConnection(){
 try{const r=await fetch('/.netlify/functions/me');if(!r.ok)return;const d=await r.json();if(d.email){connected=true;$('accountLabel').textContent=d.email;$('accountDot').classList.add('on');$('connectBtn').textContent='Connected';$('connectBtn').onclick=null;update()}}
 catch(e){}
}
$('connectBtn').onclick=()=>{location.href='/.netlify/functions/auth-start'};
$('startBtn').onclick=async()=>{
 if(!connected){alert('Connect your Google account first.');return}
 if(!recipients.length){alert('Add at least one recipient.');return}
 if(recipients.length>50){alert('Maximum 50 recipients per task.');return}
 if(!$('subject').value.trim()||!$('message').value.trim()){alert('Enter a subject and message.');return}
 if(!confirm(`Send this email to ${recipients.length} recipient(s)? Only continue if they opted in.`))return;
 const delay=Math.max(5,Math.min(3600,Number($('delay').value)||5));$('delay').value=delay;
 running=true;paused=false;stopRequested=false;$('statusPill').textContent='Sending';$('statusPill').className='status running';$('completeBox').classList.add('hidden');update();log('Campaign started.');
 for(let i=attempted;i<recipients.length;i++){
   while(paused&&!stopRequested) await sleep(250);
   if(stopRequested)break;
   const email=recipients[i];log(`Sending to ${email}…`);
   try{
     const res=await fetch('/.netlify/functions/send-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:email,subject:$('subject').value.trim(),message:$('message').value})});
     const data=await res.json();if(!res.ok)throw new Error(data.error||'Send failed');
     successes++;log(`Accepted by Gmail API: ${email}`,'ok');
   }catch(err){failures++;log(`${email}: ${err.message}`,'err')}
   attempted++;update();
   if(i<recipients.length-1&&!stopRequested){let remaining=delay;while(remaining>0&&!stopRequested){while(paused&&!stopRequested)await sleep(250);if(stopRequested)break;await sleep(1000);remaining--;}}
 }
 running=false;paused=false;$('statusPill').textContent=stopRequested?'Stopped':'Completed';$('statusPill').className='status '+(stopRequested?'':'done');
 if(!stopRequested){$('completeBox').classList.remove('hidden');log('Campaign completed. You can reset to start a new task.','ok')}else log('Campaign stopped by user.');update();
};
$('pauseBtn').onclick=()=>{paused=!paused;$('pauseBtn').textContent=paused?'▶ Resume':'Ⅱ Pause';$('statusPill').textContent=paused?'Paused':'Sending';log(paused?'Campaign paused.':'Campaign resumed.')};
$('resetBtn').onclick=()=>{if(running){alert('Stop or finish the campaign before resetting.');return}if(!confirm('Reset this task and clear recipients, message, counters and log?'))return;recipients=[];successes=failures=attempted=0;$('subject').value='';$('message').value='';$('bulkInput').value='';$('recipientInput').value='';$('delay').value=5;$('log').innerHTML='<div class="log-empty">Your campaign activity will show here.</div>';$('statusPill').textContent='Ready';$('statusPill').className='status';$('completeBox').classList.add('hidden');$('pauseBtn').textContent='Ⅱ Pause';renderRecipients();log('Task reset. Ready for the next campaign.');};
$('clearLogBtn').onclick=()=>$('log').innerHTML='<div class="log-empty">Log cleared.</div>';
(async()=>{const p=new URLSearchParams(location.search);if(p.get('connected')==='1'){history.replaceState({},'', '/');log('Google account connected successfully.')}if(p.get('error')){alert('Google connection error: '+p.get('error'));history.replaceState({},'', '/')}await checkConnection();renderRecipients()})();
