export class DateTime {
  constructor(
    private readonly date: Date
  ) {}

 static fromISO(value: string) {
  // Data sem hora ("2026-12-04") deve valer o dia de Recife, não o dia em UTC.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return DateTime.fromDateOnly(value);
  }

  return new DateTime(new Date(value));
}

  static now() {
    return new DateTime(new Date());
  }


toLocalISOString() {
    // Usa Intl.DateTimeFormat para extrair os componentes corretos baseados no fuso do negócio
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Recife", // ou America/Sao_Paulo (consistente com o resto da sua classe)
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    const parts = formatter.formatToParts(this.date);
    const getPart = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

    const year = getPart("year");
    const month = getPart("month");
    const day = getPart("day");
    const hour = getPart("hour");
    const minute = getPart("minute");
    const second = getPart("second");

    return `${year}-${month}-${day}T${hour}:${minute}:${second}`;
  }

static fromLocalString(value: string): DateTime {
    const [datePart, timePart] = value.split("T");

    if (!datePart || !timePart) {
      throw new Error(`Data inválida: ${value}`);
    }

    const [year, month, day] = datePart.split("-").map(Number);
    const [hour, minute, second = 0] = timePart.split(".")[0]!.split(":").map(Number);

    // Cria o objeto Date fixando explicitamente o fuso de Recife (-03:00)
    // Isso garante que 14:00 local vira o timestamp exato, sem sofrer desvios no servidor UTC
    const isoWithOffset = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}-03:00`;
    
    const date = new DateTime(new Date(isoWithOffset));

    return date;
  }

  static fromDate(date: Date) {
    return new DateTime(date);
  }

  addMinutes(minutes: number) {
    return new DateTime(
      new Date(this.date.getTime() + minutes * 60_000)
    );
  }

  isBefore(other: DateTime) {
    return this.date.getTime() < other.date.getTime();
  }

  isAfter(other: DateTime) {
    return this.date.getTime() > other.date.getTime();
  }

  isBetween(start: DateTime, end: DateTime) {
    const current = this.date.getTime();

    return (
      current >= start.date.getTime() &&
      current < end.date.getTime()
    );
  }

  // Data (yyyy-MM-dd) deste instante no fuso do negócio (Recife).
  // Não depende do fuso configurado no servidor.
  toLocalDateString(): string {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Recife",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(this.date);
  }

  // Dia da semana (0 = domingo ... 6 = sábado) no fuso do negócio.
  dayOfWeek(): number {
    const [year, month, day] = this.toLocalDateString().split("-").map(Number);

    return new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay();
  }

  // 00:00:00.000 do dia de Recife. Recife não tem horário de verão (-03:00 fixo).
  startOfDay() {
    return new DateTime(
      new Date(`${this.toLocalDateString()}T00:00:00.000-03:00`)
    );
  }

  // 23:59:59.999 do dia de Recife.
  endOfDay() {
    return new DateTime(
      new Date(`${this.toLocalDateString()}T23:59:59.999-03:00`)
    );
  }

  toISOString() {
    return this.date.toISOString();
  }

  toDate() {
    return this.date;
  }

  formatTime() {
    return this.date.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Recife",
    });
  }

  formatDate() {
    return this.date.toLocaleDateString("pt-BR", {
      timeZone: "America/Recife",
    });
  }

  static fromUTC(isoString: string) {
  
  return new DateTime(new Date(isoString));
}

static fromDateOnly(value: string) {
  const parts = value.split("-");

  if (parts.length !== 3) {
    throw new Error(`Data inválida: ${value}`);
  }

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day)
  ) {
    throw new Error(`Data inválida: ${value}`);
  }

  // Meio-dia em Recife: fica no mesmo dia em qualquer fuso do servidor.
  return new DateTime(
    new Date(
      `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T12:00:00.000-03:00`
    )
  );
}
}