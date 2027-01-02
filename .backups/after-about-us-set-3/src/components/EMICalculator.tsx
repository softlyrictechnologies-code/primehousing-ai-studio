import { useEffect, useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';
import { Eyebrow } from './SectionPrimitives';

interface EMICalculatorProps {
  initialPrice: number;
  title?: string;
}

export function EMICalculator({
  initialPrice,
  title = 'Plot & Home Loan EMI Estimator',
}: EMICalculatorProps) {
  const safeInitialPrice =
    Number.isFinite(initialPrice) && initialPrice > 0 ? Math.round(initialPrice) : 2500000;

  const [propertyValue, setPropertyValue] = useState(safeInitialPrice);
  const [downPaymentPercent, setDownPaymentPercent] = useState(25);
  const [interestRate, setInterestRate] = useState(8.75);
  const [tenureYears, setTenureYears] = useState(15);

  useEffect(() => {
    setPropertyValue(safeInitialPrice);
  }, [safeInitialPrice]);

  const { loanAmount, monthlyEmi, totalInterest, totalPayable } = useMemo(() => {
    const downPayment = Math.round((propertyValue * downPaymentPercent) / 100);
    const principal = Math.max(0, propertyValue - downPayment);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    if (principal <= 0 || months <= 0) {
      return { loanAmount: 0, monthlyEmi: 0, totalInterest: 0, totalPayable: 0 };
    }

    if (monthlyRate <= 0) {
      const emi = Math.round(principal / months);
      return { loanAmount: principal, monthlyEmi: emi, totalInterest: 0, totalPayable: principal };
    }

    const factor = Math.pow(1 + monthlyRate, months);
    const emi = Math.round((principal * monthlyRate * factor) / (factor - 1));
    const total = emi * months;
    return {
      loanAmount: principal,
      monthlyEmi: emi,
      totalInterest: Math.max(0, total - principal),
      totalPayable: total,
    };
  }, [propertyValue, downPaymentPercent, interestRate, tenureYears]);

  return (
    <section className="bg-white border border-[#E7E0D8] rounded-2xl p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <Eyebrow className="mb-1">Financial Planning</Eyebrow>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0C2D6B] tracking-tight">
            {title}
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EBF7F5] text-[#0F766E] text-xs font-semibold self-start">
          <Calculator className="w-4 h-4" aria-hidden="true" />
          <span>Indicative Bank Loan Estimate</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs font-medium mb-1.5">
              <label htmlFor="emi-price" className="text-[#374151]">
                Property Value
              </label>
              <span className="font-semibold text-[#0C2D6B] tabular-nums">
                {formatCompactCurrency(propertyValue)} ({formatCurrency(propertyValue)})
              </span>
            </div>
            <input
              id="emi-price"
              type="range"
              min={500000}
              max={50000000}
              step={100000}
              value={propertyValue}
              onChange={(e) => setPropertyValue(Number(e.target.value))}
              className="w-full accent-[#0C2D6B] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium mb-1.5">
              <label htmlFor="emi-down" className="text-[#374151]">
                Down Payment ({downPaymentPercent}%)
              </label>
              <span className="font-semibold text-[#0C2D6B] tabular-nums">
                {formatCurrency(Math.round((propertyValue * downPaymentPercent) / 100))}
              </span>
            </div>
            <input
              id="emi-down"
              type="range"
              min={10}
              max={70}
              step={5}
              value={downPaymentPercent}
              onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
              className="w-full accent-[#0C2D6B] cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                <label htmlFor="emi-rate" className="text-[#374151]">
                  Interest Rate (% p.a.)
                </label>
                <span className="font-semibold text-[#0C2D6B] tabular-nums">{interestRate}%</span>
              </div>
              <input
                id="emi-rate"
                type="range"
                min={7}
                max={14}
                step={0.25}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full accent-[#0C2D6B] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                <label htmlFor="emi-tenure" className="text-[#374151]">
                  Loan Tenure
                </label>
                <span className="font-semibold text-[#0C2D6B] tabular-nums">{tenureYears} Years</span>
              </div>
              <input
                id="emi-tenure"
                type="range"
                min={3}
                max={30}
                step={1}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                className="w-full accent-[#0C2D6B] cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-xl bg-[#FFF8F1] border border-[#E7E0D8] space-y-4">
          <div>
            <p className="text-xs font-medium text-[#4B5563]">Estimated Monthly EMI</p>
            <p className="font-display text-3xl sm:text-4xl font-semibold text-[#0C2D6B] tabular-nums mt-1">
              {formatCurrency(monthlyEmi)}
              <span className="text-sm font-normal text-[#4B5563]"> / month</span>
            </p>
          </div>

          <div className="pt-4 border-t border-[#E7E0D8] space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#4B5563]">Principal Loan Amount</span>
              <span className="font-semibold text-[#1F2937] tabular-nums">
                {formatCurrency(loanAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#4B5563]">Total Interest Payable</span>
              <span className="font-semibold text-[#9A3412] tabular-nums">
                {formatCurrency(totalInterest)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E7E0D8]">
              <span className="font-medium text-[#374151]">Total Loan Repayment</span>
              <span className="font-bold text-[#0C2D6B] tabular-nums">
                {formatCurrency(totalPayable)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
