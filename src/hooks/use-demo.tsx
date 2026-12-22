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
  const client=browserClient(settings);
  useEffect(()=>{
    let active=true;
    async function load(){
      const [appointmentsResult,medicinesResult]=await Promise.all([
        client.from("appointments").select("id,title,provider_name,appointment_type,appointment_at,location,status").eq("status","scheduled").order("appointment_at"),
        client.from("medications").select("id,name,dosage,frequency,schedule_details,start_date,status").in("status",["active","completed"]).order("start_date",{ascending:false})
      ]);
      if(!active)return;
      if(!appointmentsResult.error && appointmentsResult.data){
        setVisits(sortVisits(appointmentsResult.data.map((row:AppointmentRow)=>appointmentFromRow(row))));
      }
      if(!medicinesResult.error && medicinesResult.data){
        const mapped:Medicine[]=medicinesResult.data.map((row:MedicationRow)=>medicationFromRow(row));
        setMedicines(mapped);
      }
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
  async function addMedicine(input:{name:string;dosage:string;frequency:string;startDate:string;time:string}){
    const {data:row,error}=await client.from("medications").insert({name:input.name,dosage:input.dosage,frequency:input.frequency,schedule_details:{time:input.time,reminder:false},start_date:input.startDate,status:"active"}).select("id,name,dosage,frequency,schedule_details,start_date,status").single();
    if(error||!row)throw new Error("Medication schedule could not be saved. Please retry.");
    setMedicines(items=>[{id:row.id,name:row.name,dose:row.dosage,schedule:input.time,status:"Active",reminder:false},...items]);
    log({title:"Medication schedule added: "+row.name,href:"/medications"});
  }
  async function toggleReminder(name:string){
    const medicine=medicines.find(m=>m.name===name);
    if(!medicine)throw new Error("Medication not found.");
    const next=!medicine.reminder;
    const {error}=await client.from("medications").update({
      schedule_details:{time:medicine.schedule,reminder:next}
    }).eq("id",(medicine as Medicine & {id?:string}).id||"");
    if(error)throw new Error("Reminder preference could not be saved. Please retry.");
    setMedicines(items=>items.map(m=>m.name===name?{...m,reminder:next}:m));
    log({title:"Reminder preference updated for "+name,href:"/medications"});
  }
  return {name,today,visits,medicines,activity,preferences,setPreferences,book,toggleReminder,addMedicine,loaded};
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
}function useWorkspace(today:string,name:string,userId:string,settings:PublicSettings) {
  const [data]=useState(()=>createDemo(today));
  const [visits,setVisits]=useState(data.visits);
  const [medicines,setMedicines]=useState(initialMedicines);
  const [activity,setActivity]=useState(initialActivity);
  const [preferences,setPreferences]=useState(defaults);
  const [loaded,setLoaded]=useState(false);
  const client=browserClient(settings);
  useEffect(()=>{
    let active=true;
    async function load(){
      const [appointmentsResult,medicinesResult]=await Promise.all([
        client.from("appointments").select("id,title,provider_name,appointment_type,appointment_at,location,status").eq("status","scheduled").order("appointment_at"),
        client.from("medications").select("id,name,dosage,frequency,schedule_details,start_date,status").in("status",["active","completed"]).order("start_date",{ascending:false})
      ]);
      if(!active)return;
      if(!appointmentsResult.error && appointmentsResult.data){
        setVisits(sortVisits(appointmentsResult.data.map(fromAppointment)));
      }
      if(!medicinesResult.error && medicinesResult.data){
        const mapped:Medicine[]=medicinesResult.data.map((row:MedicationRow)=>({
          name:row.name,dose:row.dosage,schedule:typeof row.schedule_details.time==="string"?row.schedule_details.time:"08:00",
          status:row.status==="completed"?"Completed":"Active", reminder:row.schedule_details.reminder===true,
          id:row.id
        }));
        setMedicines(mapped);
      }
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
    setVisits(items=>sortVisits([...items,fromAppointment(row as AppointmentRow)]));
    log({title:"Visit scheduled with "+visit.doctor,href:"/appointments"});
  }
  async function addMedicine(input:{name:string;dosage:string;frequency:string;startDate:string;time:string}){
    const {data:row,error}=await client.from("medications").insert({name:input.name,dosage:input.dosage,frequency:input.frequency,schedule_details:{time:input.time,reminder:false},start_date:input.startDate,status:"active"}).select("id,name,dosage,frequency,schedule_details,start_date,status").single();
    if(error||!row)throw new Error("Medication schedule could not be saved. Please retry.");
    setMedicines(items=>[{id:row.id,name:row.name,dose:row.dosage,schedule:input.time,status:"Active",reminder:false},...items]);
    log({title:"Medication schedule added: "+row.name,href:"/medications"});
  }
  async function toggleReminder(name:string){
    const medicine=medicines.find(m=>m.name===name);
    if(!medicine)throw new Error("Medication not found.");
    const next=!medicine.reminder;
    const {error}=await client.from("medications").update({
      schedule_details:{time:medicine.schedule,reminder:next}
    }).eq("id",(medicine as Medicine & {id?:string}).id||"");
    if(error)throw new Error("Reminder preference could not be saved. Please retry.");
    setMedicines(items=>items.map(m=>m.name===name?{...m,reminder:next}:m));
    log({title:"Reminder preference updated for "+name,href:"/medications"});
  }
  return {name,today,visits,medicines,activity,preferences,setPreferences,book,toggleReminder,addMedicine,loaded};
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
