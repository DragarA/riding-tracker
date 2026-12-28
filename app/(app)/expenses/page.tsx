"use client";

import { sum, WhenLoaded } from "@/components/parts";
import { useStable, type MonthData } from "@/components/stable-provider";
import { eur, MONTHS } from "@/lib/billing";

// Dates are stored as UTC midnight, so they are read back in UTC.
function dayAndMonth(iso: string) {
  const date = new Date(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

function Expenses({ data }: { data: MonthData }) {
  const { openDialog } = useStable();
  return (
    <section className="card">
      {data.expenses.length === 0 ? (
        <p className="empty">No expenses this month.</p>
      ) : (
        <>
          <div className="card-head"><h2>{eur(sum(data.expenses, (e) => e.cost))} in total</h2></div>
          <table className="table">
            <thead><tr><th>Expense</th><th>Date</th><th className="amount">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {data.expenses.map((expense) => (
                <tr key={expense.id}>
                  <td className="main"><b>{expense.description}</b></td>
                  <td className="details">{dayAndMonth(expense.date)}</td>
                  <td className="amount">{eur(expense.cost)}</td>
                  <td className="actions"><button type="button" className="btn btn-soft" onClick={() => openDialog({ kind: "expense", expense })} aria-label={`Edit expense ${expense.description}`}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

export default function ExpensesPage() {
  return <WhenLoaded>{(data) => <Expenses data={data} />}</WhenLoaded>;
}
