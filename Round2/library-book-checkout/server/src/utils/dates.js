
export function isDateOnly(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`)
      .toISOString()
      .slice(0, 10) === value
  );
}

export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);

  d.setUTCDate(d.getUTCDate() + days);

  return d.toISOString().slice(0, 10);
}

export function calculateFine(dueDate, returnDate) {
  const lateDays = Math.max(
    0,
    Math.round(
      (
        Date.parse(`${returnDate}T00:00:00Z`) -
        Date.parse(`${dueDate}T00:00:00Z`)
      ) / 86400000
    )
  );

  return lateDays * 5;
}

export function today() {
  const d = new Date();

  return `${d.getFullYear()}-${String(
    d.getMonth() + 1
  ).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}
