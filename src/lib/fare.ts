// Pure fare arithmetic. Every number comes from the database (vehicle category
// rates, route distances, plan prices, pricing rules) — nothing is hardcoded here.

export type FareLine = { label: string; amount: number; hint?: string };

export type FareEstimate = {
  /** null when the fare can only be quoted by the agency (e.g. unknown distance). */
  total: number | null;
  lines: FareLine[];
  notes: string[];
  days: number;
  billableKm?: number;
};

export type CategoryRates = {
  name: string;
  perKmRate: number;
  oneWayPerKmRate: number;
  minKmPerDay: number;
  minKmOneWay: number;
  driverAllowancePerDay: number;
  tollFactor: number;
  extraKmRate: number;
  extraHourRate: number;
  waitingChargePerHour: number;
};

export type Rule = { name: string; adjustment: "PERCENT" | "FLAT"; value: number };

const round10 = (n: number) => Math.round(n / 10) * 10;

function finish(lines: FareLine[], notes: string[], days: number, rules: Rule[], billableKm?: number): FareEstimate {
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  for (const rule of rules) {
    const amount =
      rule.adjustment === "PERCENT" ? Math.round((subtotal * rule.value) / 100) : rule.value;
    if (amount !== 0) {
      lines.push({
        label: rule.name,
        amount,
        hint: rule.adjustment === "PERCENT" ? `${rule.value > 0 ? "+" : ""}${rule.value}%` : undefined,
      });
    }
  }
  const total = Math.max(0, round10(lines.reduce((sum, l) => sum + l.amount, 0)));
  return { total, lines, notes, days, billableKm };
}

export function onRequest(notes: string[], days = 1): FareEstimate {
  return { total: null, lines: [], notes, days };
}

export function calcRouteFare(input: {
  category: CategoryRates;
  distanceKm: number;
  tripType: "ONE_WAY" | "ROUND_TRIP" | "MULTI_DAY";
  days: number;
  tollEstimate: number;
  parkingEstimate: number;
  fixedOneWayFare?: number | null;
  rules?: Rule[];
}): FareEstimate {
  const { category: c, distanceKm, tripType } = input;
  const days = tripType === "ONE_WAY" ? 1 : Math.max(1, input.days);
  const lines: FareLine[] = [];
  const notes: string[] = [];
  const toll = Math.round(input.tollEstimate * c.tollFactor);

  if (tripType === "ONE_WAY") {
    if (input.fixedOneWayFare) {
      lines.push({ label: "One-way fare", amount: input.fixedOneWayFare, hint: `${Math.round(distanceKm)} km, fixed route fare` });
    } else {
      const billable = Math.max(distanceKm, c.minKmOneWay);
      lines.push({
        label: "Distance charge",
        amount: Math.round(billable * c.oneWayPerKmRate),
        hint: `${Math.round(billable)} km × ₹${c.oneWayPerKmRate}/km`,
      });
      if (billable > distanceKm) notes.push(`Minimum billing of ${c.minKmOneWay} km applies to one-way trips.`);
      lines.push({ label: "Driver allowance", amount: c.driverAllowancePerDay });
    }
    if (toll) lines.push({ label: "Toll (estimated)", amount: toll });
    if (input.parkingEstimate) lines.push({ label: "Parking (estimated)", amount: input.parkingEstimate });
    notes.push(`Extra kilometres beyond the route are billed at ₹${c.oneWayPerKmRate}/km.`);
    return finish(lines, notes, 1, input.rules ?? [], Math.max(distanceKm, c.minKmOneWay));
  }

  const actualKm = distanceKm * 2;
  const minimumKm = c.minKmPerDay * days;
  const billable = Math.max(actualKm, minimumKm);
  lines.push({
    label: "Distance charge",
    amount: Math.round(billable * c.perKmRate),
    hint: `${Math.round(billable)} km × ₹${c.perKmRate}/km`,
  });
  lines.push({
    label: "Driver allowance",
    amount: c.driverAllowancePerDay * days,
    hint: days > 1 ? `${days} days × ₹${c.driverAllowancePerDay}` : undefined,
  });
  if (toll) lines.push({ label: "Toll both ways (estimated)", amount: toll * 2 });
  if (input.parkingEstimate) lines.push({ label: "Parking (estimated)", amount: input.parkingEstimate });
  if (billable > actualKm) {
    notes.push(`Minimum billing of ${c.minKmPerDay} km per day applies (${minimumKm} km for ${days} day${days > 1 ? "s" : ""}).`);
  }
  notes.push(`Extra kilometres are billed at ₹${c.perKmRate}/km; waiting beyond the plan at ₹${c.waitingChargePerHour}/hr.`);
  return finish(lines, notes, days, input.rules ?? [], billable);
}

export function calcRentalFare(input: {
  category: CategoryRates;
  plan: { name: string; kind: "HOURLY" | "HALF_DAY" | "FULL_DAY" | "OUTSTATION"; hours: number; includedKm: number };
  planPrice: number | null;
  days: number;
  rules?: Rule[];
}): FareEstimate {
  const { category: c, plan } = input;
  const days = Math.max(1, input.days);
  const lines: FareLine[] = [];
  const notes: string[] = [];

  if (plan.kind === "OUTSTATION") {
    const billable = c.minKmPerDay * days;
    lines.push({
      label: "Distance charge (minimum)",
      amount: billable * c.perKmRate,
      hint: `${billable} km × ₹${c.perKmRate}/km`,
    });
    lines.push({
      label: "Driver allowance",
      amount: c.driverAllowancePerDay * days,
      hint: days > 1 ? `${days} days × ₹${c.driverAllowancePerDay}` : undefined,
    });
    notes.push(`Includes ${c.minKmPerDay} km per day. Extra kilometres at ₹${c.perKmRate}/km.`);
    notes.push("Toll, parking and state permits are payable as per actuals.");
    return finish(lines, notes, days, input.rules ?? [], billable);
  }

  if (input.planPrice === null) {
    return onRequest([`${plan.name} is quoted on request for ${c.name}.`], days);
  }
  const multiDay = plan.kind === "FULL_DAY" && days > 1;
  lines.push({
    label: plan.name,
    amount: input.planPrice * (multiDay ? days : 1),
    hint: multiDay ? `${days} days × ₹${input.planPrice}` : `${plan.hours} hrs, ${plan.includedKm} km included`,
  });
  notes.push(`Beyond the plan: ₹${c.extraKmRate}/km and ₹${c.extraHourRate}/hr.`);
  notes.push("Toll and parking are payable as per actuals.");
  return finish(lines, notes, multiDay ? days : 1, input.rules ?? []);
}

export function calcPackageFare(input: {
  basePrice: number | null;
  seasonLabel?: string | null;
  days: number;
  optionalStops: { label: string; amount: number }[];
  rules?: Rule[];
}): FareEstimate {
  if (input.basePrice === null) {
    return onRequest(["This vehicle type is quoted on request for this package."], input.days);
  }
  const lines: FareLine[] = [
    {
      label: "Package price",
      amount: input.basePrice,
      hint: input.seasonLabel ? `${input.seasonLabel} rate` : "per vehicle",
    },
  ];
  for (const stop of input.optionalStops) {
    lines.push({ label: `Add-on: ${stop.label}`, amount: stop.amount });
  }
  return finish(lines, ["Price is per vehicle, not per person."], input.days, input.rules ?? []);
}
