(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const studio = $('#studio'), dialog = $('#panel'), inside = $('#inside');
  const email = 'maochengqiu261@gmail.com', github = 'https://github.com/MaochengQiu';
  const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hour12:false});
  let lang = 'zh', dispose = null;
  function tick(){
    const now = clock.format(new Date());
    $('time').textContent = now;
    $('time').dateTime = now;
  }
  tick();setInterval(tick,10000);
  function store(key,value){try{localStorage.setItem('after-hours-'+key,value)}catch{}}
  function recall(key){try{return localStorage.getItem('after-hours-'+key)}catch{return null}}
  function labels(){
    const t=words[lang], on=studio.classList.contains('guided'), dim=studio.classList.contains('dim');
    $('#guide span').textContent=on?t.hide:t.guide;
    $('#guide').setAttribute('aria-pressed',String(on));
    $('#lamp .tag').textContent=dim?t.bright:t.dim;
    $('#lamp').setAttribute('aria-pressed',String(dim));
  }
  function translate(next){
    lang=next;
    const t=words[lang], zh=lang==='zh';
    document.documentElement.lang=zh?'zh-CN':'en';
    document.title=zh?'邱茂城 · Maocheng Qiu — After Hours':'Maocheng Qiu — After Hours';
    document.querySelectorAll('[data-text]').forEach(el=>el.textContent=t[el.dataset.text]);
    $('nav').setAttribute('aria-label',t.menu);
    $('#language').setAttribute('aria-label',zh?'Switch to English':'切换至中文');
    $('#language span').textContent=zh?'EN':'中文';
    $('.dismiss').setAttribute('aria-label',t.close);
    $('.contact').setAttribute('aria-label',t.contact);
    labels();
  }
  studio.classList.toggle('dim',recall('dim')==='true');
  translate(recall('language')==='en'?'en':'zh');
  $('#language').onclick=()=>{translate(lang==='zh'?'en':'zh');store('language',lang)};
  $('#guide').onclick=()=>{studio.classList.toggle('guided');labels()};
  $('#lamp').onclick=()=>{store('dim',String(studio.classList.toggle('dim')));labels()};
  document.addEventListener('keydown',e=>{
    if(!dialog.open && e.key==='Escape'){studio.classList.remove('guided');labels()}
  });
  const outside=e=>e.target===dialog;
  let beganOutside=false;
  dialog.addEventListener('pointerdown',e=>{beganOutside=outside(e)});
  dialog.addEventListener('click',e=>{if(beganOutside&&outside(e))dialog.close()});
  dialog.addEventListener('close',()=>{
    if(dispose)dispose();
    dispose=null;
    inside.replaceChildren();
  });
  function heading(title,cap){
    return '<div class="cap" lang="en">'+cap+'</div><h2 id="panel-title">'+title+'</h2>';
  }
  function about(t){
    inside.innerHTML=`
      <div class="paper-head">${icon('face')}<div>
        <h2 id="panel-title">${t.name}<span>${t.altName}</span></h2>
        <div class="small">${t.location}</div>
      </div></div>
      <p>${t.story}</p><p>${t.story2}</p>
      <ul class="prizes">${t.awards.map(a=>'<li>'+a+'</li>').join('')}</ul>
      <div class="actions">
        <a class="filled" href="assets/Maocheng-Qiu-CV.pdf" target="_blank" rel="noopener">${icon('file')}${t.cv}</a>
        <a href="${github}" target="_blank" rel="noopener">GitHub</a>
        <a href="mailto:${email}">${t.write}</a>
      </div>`;
  }
  function contact(t){
    inside.innerHTML=heading(t.helloMail,'Contact')+`
      <p>${t.invite}</p><a id="email" href="mailto:${email}">${email}</a>
      <div class="actions">
        <a href="mailto:${email}" class="filled">${icon('mail')}${t.mailApp}</a>
        <button id="copyEmail">${icon('copy')}${t.copy}</button>
      </div><p role="status" class="notice"></p>`;
    const notice=$('.notice');
    $('#copyEmail').onclick=async()=>{
      try{await navigator.clipboard.writeText(email);notice.textContent=t.done}
      catch{
        const el=$('#email');if(!el)return;
        const range=document.createRange(), sel=window.getSelection();
        range.selectNodeContents(el);sel.removeAllRanges();sel.addRange(range);
        let copied=false;
        try{copied=document.execCommand('copy')}catch{}
        notice.textContent=copied?t.done:t.manual;
      }
    };
  }
  function signature(t){
    inside.innerHTML=heading(t.signature,'Pixel Type')+`
      <p>${t.signatureTip}</p>
      <div class="monitor"><canvas id="sign" width="1080" height="480" role="img" aria-label="QIU"></canvas></div>
      <div class="text-control">
       <input id="letters" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${t.placeholder}" placeholder="${t.placeholder}" maxlength="12">
       <button class="small-btn" id="clear">${icon('reset')}${t.reset}</button>
      </div>`;
    return instruments.sign($('#sign'),$('#letters'),$('#clear'));
  }
  function instrument(view,t){
    const wave=view==='signal';
    inside.innerHTML=heading(t[view],wave?'Oscilloscope':'Edge Camera')+`
      <p>${wave?t.signalTip:t.visionTip}</p>
      <div class="monitor"><canvas id="display" role="img" aria-label="${wave?t.signalAlt:t.visionAlt}" width="960" height="${wave?372:540}"></canvas></div>
      <div class="line"><label for="dial">${wave?t.mix:t.threshold}</label><output for="dial"></output></div>
      <input type="range" id="dial" min="0" max="${wave?75:340}" value="${wave?5:85}">
      <div class="line"><small>${wave?t.signalFoot:t.visionFoot}</small>
        <button class="small-btn" id="compare" aria-pressed="false">${icon('eye')}<span>${wave?t.ref:t.original}</span></button>
      </div>
      <p class="note">${wave?t.signalDetail:t.visionDetail}</p>
      ${wave?'':'<a class="project" href="'+github+'/FPGA_Edge_Detection" target="_blank" rel="noopener">'+t.repo+'</a>'}`;
    const dial=$('#dial'), compare=$('#compare'), canvas=$('#display'), output=$('output');
    let shown=false, active=true;
    function mount(){
      if(!active)return;
      const draw=wave?instruments.scope(canvas):instruments.edges(canvas,$('#scene'));
      function paint(){
        output.value=dial.value+(wave?'%':'');
        dial.setAttribute('aria-valuetext',output.value);
        compare.setAttribute('aria-pressed',String(shown));
        compare.querySelector('span').textContent=wave?(shown?t.solo:t.ref):(shown?t.edge:t.original);
        if(!wave)canvas.setAttribute('aria-label',shown?t.plainAlt:t.visionAlt);
        draw(Number(dial.value),shown);
      }
      dial.oninput=()=>{if(!wave)shown=false;paint()};
      compare.onclick=()=>{shown=!shown;paint()};paint();
    }
    if(wave)mount();
    else $('#scene').decode().then(mount).catch(()=>{if(active)canvas.parentElement.textContent=t.fail});
    return ()=>{active=false};
  }
  function open(view){
    const t=words[lang];
    dialog.dataset.view=view;
    if(view==='about')about(t);
    else if(view==='contact')contact(t);
    else if(view==='signature')dispose=signature(t);
    else dispose=instrument(view,t);
    dialog.showModal();inside.scrollTop=0;
  }
  document.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>open(button.dataset.open));
})();

