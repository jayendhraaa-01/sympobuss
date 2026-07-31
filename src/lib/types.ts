export type Role = 'super_admin' | 'college_admin' | 'transport_admin';

export interface College {
  id: string;
  name: string;
  location: string | null;
  logo_url: string | null;
  website: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  role: Role;
  college_id: string | null;
  created_at: string;
}

export interface Symposium {
  id: string;
  title: string;
  description: string;
  poster_url: string | null;
  date: string;
  time: string;
  venue: string;
  department: string;
  registration_link: string;
  coordinator_name: string;
  coordinator_phone: string;
  college_id: string;
  created_at: string;
  college?: College;
}

export interface CollegeBus {
  id: string;
  bus_no: string;
  route: string;
  stops: string[];
  departure_time: string;
  arrival_time: string;
  driver_name: string;
  driver_phone: string;
  college_id: string;
  created_at: string;
  college?: College;
}

export interface GovernmentBus {
  id: string;
  bus_no: string;
  route: string;
  stops: string[];
  timing: string;
  mapped_college_id: string | null;
  created_at: string;
  mapped_college?: College;
}

export interface BusSearchResult {
  id: string;
  bus_no: string;
  route: string;
  stops: string[];
  timing: string;
  destination: string;
  type: 'College Bus' | 'Government Bus';
}
