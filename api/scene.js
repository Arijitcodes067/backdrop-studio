module.exports=async function handler(req,res){
  if(req.method!=="POST")return res.status(405).json({error:"Use POST."});
  const prompt=typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
  if(!prompt || prompt.length>600)return res.status(400).json({error:"Enter a prompt of 1–600 characters."});
  const {SCENE_API_URL,SCENE_API_TOKEN}=process.env;
  if(!SCENE_API_URL||!SCENE_API_TOKEN)return res.status(503).json({error:"Hosted text generation needs a configured inference endpoint. Colour studio is available now."});
  try{
    const r=await fetch(SCENE_API_URL,{method:"POST",headers:{Authorization:"Bearer "+SCENE_API_TOKEN,"Content-Type":"application/json",Accept:"image/png"},body:JSON.stringify({inputs:"Empty product photography setting, clear centre. "+prompt}),signal:AbortSignal.timeout(50000)});
    if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))throw Error();
    res.setHeader("Content-Type",r.headers.get("content-type"));res.status(200).send(Buffer.from(await r.arrayBuffer()));
  }catch{res.status(502).json({error:"The image provider could not generate this scene."});}
};
