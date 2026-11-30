importScripts('vendor/ffmpeg-core.js');
onmessage=async({data})=>{
  try {
    const parts=await Promise.all([0,1,2].map(async i=>{
      const response=await fetch('vendor/core.part'+i);
      if(!response.ok)throw Error('인코더 다운로드 실패');
      return response.arrayBuffer();
    }));
    const ff=await createFFmpegCore({wasmBinary:new Uint8Array(await new Blob(parts).arrayBuffer())});
    let logs=[];
    ff.setLogger(({message})=>logs.push(message));
    function exec(args,probe=false){
      logs=[];ff.reset();ff.exec(...args);
      if(!probe && ff.ret!==0)throw Error(logs.slice(-4).join(' '));
      return logs.join('\n');
    }
    const audio=[];
    for(const [i,file] of data.files.entries()){
      ff.FS.writeFile('input'+i,new Uint8Array(await file.arrayBuffer()));
      audio[i]=/Stream #.*Audio:/.test(exec(['-i','input'+i],true));
    }
    const listing=[];
    for(const [i,c] of data.clips.entries()){
      postMessage({progress:(i+1)+' / '+data.clips.length+' 클립 인코딩'});
      const args=['-ss',String(c.start),'-i','input'+c.media];
      if(!audio[c.media])args.push('-f','lavfi','-i','anullsrc=r=48000:cl=stereo');
      const filter=['scale=960:540:force_original_aspect_ratio=decrease','pad=960:540:(ow-iw)/2:(oh-ih)/2','setsar=1','fps=30'];
      if(c.look==='mono')filter.push('hue=s=0');
      if(c.look==='warm')filter.push('colorbalance=rs=.09:bs=-.09');
      const name='clip'+i+'.mp4';
      exec([...args,'-t',String(c.end-c.start),'-map','0:v:0','-map',audio[c.media]?'0:a:0':'1:a:0','-vf',filter.join(','),'-af','volume='+c.volume/100+',apad','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac','-ar','48000','-ac','2',name]);
      listing.push("file '"+name+"'");
    }
    ff.FS.writeFile('sequence.txt',new TextEncoder().encode(listing.join('\n')));
    exec(['-f','concat','-safe','0','-i','sequence.txt','-c','copy','-movflags','+faststart','result.mp4']);
    const bytes=ff.FS.readFile('result.mp4');
    postMessage({bytes:bytes.buffer},[bytes.buffer]);
  }catch(e){postMessage({error:String(e.message||e)})}
};
