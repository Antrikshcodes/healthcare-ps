export type Visit = {
  id: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  mode: "In person" | "Video call";
  place: string;
};
export type HealthRecord = {
  id: string;
  title: string;
  category: "Lab report" | "Prescription" | "Imaging" | "Visit note";
  date: string;
  provider: string;
  summary: string;
};
export type Medicine = {
  name: string;
  dose: string;
  schedule: string;
  status: "Active" | "Completed";
  reminder: boolean;
};
export type Activity = { title: string; when: string; href: string };
