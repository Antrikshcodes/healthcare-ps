"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Bell, BellOff, Pill, Clock3, Plus, CheckCircle2, Trash2 } from "lucide-react";
import { useDemo } from "@/hooks/use-demo";
import { Badge, Filters, PageHeader, Tile } from "@/components/ui/shared";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Medicine } from "@/types/care";
import { timeLabel, dateKey } from "@/lib/dates";
function AddMedicine(){
 const {addMedicine}=useDemo();
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  const form=new FormData(event.currentTarget);
  const name=String(form.get("name")||"").trim(),dosage=String(form.get("dosage")||"").trim(),frequency=String(form.get("frequency")||"").trim(),startDate=String(form.get("start_date")||""),time=String(form.get("time")||"");
  if(!name||!dosage||!frequency||!startDate||!time){setError("Complete every field before saving.");return;}
  setBusy(true);setError("");
  try{await addMedicine({name,dosage,frequency,startDate,time});setOpen(false);}
  catch(e){setError(e instanceof Error?e.message:"Could not save this schedule.");}
  finally{setBusy(false);}
 }
 return <Dialog title="Add medication schedule" description="Record a medication schedule provided by your healthcare professional. MediBridge does not recommend medicines." open={open} onOpenChange={setOpen} trigger={<Button><Plus/>Add medication</Button>}>
 <form className="stack" onSubmit={submit}>
  <label className="label">Medication name<input className="field" name="name" maxLength={200} required placeholder="Medication name"/></label>
  <label className="label">Dosage<input className="field" name="dosage" maxLength={120} required placeholder="As prescribed"/></label>
  <label className="label">Frequency<input className="field" name="frequency" maxLength={120} required placeholder="e.g. Once daily (as prescribed)"/></label>
  <label className="label">Start date<input className="field" name="start_date" type="date" required defaultValue={dateKey(new Date())}/></label>
  <label className="label">Schedule time<input className="field" name="time" type="time" required defaultValue="08:00"/></label>
  {error&&<p role="alert" className="text-red-700">{error}</p>}
  <Button type="submit" disabled={busy}>{busy?"Saving…":"Save schedule"}</Button>
 </form>
 </Dialog>;
}
export function MedicationCard({medicine:m,compact=false}:{medicine:Medicine;compact?:boolean}){
 const {toggleReminder,completeMedicine,removeMedicine}=useDemo();const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 const complete=m.status==="Completed";
 async function toggle(){setError("");try{await toggleReminder(m.name);}catch(e){setError(e instanceof Error?e.message:"Could not update preference.");}}
 async function markComplete(){if(!m.id||busy)return;setBusy(true);setError("");try{await completeMedicine(m.id);}catch(e){setError(e instanceof Error?e.message:"Could not update status.");}finally{setBusy(false);}}
 async function remove(){if(!m.id||busy)return;if(!window.confirm("Remove this medication schedule from your account?"))return;setBusy(true);setError("");try{await removeMedicine(m.id);}catch(e){setError(e instanceof Error?e.message:"Could not remove schedule.");}finally{setBusy(false);}}
 return <article id={m.name.replaceAll(" ","-")} className={compact?"between py-3":"panel grid gap-5 p-5 target:ring-2 target:ring-brand"}>
  <div className="between"><div className="row"><Tile icon={Pill} tone={complete?"gray":"orange"}/><div><h3>{m.name}</h3><p className="detail">{m.dose}{compact&&" · "+timeLabel(m.schedule)}</p></div></div>{!compact&&<Badge tone={complete?"gray":"green"}>{m.status}</Badge>}</div>
  {!compact&&<p className="row text-muted"><Clock3 size={17}/>{complete?"Previous schedule":"Schedule"} · {timeLabel(m.schedule)}</p>}
  {!complete&&<Button variant={m.reminder?"soft":"outline"} size={compact?"icon":"normal"} onClick={()=>void toggle()} aria-pressed={m.reminder} aria-label={"Reminder for "+m.name} title="Save reminder preference">{m.reminder?<Bell/>:<BellOff/>}{!compact&&(m.reminder?"Reminder preference on":"Reminder preference off")}</Button>}
  {!compact&&m.id&&<div className="row flex-wrap"><Button variant="outline" disabled={busy||complete} onClick={()=>void markComplete()}><CheckCircle2/>Mark completed</Button><Button variant="ghost" disabled={busy} onClick={()=>void remove()}><Trash2/>Remove schedule</Button></div>}
  {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}
 </article>;
}
const options=["Active","Completed"] as const;
export function Medications(){
 const {medicines,loaded}=useDemo();
 const [tab,setTab]=useState<Medicine["status"]>(useSearchParams().get("show")==="Completed"?"Completed":"Active");
 return <div className="stack">
  <PageHeader title="Medications" subtitle="Manage medication schedules recorded from your healthcare professional. No reminders are sent to your device."><AddMedicine/></PageHeader>
  <Filters label="Medication status" options={options} value={tab} onChange={setTab}/>
  {!loaded?<p role="status" className="detail">Loading saved schedules…</p>:medicines.filter(m=>m.status===tab).length?
   <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{medicines.filter(m=>m.status===tab).map(m=><MedicationCard key={m.id||m.name} medicine={m}/>)}</div>:
   <div className="panel p-6"><h2 className="text-lg">No {tab.toLowerCase()} schedules</h2><p className="detail mt-2">Add a schedule if your clinician has prescribed a medication.</p></div>}
  <p className="detail">Reminder preference is saved to your account, but this prototype does not deliver device notifications. Never start, stop, or change medicines based on this app.</p>
 </div>;
}
