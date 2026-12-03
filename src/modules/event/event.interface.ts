export interface ICreateEventPayload {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
};

export interface IEvent {
  id: number;
  title: string;
  description: string;
  category: string;
  date: string | Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: number;
  organizer_id: number;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface IEventFilterQuery {
  search?: string;
};




export type IUpdateEventPayload = Partial<ICreateEventPayload>