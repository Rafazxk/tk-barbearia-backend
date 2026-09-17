import type { IClientAppointment } from "./IClienteRepository.js";

export interface IBookedSlot {
  inicio: string;
  duracao: number;
}

export interface IAppointmentInput {
  clienteNome: string;
  clienteTelefone: string;
  dataHora: string;
  barbeiroId: number;
  duracaoMinutos: number;
  precoTotal: number | string | null;
}

export interface IAppointmentsFilters {
  date?: string | undefined;
  barberId?: number | undefined;
  order?: "asc" | "desc" | undefined;
  onlyPending?: boolean | undefined;
}

export interface IAppointmentEnriched {
  id: number;
  clienteNome: string;
  clienteTelefone: string;
  dataHora: Date;
  barbeiroId: number;

  status: "pendente" | "confirmado" | "concluido";

  servicos: {
    id: number;
    nome: string;
    preco: string | number;
    duracaoMinutos: number;
    precoTotal?: string | number;
  }[];
  totalPreco: number;
  totalDuracao: number;
}

export interface IDashboardStats {
  appointmentsToday: number;
  revenueToday: string;
  appointmentsThisWeek: number;
}

export interface IAppointmentsRepository {
  findAll(filters?: IAppointmentsFilters): Promise<any[]>;
  findById(id: number): Promise<any | null>;
  findByBarberAndDateTime(
  barberId: number,
  dateTime: Date
): Promise<any | null>;
  findServicesByAppointmentId(appointmentId: number): Promise<any[]>;
  create(data: { clienteNome: string; clienteTelefone: string; dataHora: Date; barbeiroId: number, duracaoMinutos: number, precoTotal: number | string | undefined }): Promise<any>;
  update(id: number, data: any): Promise<any | null>;
  delete(id: number): Promise<boolean>;
  linkServices(appointmentId: number, serviceIds: number[]): Promise<void>;
  unlinkServices(appointmentId: number): Promise<void>;
  getStatsToday(barberId: number, date?: string): Promise<IDashboardStats>;
  findFrequentClients(barberId?: number): Promise<any[]>;
  listByClientPhone(clientPhone: string): Promise<IClientAppointment[]>;
  findAvailableSlots(barberId: number, date: string, duracaoMinutos: number): Promise<string[]>;
  findBookedSlotsByDate(barberId: number, date: string): Promise<IBookedSlot[]>;
  findRecebimentosByPeriod(startDate: string, endDate: string, barberId?: number): Promise<any[]>;
  findMinimumServiceDuration(): Promise<number>;
}