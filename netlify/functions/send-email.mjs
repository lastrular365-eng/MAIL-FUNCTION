import {getStore} from "@netlify/blobs";
const json=(data,status=200)=>Response.json(data,{status});
function b64url(s){return Buffer.from(s,"utf8").toString("base64").replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
export default async (req) => {
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const origin=req.headers.get("origin"), app=process.env.APP_URL;
 if(origin&&app&&new URL(origin).origin!==new URL(app).origin)return json({error:"Origin not allowed"},403);
 let data;try{data=await req.json()}catch{return json({error:"Invalid JSON"},400)}
 const to=String(data.to||"").trim(),subject=String(data.subject||"").trim(),message=String(data.message||"");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))return json({error:"Invalid recipient address"},400);
 if(!subject||subject.length>180||!message||message.length>20000)return json({error:"Subject or message is missing or too long"},400);
 const store=getStore("mailflow-private-oauth"),refresh=await store.get("gmail-refresh-token");
 if(!refresh)return json({error:"Google account is not connected"},401);
 try{
  const tokenRes=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,client_secret:process.env.GOOGLE_CLIENT_SECRET,refresh_token:refresh,grant_type:"refresh_token"})});
  const token=await tokenRes.json();if(!tokenRes.ok)throw new Error(token.error_description||token.error||"Could not refresh Google token");
  const raw=`To: ${to}\r\nSubject: ${subject.replace(/[\r\n]/g," ")}\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n${message.replace(/\r\n/g,"\n").replace(/\n/g,"\r\n")}`;
  const sendRes=await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{method:"POST",headers:{Authorization:`Bearer ${token.access_token}`,"Content-Type":"application/json"},body:JSON.stringify({raw:b64url(raw)})});
  const result=await sendRes.json();if(!sendRes.ok)throw new Error(result.error?.message||"Gmail API send failed");
  return json({ok:true,id:result.id});
 }catch(e){return json({error:e.message||"Send failed"},502)}
};