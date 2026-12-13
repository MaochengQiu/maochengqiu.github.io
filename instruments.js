const instruments=(()=>{
  'use strict';
  function scope(canvas){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    function trace(amount,reference){
      ctx.save();ctx.beginPath();
      if(reference)ctx.setLineDash([9,8]);
      ctx.strokeStyle=reference?'#ffca85':'#a3ffd4';
      ctx.lineWidth=reference?2:4;ctx.shadowColor='#51f8ac';ctx.shadowBlur=reference?0:14;
      for(let x=0;x<=w;x++){
        const t=x/w*Math.PI*6;
        const y=h/2-h*.244*(Math.sin(t)+amount*Math.sin(3*t));
        ctx.lineTo(x,y);
      }
      ctx.stroke();ctx.restore();
    }
    return (value,reference)=>{
      ctx.fillStyle='#031411';ctx.fillRect(0,0,w,h);
      for(let j=0;j<=12;j++){
        ctx.strokeStyle=j===6?'#366556':'#16392f';ctx.lineWidth=j===6?2:1;
        ctx.beginPath();ctx.moveTo(w*j/12,0);ctx.lineTo(w*j/12,h);
        ctx.moveTo(0,h*j/12);ctx.lineTo(w,h*j/12);ctx.stroke();
      }
      if(reference)trace(0,true);
      trace(value/100,false);
    };
  }
  function edges(canvas,image){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    ctx.drawImage(image,0,0,w,h);
    const input=ctx.getImageData(0,0,w,h).data;
    const pixels=ctx.createImageData(w,h),data=pixels.data;
    const gray=new Float32Array(w*h), mag=new Float32Array(w*h);
    for(let p=0;p<gray.length;p++){
      gray[p]=.299*input[p*4]+.587*input[p*4+1]+.114*input[p*4+2];
    }
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;
      const gx=gray[i-w+1]-gray[i-w-1]+2*(gray[i+1]-gray[i-1])+gray[i+w+1]-gray[i+w-1];
      const gy=gray[i+w-1]-gray[i-w-1]+2*(gray[i+w]-gray[i-w])+gray[i+w+1]-gray[i-w+1];
      mag[i]=Math.sqrt(gx*gx+gy*gy);
    }
    return (threshold,original)=>{
      if(original){ctx.drawImage(image,0,0,w,h);return}
      for(let i=0,p=0;i<mag.length;i++,p+=4){
        const on=mag[i]>threshold;
        data[p]=on?157:5;data[p+1]=on?255:17;data[p+2]=on?211:18;data[p+3]=255;
      }
      ctx.putImageData(pixels,0,0);
    };
  }
  function sign(canvas,letters,clear){
    const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
    const mask=document.createElement('canvas');
    mask.width=w;mask.height=h;
    const pen=mask.getContext('2d',{willReadFrequently:true});
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let points=[],mouse=null,frame=0,closed=false;
    function run(){
      if(!frame&&!closed)frame=requestAnimationFrame(render);
    }
    function make(){
      if(closed)return;
      const text=letters.value.trim()||'QIU';
      canvas.setAttribute('aria-label',text);
      pen.clearRect(0,0,w,h);
      pen.font='800 360px DM, "Microsoft YaHei", sans-serif';
      const metrics=pen.measureText(text);
      const scale=Math.min(.89*w/Math.max(1,metrics.width),.77*h/Math.max(1,metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent));
      pen.save();pen.translate(w/2,h/2);pen.scale(scale,scale);
      pen.fillText(text,-metrics.width/2,(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
      pen.restore();
      const pixels=pen.getImageData(0,0,w,h).data;
      const step=scale<.38?6:scale<.65?8:12, latest=[];
      for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step){
        if(pixels[(y*w+x)*4+3]<108)continue;
        const old=points[latest.length];
        latest.push({x:!reduce&&old?old.x:x,y:!reduce&&old?old.y:y,tx:x,ty:y,r:step*.4});
      }
      points=latest;run();
    }
    function render(){
      frame=0;let moving=false;
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle='#a5ffd1';ctx.beginPath();
      for(const p of points){
        let x=p.tx,y=p.ty;
        if(mouse&&!reduce){
          const dx=x-mouse.x,dy=y-mouse.y,d=Math.hypot(dx,dy)||1;
          if(d<162){
            const push=(1-d/162)**2*95/d;
            x+=dx*push;y+=dy*push;
          }
        }
        p.x+=(x-p.x)*.24;p.y+=(y-p.y)*.24;
        if(Math.abs(x-p.x)+Math.abs(y-p.y)>.1)moving=true;
        ctx.moveTo(p.x+p.r,p.y);ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      }
      ctx.fill();if(moving)run();
    }
    function hover(e){
      const box=canvas.getBoundingClientRect();
      mouse={x:(e.clientX-box.left)*w/box.width,y:(e.clientY-box.top)*h/box.height};run();
    }
    function leave(){mouse=null;run()}
    canvas.onpointerdown=canvas.onpointermove=hover;
    canvas.onpointerleave=canvas.onpointercancel=canvas.onpointerup=leave;
    clear.onclick=()=>{letters.value='';leave();make()};
    letters.oninput=make;make();document.fonts.ready.then(make);
    return ()=>{closed=true;cancelAnimationFrame(frame);points=[]};
  }
  return {scope,edges,sign};
})();

