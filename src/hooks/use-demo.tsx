"use client";
import { useContext, createContext, useState, useSyncExternalStore, useEffect } from "react";
import { createDemo, initialActivity, initialMedicines } from "@/features/demo";
import { dateKey, sortVisits } from "@/lib/dates";
import type { Visit, Activity, Medicine } from "@/types/care";
import { appointmentFromRow, medicationFromRow, type AppointmentRow, type MedicationRow } from "@/lib/care-mapping";
import { LoadingState } from "@/components/ui/shared";
import { browserClient } from "@/lib/supabase/browser";
import type { PublicSettings } from "@/lib/supabase/config";

const defaults = { visits: true, records: true, large: false, private: false };

function useWorkspace(today:string,name:string,userId:string,settings:PublicSettings) {
  const [data]=useState(()=>createDemo(today));
  const [visits,setVisits]=useState(data.visits);
  const [medicines,setMedicines]=useState(initialMedicines);
  const [activity,setActivity]=useState(initialActivity);
  const [preferences,setPreferences]=useState(defaults);
  const [loaded,setLoaded]=useState(false);
  useEffect(()=>{
    try {
      const saved=window.localStorage.getItem("medibridge-preferences:"+userId);
      if(saved){const parsed=JSON.parse(saved);if(parsed&&typeof parsed==="object")setPreferences({...defaults,...parsed});}
    } catch { /* Storage can be unavailable; defaults remain usable. */ }
  },[userId]);
  useEffect(()=>{
    try { window.localStorage.setItem("medibridge-preferences:"+userId,JSON.stringify(preferences)); }
    catch { /* Nonessential display preferences remain in session state. */ }
  },[preferences,userId]);
  const client=browserClient(settings);

  useEffect(()=>{
    let active=true;
    async function load(){
      const [appointmentsResult,medicinesResult]=await Promise.all([
        client.from("appointments").select("id,title,provider_name,appointment_type,appointment_at,location,status").eq("status","scheduled").order("appointment_at"),
        client.from("medications").select("id,name,dosage,frequency,schedule_details,start_date,status").in("status",["active","completed"]).order("start_date",{ascending:false})
      ]);
      if(!active)return;
      setVisits(appointmentsResult.error||!appointmentsResult.data?[]:sortVisits(appointmentsResult.data.map((row:AppointmentRow)=>appointmentFromRow(row))));
      setMedicines(medicinesResult.error||!medicinesResult.data?[]:medicinesResult.data.map((row:MedicationRow)=>medicationFromRow(row)));
      setLoaded(true);
    }
    void load();
    return ()=>{active=false;};
  },[userId,settings.url,settings.key]);

  function log(entry:Omit<Activity,"when">){setActivity(items=>[{...entry,when:"Just now"},...items]);}

  async function book(visit:Visit){
    const appointmentAt=new Date(visit.date+"T"+visit.time);
    const {data:row,error}=await client.from("appointments").insert({
      title:visit.doctor,provider_name:visit.specialty,appointment_type:visit.mode,
      appointment_at:appointmentAt.toISOString(),location:visit.place,status:"scheduled"
    }).select("id,title,provider_name,appointment_type,appointment_at,location,status").single();
    if(error||!row)throw new Error("Appointment could not be saved. Please retry.");
    setVisits(items=>sortVisits([...items,appointmentFromRow(row as AppointmentRow)]));
    log({title:"Visit scheduled with "+visit.doctor,href:"/appointments"});
  }

  async function removeAppointment(id:string){
    const {data,error}=await client.from("appointments").delete().eq("id",id).select("id").maybeSingle();
    if(error||!data)throw new Error("Appointment could not be removed. Please retry.");
    setVisits(items=>items.filter(v=>v.id!==id));
    log({title:"Appointment removed from your workspace",href:"/appointments"});
  }

  async function addMedicine(input:{name:string;dosage:string;frequency:string;startDate:string;time:string}){
    const {data:row,error}=await client.from("medications").insert({
      name:input.name,dosage:input.dosage,frequency:input.frequency,
      schedule_details:{time:input.time,reminder:false},start_date:input.startDate,status:"active"
    }).select("id,name,dosage,frequency,schedule_details,start_date,status").single();
    if(error||!row)throw new Error("Medication schedule could not be saved. Please retry.");
    setMedicines(items=>[medicationFromRow(row as MedicationRow),...items]);
    log({title:"Medication schedule added: "+row.name,href:"/medications"});
  }

  async function completeMedicine(id:string){
    const {data,error}=await client.from("medications").update({status:"completed",schedule_details:{time:medicines.find(m=>m.id===id)?.schedule||"08:00",reminder:false}}).eq("id",id).select("id").maybeSingle();
    if(error||!data)throw new Error("Medication status could not be updated. Please retry.");
    setMedicines(items=>items.map(m=>m.id===id?{...m,status:"Completed",reminder:false}:m));
    log({title:"Medication schedule marked completed",href:"/medications"});
  }

  async function removeMedicine(id:string){
    const {data,error}=await client.from("medications").delete().eq("id",id).select("id").maybeSingle();
    if(error||!data)throw new Error("Medication schedule could not be removed. Please retry.");
    setMedicines(items=>items.filter(m=>m.id!==id));
    log({title:"Medication schedule removed",href:"/medications"});
  }

  async function toggleReminder(name:string){
    const medicine=medicines.find(m=>m.name===name);
    if(!medicine?.id)throw new Error("Medication record not found.");
    const next=!medicine.reminder;
    const {data,error}=await client.from("medications").update({
      schedule_details:{time:medicine.schedule,reminder:next}
    }).eq("id",medicine.id).select("id").maybeSingle();
    if(error||!data)throw new Error("Reminder preference could not be saved. Please retry.");
    setMedicines(items=>items.map(m=>m.id===medicine.id?{...m,reminder:next}:m));
    log({title:"Reminder preference updated for "+name,href:"/medications"});
  }
  return {name,today,visits,medicines,activity,preferences,setPreferences,book,removeAppointment,toggleReminder,addMedicine,completeMedicine,removeMedicine,loaded};
}

const Context=createContext<ReturnType<typeof useWorkspace>|null>(null);
export function useDemo(){const value=useContext(Context);if(!value)throw Error("Workspace required");return value;}
const subscribe=()=>()=>{};
export function DemoProvider({children,name,userId,settings}:{children:React.ReactNode;name:string;userId:string;settings:PublicSettings}){
 const ready=useSyncExternalStore(subscribe,()=>true,()=>false);
 return ready?<Workspace name={name} userId={userId} settings={settings}>{children}</Workspace>:<LoadingState/>;
}
function Workspace({children,name,userId,settings}:{children:React.ReactNode;name:string;userId:string;settings:PublicSettings}){
 const [today]=useState(()=>dateKey(new Date()));
 const state=useWorkspace(today,name,userId,settings);
 return <Context.Provider value={state}><div className={state.preferences.large?"large-type":undefined}>{children}</div></Context.Provider>;
}
