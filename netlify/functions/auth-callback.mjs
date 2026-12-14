import {getStore} from "@netlify/blobs";
function cookie(req,name){return (req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.split("=").slice(1).join("=")}
export default async (req) => {
 const app=process.env.APP_URL, code=new URL(req.url).searchParams.get("code"), state=new URL(req.url).searchParams.get("state");
 const saved=cookie(req,"oauth_state");
 const headers={"Set-Cookie":"oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/.netlify/functions; Max-Age=0"};
 if(!code||!state||!saved||state!==saved)return new Response("OAuth state check failed. Please connect again.",{status:400,headers});
 try{
  const body=new URLSearchParams({code,client_id:process.env.GOOGLE_CLIENT_ID,client_secret:process.env.GOOGLE_CLIENT_SECRET,redirect_uri:`${app}/.netlify/functions/auth-callback`,grant_type:"authorization_code"});
  const tokenRes=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
  const tokens=await tokenRes.json();if(!tokenRes.ok)throw new Error(tokens.error_description||tokens.error||"Token exchange failed");
  const store=getStore("mailflow-private-oauth");
  const old=await store.get("gmail-refresh-token");
  if(tokens.refresh_token)await store.set("gmail-refresh-token",tokens.refresh_token);
  else if(!old)throw new Error("Google did not return a refresh token. Revoke app access in Google Account and connect again.");
  const info=await fetch("https://www.googleapis.com/oauth2/v2/userinfo",{headers:{Authorization:`Bearer ${tokens.access_token}`}});
  const user=await info.json();if(!info.ok)throw new Error("Could not read Google account email");
  await store.set("gmail-account-email",user.email||"Connected Google account");
  return new Response(null,{status:302,headers:{...headers,Location:`${app}/?connected=1`}});
 }catch(e){return new Response(null,{status:302,headers:{...headers,Location:`${app}/?error=${encodeURIComponent(e.message)}`}})}
};