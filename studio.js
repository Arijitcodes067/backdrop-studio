const el=id=>document.getElementById(id);
const canvas=el("art"),ctx=canvas.getContext("2d");
const palettes={Orchid:["26133b","745aab","d991c9","fff0db"],Cobalt:["061932","18488c","58baca","e7fcf1"],Apricot:["562b41","db7974","ffd5a1","fff3d3"]};
let fields,background,product,request=0,fileRequest=0;
function noise(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed+.5)/4294967296};
}
async function light(seed=Number(el("seed").value),palette=el("palette").value){
  if(!fields){
    const response=await fetch("model.json");
    if(!response.ok) throw Error("Could not load lighting model.");
    const model=await response.json();
    const bytes=Uint8Array.from(atob(model.fields),c=>c.charCodeAt(0));
    const view=new DataView(bytes.buffer);
    fields=Float32Array.from({length:bytes.length/2},(_,i)=>view.getInt16(i*2,true)/model.scale);
  }
  const rng=noise(seed), values=fields.slice(0,1024);
  for(let k=1;k<=14;k++){
    const weight=Math.sqrt(-2*Math.log(rng()))*Math.cos(2*Math.PI*rng());
    for(let i=0;i<1024;i++)values[i]+=weight*fields[1024*k+i];
  }
  const low=Math.min(...values),span=Math.max(...values)-low;
  const colours=palettes[palette].map(hex=>hex.match(/../g).map(x=>parseInt(x,16)));
  const tile=document.createElement("canvas");tile.width=tile.height=32;
  const painter=tile.getContext("2d"),pixels=painter.createImageData(32,32);
  values.forEach((v,i)=>{
    const t=3*(v-low)/span,start=Math.min(2,Math.floor(t)),mix=t-start;
    for(let c=0;c<3;c++)pixels.data[i*4+c]=colours[start][c]*(1-mix)+colours[start+1][c]*mix;
    pixels.data[i*4+3]=255;
  });
  painter.putImageData(pixels,0,0);return tile;
}
function draw(){
  if(!background)return;
  ctx.imageSmoothingQuality="high";ctx.drawImage(background,0,0,768,768);
  if(product){const scale=550/Math.max(product.width,product.height),w=product.width*scale,h=product.height*scale;
    ctx.save();ctx.shadowBlur=14;ctx.shadowOffsetY=10;ctx.shadowColor="#0005";ctx.drawImage(product,(768-w)/2,(768-h)/2,w,h);ctx.restore();}
  el("save").disabled=false;
}
async function generate(){
  const id=++request;
  const prompt=el("prompt").value.trim();
  const remote=el("mode").selectedIndex===1;
  el("status").textContent="Generating…";
  try{
    let image;
    if(remote){
      if(!prompt || prompt.length>600)throw Error("Enter a scene description of 1–600 characters.");
      const response=await fetch("/api/scene",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
      if([404,501,503].includes(response.status)){
        const seed=Array.from(prompt.toLowerCase()).reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)|0,17);
        const palette=/cool|blue|ocean|icy|water|night/i.test(prompt)?"Cobalt":/orchid|pink|purple|violet/i.test(prompt)?"Orchid":"Apricot";
        const tile=await light(seed,palette);
        image=document.createElement("canvas");image.width=image.height=768;
        const c=image.getContext("2d");c.imageSmoothingQuality="high";c.drawImage(tile,0,0,768,768);
        if(/table|surface|floor|studio|pedestal/i.test(prompt)){
          const g=c.createLinearGradient(0,485,0,768);g.addColorStop(0,"#ffffff60");g.addColorStop(1,"#30203028");c.fillStyle=g;c.fillRect(0,485,768,283);
        }
      }else{
        if(!response.ok)throw Error((await response.json()).error);
        image=await createImageBitmap(await response.blob());
      }
    }else{
      if(!el("seed").reportValidity())throw Error("Enter a whole-number seed within the displayed range.");
      image=await light();
    }
    if(id!==request){image.close?.();return;}
    background?.close?.();
    background=image;draw();el("status").textContent="Ready to download.";
  }catch(e){if(id===request)el("status").textContent=e.message;}
}
el("mode").onchange=()=>{request++;const remote=el("mode").selectedIndex===1;el("colour").hidden=remote;el("promptbox").hidden=!remote;el("status").textContent="";};
el("palette").onchange=generate;el("generate").onclick=generate;
el("shuffle").onclick=()=>{el("seed").value=crypto.getRandomValues(new Uint32Array(1))[0]>>>1;generate();};
el("product").onchange = async () => {
  const id = ++fileRequest;
  const file = el("product").files[0];
  try {
    const image = file ? await createImageBitmap(file) : null;
    if (id !== fileRequest) { image?.close(); return; }
    product?.close();
    product = image;
    draw();
    el("status").textContent = image ? "Product added to the preview." : "Product removed.";
  } catch {
    if (id !== fileRequest) return;
    el("product").value = "";
    product?.close();
    product = null;
    draw();
    el("status").textContent = "Could not read that image. Choose a PNG or WebP.";
  }
};
el("save").onclick = () => canvas.toBlob(blob => {
  if (!blob) {
    el("status").textContent = "PNG export failed. Please try again.";
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "backdrop-studio.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}, "image/png");
generate();
