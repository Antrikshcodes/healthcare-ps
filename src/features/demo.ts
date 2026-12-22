import type { HealthRecord, Medicine, Visit, Activity } from "@/types/care";
import { dateKey } from "@/lib/dates";
export const providers = [
  {
    doctor: "Dr. Priya Shah",
    specialty: "General medicine",
    place: "Cedar Grove Clinic",
  },
  {
    doctor: "Dr. James Park",
    specialty: "Dermatology",
    place: "Lakeview Medical Centre",
  },
  {
    doctor: "Dr. Meera Roy",
    specialty: "Ophthalmology",
    place: "Willow Eye Clinic",
  },
];
export const initialMedicines: Medicine[] = [
  {
    name: "Vitamin D3",
    dose: "1,000 IU",
    schedule: "08:00",
    status: "Active",
    reminder: true,
  },
  {
    name: "Cetirizine",
    dose: "10 mg",
    schedule: "13:00",
    status: "Active",
    reminder: false,
  },
  {
    name: "Atorvastatin",
    dose: "10 mg",
    schedule: "20:00",
    status: "Active",
    reminder: true,
  },
  {
    name: "Amoxicillin",
    dose: "500 mg",
    schedule: "09:00",
    status: "Completed",
    reminder: false,
  },
];
export const initialActivity: Activity[] = [
  { title: "Blood panel added", when: "Yesterday", href: "/records" },
  { title: "Eye exam scheduled", when: "2 days ago", href: "/appointments" },
  {
    title: "Reminder enabled for Vitamin D3",
    when: "4 days ago",
    href: "/medications",
  },
];
export function createDemo(today: string) {
  function day(offset: number) {
    const d = new Date(today + "T12:00:00");
    d.setDate(d.getDate() + offset);
    return dateKey(d);
  }
  const visits: Visit[] = [
    {
      id: "v1",
      ...providers[0],
      date: day(1),
      time: "10:30",
      mode: "In person",
    },
    {
      id: "v2",
      ...providers[2],
      date: day(6),
      time: "14:00",
      mode: "In person",
    },
    {
      id: "v3",
      ...providers[1],
      date: day(-8),
      time: "11:15",
      mode: "Video call",
    },
    {
      id: "v4",
      ...providers[0],
      date: day(-26),
      time: "16:30",
      mode: "In person",
    },
  ];
  const records: HealthRecord[] = [
    {
      id: "r1",
      title: "Complete blood panel",
      category: "Lab report",
      provider: "Northstar Labs",
      date: day(-1),
      summary:
        "Sample report index for the annual checkup. Includes a cover page and two result sheets. No test values are shown.",
    },
    {
      id: "r2",
      title: "Dermatology consultation",
      category: "Visit note",
      provider: "Lakeview Medical Centre",
      date: day(-8),
      summary:
        "Video appointment with Dr. James Park. The sample note includes an appointment summary and a list of attachments.",
    },
    {
      id: "r3",
      title: "Prescription summary",
      category: "Prescription",
      provider: "Cedar Grove Clinic",
      date: day(-26),
      summary:
        "A fictional medication list from the general medicine visit. Open Medications to preview the schedule.",
    },
    {
      id: "r4",
      title: "Left wrist X-ray",
      category: "Imaging",
      provider: "Northstar Imaging",
      date: day(-46),
      summary:
        "Two views listed in this sample imaging entry. Image files and findings are omitted.",
    },
    {
      id: "r5",
      title: "Lipid panel",
      category: "Lab report",
      provider: "Northstar Labs",
      date: day(-58),
      summary:
        "Sample laboratory entry linked to a routine checkup. No results are included.",
    },
    {
      id: "r6",
      title: "Annual eye exam",
      category: "Visit note",
      provider: "Willow Eye Clinic",
      date: day(-365),
      summary:
        "Sample visit summary from last year’s appointment with Dr. Meera Roy.",
    },
  ];
  return { visits, records };
}
