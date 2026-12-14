import crypto from "node:crypto";
export default async () => {
  const id=process.env.GOOGLE_CLIENT_ID, app=process.env.APP_URL;
  if(!id||!app)return new Response("Missing GOOGLE_CLIENT_ID or APP_URL environment variables.",{status:500});
  const state=crypto.randomBytes(24).toString("hex");
  const u=new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id",id);
  u.searchParams.set("redirect_uri",`${app}/.netlify/functions/auth-callback`);
  u.searchParams.set("response_type","code");
  u.searchParams.set("scope","https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email");
  u.searchParams.set("access_type","offline");
  u.searchParams.set("prompt","consent");
  u.searchParams.set("state",state);
  return new Response(null,{status:302,headers:{Location:u.toString(),"Set-Cookie":`oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/.netlify/functions; Max-Age=600`}});
};