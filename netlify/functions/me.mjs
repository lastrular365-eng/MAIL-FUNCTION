import {getStore} from "@netlify/blobs";
export default async () => {
 const store=getStore("mailflow-private-oauth");
 const email=await store.get("gmail-account-email");
 if(!email)return Response.json({connected:false},{status:401});
 return Response.json({connected:true,email});
};