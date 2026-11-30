const el=id=>document.getElementById(id);
const media=[],history=[];
let clips=[],selected=-1,resultUrl,worker;
function checkpoint(){
  history.push({clips:structuredClone(clips),selected});
  if(history.length>80)history.shift();
}
function refresh(seek=true){
  const c=clips[selected],v=el('video');
  el('props').disabled=!c;
  el('export').disabled=!clips.length||!!worker;
  el('undo').disabled=!history.length;
  el('left').disabled=selected<=0;el('right').disabled=selected<0||selected===clips.length-1;el('remove').disabled=!c;
  el('clips').replaceChildren(...clips.map((clip,i)=>{
    const b=document.createElement('button');b.textContent=media[clip.media].file.name;
    const label=document.createElement('small');label.textContent=(clip.end-clip.start).toFixed(2)+'초';b.append(label);
    b.setAttribute('aria-pressed',String(selected===i));b.onclick=()=>{selected=i;refresh()};return b;
  }));
  el('total').textContent=clips.reduce((t,x)=>t+x.end-x.start,0).toFixed(2)+'초';
  if(!c){v.pause();v.removeAttribute('src');v.load();return}
  for(const k of ['start','end','volume','look'])el(k).value=c[k];
  const src=media[c.media].url;
  if(v.src!==src)v.src=src;
  if(seek)v.currentTime=c.start;
  v.volume=Math.min(1,c.volume/100);
  v.style.filter=c.look==='mono'?'grayscale(1)':c.look==='warm'?'sepia(.2)':'none';
}
function append(i){checkpoint();clips.push({media:i,start:0,end:media[i].duration,volume:100,look:'normal'});selected=clips.length-1;refresh()}
el('files').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';
  for(const file of files){
    const url=URL.createObjectURL(file),probe=document.createElement('video');
    probe.preload='metadata';
    try{
      await new Promise((ok,fail)=>{probe.onloadedmetadata=ok;probe.onerror=fail;probe.src=url});
      if(!Number.isFinite(probe.duration)||probe.duration<=0||!probe.videoWidth)throw Error();
      const i=media.push({file,url,duration:probe.duration})-1;
      const b=document.createElement('button');b.textContent=file.name+' ＋';b.onclick=()=>append(i);el('bin').append(b);append(i);
      el('status').textContent='클립을 선택하고 시작점과 종료점을 조정하세요.';
    }catch{URL.revokeObjectURL(url);el('status').textContent=file.name+' · 브라우저가 이 영상을 읽을 수 없습니다.'}
    finally{probe.removeAttribute('src');probe.load()}
  }
};
el('apply').onclick=()=>{
  const c=clips[selected],start=el('start').valueAsNumber,end=el('end').valueAsNumber,volume=el('volume').valueAsNumber;
  if(![start,end,volume].every(Number.isFinite)||start<0||end>media[c.media].duration+.00001||end-start<1/30||volume<0||volume>200){el('status').textContent='범위를 확인하세요. 최소 길이는 1/30초입니다.';return}
  checkpoint();Object.assign(c,{start,end,volume,look:el('look').value});refresh();el('status').textContent='클립 속성을 적용했습니다.';
};
el('split').onclick=()=>{
  const c=clips[selected],at=el('video').currentTime;
  if(at-c.start<1/30||c.end-at<1/30){el('status').textContent='클립 안쪽에서 분할 위치를 선택하세요.';return}
  checkpoint();clips.splice(selected,1,{...c,end:at},{...c,start:at});selected++;refresh()
};
function move(by){checkpoint();const dest=selected+by;[clips[selected],clips[dest]]=[clips[dest],clips[selected]];selected=dest;refresh()}
el('left').onclick=()=>move(-1);el('right').onclick=()=>move(1);
el('remove').onclick=()=>{checkpoint();clips.splice(selected,1);selected=Math.min(selected,clips.length-1);refresh()};
el('undo').onclick=()=>{const prev=history.pop();clips=prev.clips;selected=prev.selected;refresh()};
el('video').ontimeupdate=()=>{const c=clips[selected],v=el('video');if(c&&!v.paused&&v.currentTime>=c.end)v.pause()};
el('export').onclick=()=>{
  const job=new Worker('render.js');worker=job;el('export').disabled=true;el('status').textContent='인코더를 불러오는 중입니다.';
  function finish(){job.terminate();worker=null;refresh(false)}
  job.onerror=()=>{el('status').textContent='인코더를 시작하지 못했습니다.';finish()};
  job.onmessage=({data})=>{
    if(data.progress){el('status').textContent=data.progress;return}
    if(data.error)el('status').textContent='내보내기 실패 · '+data.error;
    else{
      if(resultUrl)URL.revokeObjectURL(resultUrl);
      resultUrl=URL.createObjectURL(new Blob([data.bytes],{type:'video/mp4'}));
      el('result').src=resultUrl;el('download').href=resultUrl;el('output').showModal();el('status').textContent='내보내기를 마쳤습니다.';
    }
    finish()
  };
  const ids=[...new Set(clips.map(c=>c.media))];
  job.postMessage({files:ids.map(i=>media[i].file),clips:clips.map(c=>({...c,media:ids.indexOf(c.media)}))});
};
el('close').onclick=()=>{el('result').pause();el('output').close()};
refresh();
