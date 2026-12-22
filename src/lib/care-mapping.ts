import { dateKey } from "./dates";
import type { Visit, Medicine } from "@/types/care";
export type AppointmentRow={id:string;title:string;provider_name:string|null;appointment_type:string;appointment_at:string;location:string|null;status:string};
export type MedicationRow={id:string;name:string;dosage:string;frequency:string;schedule_details:Record<string,unknown>;start_date:string;status:string};
export function appointmentFromRow(row:AppointmentRow):Visit{
 const date=new Date(row.appointment_at);
 return {id:row.id,doctor:row.title,specialty:row.provider_name||"Healthcare provider",date:dateKey(date),time:date.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",hour12:false}),mode:row.appointment_type==="Video call"?"Video call":"In person",place:row.location||"Location to be confirmed"};
}
export function medicationFromRow(row:MedicationRow):Medicine{
 return {id:row.id,name:row.name,dose:row.dosage,schedule:typeof row.schedule_details.time==="string"?row.schedule_details.time:"08:00",status:row.status==="completed"?"Completed":"Active",reminder:row.schedule_details.reminder===true};
}
