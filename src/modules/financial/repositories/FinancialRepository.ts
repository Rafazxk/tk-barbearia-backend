// backend/src/repositories/financial.repository.ts
import { db, appointmentsTable, appointmentServicesTable, servicesTable } from "../../../database/index.js";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { DateTime } from "../../../shared/time/DateTime.js";

export async function findRecebimentosByPeriod(startDate: string, endDate: string, barberId?: number) {
  const inicio = DateTime.fromDateOnly(startDate).startOfDay().toDate();
  const fim = DateTime.fromDateOnly(endDate).endOfDay().toDate();

  const conditions = [
    gte(appointmentsTable.dataHora, inicio),
    lte(appointmentsTable.dataHora, fim)
  ];

  if (barberId) {
    conditions.push(eq(appointmentsTable.barbeiroId, barberId));
  }

  // Verifica se há preço no agendamento; se nulo, calcula pela soma da tabela de serviços
  const results = await db
    .select({
      id: appointmentsTable.id,
      dataHora: appointmentsTable.dataHora,
      cliente: appointmentsTable.clienteNome,
      valorTotal: sql<number>`
        COALESCE(
          ${appointmentsTable.precoTotal},
          SUM(${servicesTable.preco}),
          0
        )
      `.as("valorTotal"),
    })
    .from(appointmentsTable)
    .leftJoin(
      appointmentServicesTable,
      eq(appointmentServicesTable.appointmentId, appointmentsTable.id)
    )
    .leftJoin(
      servicesTable,
      eq(servicesTable.id, appointmentServicesTable.serviceId)
    )
    .where(and(...conditions))
    .groupBy(appointmentsTable.id, appointmentsTable.clienteNome, appointmentsTable.dataHora, appointmentsTable.precoTotal)
    .orderBy(desc(appointmentsTable.dataHora));

  return results.map(item => ({
    ...item,
    valorTotal: Number(item.valorTotal || 0)
  }));
}

// Função auxiliar para somar recebimentos em um intervalo genérico
async function getRevenueByDateRange(inicio: Date, fim: Date, barberId?: number) {
  const conditions = [
    gte(appointmentsTable.dataHora, inicio),
    lte(appointmentsTable.dataHora, fim)
  ];

  if (barberId) {
    conditions.push(eq(appointmentsTable.barbeiroId, barberId));
  }

  const [result] = await db
    .select({
      total: sql<number>`
        COALESCE(
          SUM(
            COALESCE(${appointmentsTable.precoTotal}, ${servicesTable.preco})
          ),
          0
        )
      `.as("total")
    })
    .from(appointmentsTable)
    .leftJoin(
      appointmentServicesTable,
      eq(appointmentServicesTable.appointmentId, appointmentsTable.id)
    )
    .leftJoin(
      servicesTable,
      eq(servicesTable.id, appointmentServicesTable.serviceId)
    )
    .where(and(...conditions));

  return Number(result?.total || 0);
}

export async function getFinancialSummary(barberId?: number, dateStr?: string) {
  // Cria o objeto DateTime com base na data recebida ou na data atual
  const now = dateStr 
    ? DateTime.fromISO(dateStr) 
    : DateTime.now();

  const inicioHoje = now.startOfDay().toDate();
  const fimHoje = now.endOfDay().toDate();
  const revenueToday = await getRevenueByDateRange(inicioHoje, fimHoje, barberId);

  const currentDate = now.toDate();
  const dayOfWeek = currentDate.getDay();
  const distanceToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  
  const inicioSemana = new Date(currentDate);
  inicioSemana.setDate(currentDate.getDate() + distanceToMonday);
  inicioSemana.setHours(0, 0, 0, 0);

  const revenueWeek = await getRevenueByDateRange(
    inicioSemana,
    fimHoje,
    barberId
  );

  // Este Mês
  const inicioMes = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const fimMes = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59);
  const faturamentoMes = await getRevenueByDateRange(inicioMes, fimMes, barberId);

  // Este Ano
  const inicioAno = new Date(currentDate.getFullYear(), 0, 1);
  const fimAno = new Date(currentDate.getFullYear(), 11, 31, 23, 59, 59);
  const faturamentoAno = await getRevenueByDateRange(inicioAno, fimAno, barberId);

  return {
    revenueToday,
    revenueWeek,
    faturamentoMes,
    faturamentoAno,
  };
}

export async function findServicesByAppointmentId(appointmentId: number) {
  const results = await db
    .select({
      nome: servicesTable.nome,
    })
    .from(appointmentServicesTable)
    .innerJoin(
      servicesTable,
      eq(servicesTable.id, appointmentServicesTable.serviceId)
    )
    .where(eq(appointmentServicesTable.appointmentId, appointmentId));

  return results;
}