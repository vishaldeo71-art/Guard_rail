"use client";
import { useState } from "react";
import { useAccount } from "wagmi";
import { WalletAuth } from "./WalletAuth";
import { useRouter } from "next/navigation";
type Form = { displayName:string; email:string; accountType:"REPORTER"|"PARTNER"; notifyEmail:boolean; orgName:string; orgWebsite:string; orgType:string; useCase:string };
export function SignupForm() {
 const [step,setStep]=useState(1), [form,setForm]=useState<Form>({displayName:"",email:"",accountType:"REPORTER",notifyEmail:false,orgName:"",orgWebsite:"",orgType:"",useCase:""});
 const [accepted,setAccepted]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const {address}=useAccount(); const router=useRouter();
 const update=(k:keyof Form,v:string|boolean)=>setForm(p=>({...p,[k]:v}));
 async function create(){setBusy(true);setError("");try{
   const res=await fetch("/api/me",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
   const data=await res.json(); if(!res.ok) throw new Error(data.error||"Could not create profile.");
   router.push("/profile");
 }catch(e){setError(e instanceof Error?e.message:"Something went wrong.");}finally{setBusy(false);}}
 return <div className="space-y-6">
  <div className="flex items-center gap-2">{[1,2,3].map(n=><div key={n} className="flex-1"><div className={`h-2 rounded-full ${step>=n?"bg-indigo-700":"bg-slate-200"}`}/><p className="mt-2 text-xs text-slate-500">Step {n}</p></div>)}</div>
  {step===1&&<section className="space-y-4"><h2 className="text-xl font-bold">Prove wallet ownership</h2><p className="text-sm text-slate-600">Connect your primary wallet and sign the free SIWE message. No gas and no funds move.</p><WalletAuth mode="signup"/>{address&&<p className="text-xs text-slate-500">Connected: {address}</p>}<button className="btn-primary w-full" disabled={!address} onClick={()=>setStep(2)}>Continue</button><p className="text-xs text-slate-500">If you are new, the sign-in flow will return you here after wallet verification.</p></section>}
  {step===2&&<section className="space-y-4"><h2 className="text-xl font-bold">Set up your account</h2>
   <label className="field-label">Account type<select className="field" value={form.accountType} onChange={e=>update("accountType",e.target.value)}><option value="REPORTER">Reporter</option><option value="PARTNER">Partner</option></select></label>
   <label className="field-label">Display name *<input className="field" minLength={2} maxLength={40} value={form.displayName} onChange={e=>update("displayName",e.target.value)} placeholder="How should we address you?"/></label>
   <label className="field-label">Email {form.accountType==="PARTNER"?"*":"(optional)"}<input className="field" type="email" value={form.email} onChange={e=>update("email",e.target.value)} placeholder="you@example.com"/></label>
   <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={form.notifyEmail} onChange={e=>update("notifyEmail",e.target.checked)} className="mt-1 h-4 w-4 accent-indigo-700"/>Email me when an NFT in my wallet is flagged</label>
   {form.accountType==="PARTNER"&&<div className="space-y-3 rounded-xl border border-slate-200 p-4"><h3 className="font-semibold">Organization details</h3>
    <label className="field-label">Organization name *<input className="field" value={form.orgName} onChange={e=>update("orgName",e.target.value)} /></label>
    <label className="field-label">Organization website *<input className="field" type="url" placeholder="https://example.com" value={form.orgWebsite} onChange={e=>update("orgWebsite",e.target.value)} /></label>
    <label className="field-label">Organization type *<select className="field" value={form.orgType} onChange={e=>update("orgType",e.target.value)}><option value="">Choose type</option>{["marketplace","wallet","security team","other"].map(x=><option key={x}>{x}</option>)}</select></label>
    <label className="field-label">Short use case<textarea className="field" maxLength={300} rows={3} value={form.useCase} onChange={e=>update("useCase",e.target.value)} placeholder="How might your team use registry data?"/></label>
   </div>}
   <div className="flex gap-3"><button className="btn-secondary flex-1" onClick={()=>setStep(1)}>Back</button><button className="btn-primary flex-1" onClick={()=>{if(form.displayName.trim().length<2||form.displayName.length>40){setError("Display name must be 2–40 characters.");return;}if(form.accountType==="PARTNER"&&(!form.email||!form.orgName||!form.orgWebsite||!form.orgType)){setError("Complete all required partner fields.");return;}setError("");setStep(3)}}>Review</button></div>
  </section>}
  {step===3&&<section className="space-y-4"><h2 className="text-xl font-bold">Review your account</h2><div className="rounded-xl border border-slate-200 p-4 text-sm space-y-2"><p><b>Wallet:</b> {address||"Connected wallet"}</p><p><b>Display name:</b> {form.displayName}</p><p><b>Account:</b> {form.accountType}</p><p><b>Email:</b> {form.email||"Not provided"}</p>{form.accountType==="PARTNER"&&<><p><b>Organization:</b> {form.orgName}</p><p><b>Website:</b> {form.orgWebsite}</p><p><b>Type:</b> {form.orgType}</p><p><b>Use case:</b> {form.useCase||"Not provided"}</p></>}</div>
   <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1 h-4 w-4 accent-indigo-700"/>I understand flags are warnings, not proof.</label>
   <div className="flex gap-3"><button className="btn-secondary flex-1" onClick={()=>setStep(2)}>Back</button><button className="btn-primary flex-1" disabled={!accepted||busy} onClick={create}>{busy?"Creating…":"Create account"}</button></div>
  </section>}
  {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
 </div>;
}
