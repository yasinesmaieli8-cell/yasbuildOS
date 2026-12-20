const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {year:'numeric',month:'numeric',timeZone:'UTC'});
const id = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required`);
  return value;
};
const integer = (value, label) => {
  if (typeof value !== 'string' || !/^(0|[1-9]\d*)$/.test(value)) throw new Error(`${label} must be a non-negative integer string in toman`);
  return BigInt(value);
};
const date = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Invalid date');
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0,10) !== value) throw new Error('Invalid date');
  return parsed;
};
function periodOf(value) {
  const parts = formatter.formatToParts(date(value));
  return {year:Number(parts.find(part=>part.type==='year').value),month:Number(parts.find(part=>part.type==='month').value)};
}
function inPeriod(value, period) {
  const actual = periodOf(value);
  return actual.year === period.year && actual.month === period.month;
}

export function calculatePayroll({projectId, workerId, period, attendance, transactions}) {
  id(projectId,'projectId'); id(workerId,'workerId');
  if (!period || !Number.isInteger(period.year) || period.year < 1 || period.year > 3000 || !Number.isInteger(period.month) || period.month < 1 || period.month > 12) throw new Error('Invalid Persian payroll period');
  if (!Array.isArray(attendance) || !Array.isArray(transactions)) throw new Error('Attendance and transactions are required');
  const seenAttendance = new Set(), seenTransactions = new Set();
  const counts = {present:0,half:0,absent:0,leave:0};
  let halfUnits=0, earnedHalfTomans=0n;
  for (const entry of attendance) {
    id(entry.id,'attendance id');
    if (seenAttendance.has(entry.id)) throw new Error('Duplicate attendance id');
    seenAttendance.add(entry.id);
    if (entry.projectId !== projectId || entry.workerId !== workerId) throw new Error('Attendance belongs to another project or worker');
    if (!inPeriod(entry.workDate,period)) throw new Error('Attendance outside payroll period');
    if (!Object.hasOwn(counts,entry.status)) throw new Error('Invalid attendance status');
    const key=entry.workDate;
    if (seenAttendance.has(`date:${key}`)) throw new Error('Duplicate attendance date');
    seenAttendance.add(`date:${key}`);
    const wage=integer(entry.dailyWageTomans,'daily wage snapshot');
    const units=entry.status==='present'?2:entry.status==='half'?1:0;
    counts[entry.status]++; halfUnits+=units; earnedHalfTomans+=wage*BigInt(units);
  }
  const totals={advance:0n,payment:0n,additional:0n,deduction:0n};
  for (const entry of transactions) {
    id(entry.id,'transaction id');
    if (seenTransactions.has(entry.id)) throw new Error('Duplicate transaction id');
    seenTransactions.add(entry.id);
    if (entry.projectId !== projectId || entry.workerId !== workerId) throw new Error('Transaction belongs to another project or worker');
    if (!entry.payrollPeriod || entry.payrollPeriod.year !== period.year || entry.payrollPeriod.month !== period.month) throw new Error('Transaction assigned to another payroll period');
    date(entry.transactionDate);
    if (!Object.hasOwn(totals,entry.type)) throw new Error('Invalid transaction type');
    if (entry.type === 'additional' || entry.type === 'deduction') { if (entry.approved !== true) throw new Error('Adjustment must be approved'); }
    totals[entry.type]+=integer(entry.amountTomans,'transaction amount');
  }
  const earned=(earnedHalfTomans+1n)/2n;
  const payable=earned+totals.additional-totals.advance-totals.payment-totals.deduction;
  const status=payable<0n?'overpaid':payable===0n?'settled':totals.advance+totals.payment>0n?'partial':'unpaid';
  return {currency:'IRT',period:{...period},counts,halfUnits,earnedTomans:String(earned),advanceTomans:String(totals.advance),paymentsTomans:String(totals.payment),additionalTomans:String(totals.additional),deductionsTomans:String(totals.deduction),balanceTomans:String(payable),status};
}
