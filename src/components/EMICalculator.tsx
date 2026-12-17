import { useEffect, useMemo, useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

interface EMICalculatorProps {
  initialPrice?: number;
  title?: string;
}

export function EMICalculator({
  initialPrice = 2500000,
  title = 'Plot & Home Loan EMI Calculator',
}: EMICalculatorProps) {
  const safeInitial = Number.isFinite(initialPrice) && initialPrice > 0 ? initialPrice : 2500000;
  const [propertyValue, setPropertyValue] = useState<number>(safeInitial);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [interestRate, setInterestRate] = useState<number>(8.75);
  const [tenureYears, setTenureYears] = useState<number>(15);

  useEffect(() => {
    if (Number.isFinite(initialPrice) && initialPrice > 0) {
      setPropertyValue(initialPrice);
    }
  }, [initialPrice]);

  const calculation = useMemo(() => {
    const cleanPrice = Math.max(100000, Math.min(250000000, Number.isFinite(propertyValue) ? propertyValue : 0));
    const cleanDownPct = Math.max(0, Math.min(80, Number.isFinite(downPaymentPct) ? downPaymentPct : 20));
    const cleanRate = Math.max(1, Math.min(24, Number.isFinite(interestRate) ? interestRate : 8.75));
    const cleanYears = Math.max(1, Math.min(30, Number.isFinite(tenureYears) ? tenureYears : 15));

    const downPaymentAmount = Math.round((cleanPrice * cleanDownPct) / 100);
    const principal = Math.max(0, cleanPrice - downPaymentAmount);
    const monthlyRate = cleanRate / 12 / 100;
    const months = cleanYears * 12;

    if (principal <= 0 || months <= 0) {
      return {
        downPaymentAmount,
        principal: 0,
        monthlyEmi: 0,
        totalInterest: 0,
        totalPayable: 0,
        interestSharePct: 0,
      };
    }

    const factor = Math.pow(1 + monthlyRate, months);
    const monthlyEmi = Math.round((principal * monthlyRate * factor) / (factor - 1));
    const totalPayable = monthlyEmi * months;
    const totalInterest = Math.max(0, totalPayable - principal);
    const interestSharePct = totalPayable > 0 ? Math.round((totalInterest / totalPayable) * 100) : 0;

    return {
      downPaymentAmount,
      principal,
      monthlyEmi,
      totalInterest,
      totalPayable,
      interestSharePct,
    };
  }, [propertyValue, downPaymentPct, interestRate, tenureYears]);

  return (
    <section className="bg-white border border-[#E7E0D8] rounded-xl p-6 sm:p-8">
      <div className="flex items-start gap-3 mb-6">
        <div className="size-10 rounded-lg bg-[#EBF7F5] text-[#0F766E] grid place-items-center shrink-0">
          <Calculator className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-medium text-[#0C2D6B]">{title}</h2>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
            Plan monthly repayments based on property cost, down payment, tenure, and interest rate.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="emi-price" className="text-xs font-semibold text-[#1F2937]">
                Property Budget (₹)
              </label>
              <span className="text-sm font-bold text-[#0C2D6B] tabular-nums">
                {formatCurrency(propertyValue)}
              </span>
            </div>
            <input
              id="emi-price"
              type="range"
              min={300000}
              max={50000000}
              step={50000}
              value={Math.min(50000000, Math.max(300000, propertyValue))}
              onChange={(e) => setPropertyValue(Number(e.target.value))}
              className="w-full accent-[#0C2D6B] cursor-pointer"
            />
            <input
              aria-label="Enter property budget in rupees"
              type="number"
              min={100000}
              step={50000}
              value={propertyValue}
              onChange={(e) => setPropertyValue(Math.max(0, Number(e.target.value) || 0))}
              className="mt-2 w-full h-10 px-3 text-sm bg-[#FAF6F2] border border-[#E7E0D8] rounded-lg tabular-nums focus:outline-none focus:border-[#0C2D6B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="emi-down" className="text-xs font-semibold text-[#1F2937]">
                  Down Payment
                </label>
                <span className="text-xs font-bold text-[#0F766E] tabular-nums">{downPaymentPct}%</span>
              </div>
              <input
                id="emi-down"
                type="range"
                min={10}
                max={75}
                step={5}
                value={downPaymentPct}
                onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="emi-rate" className="text-xs font-semibold text-[#1F2937]">
                  Interest Rate
                </label>
                <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                  {interestRate.toFixed(2)}% p.a.
                </span>
              </div>
              <input
                id="emi-rate"
                type="range"
                min={6.5}
                max={14}
                step={0.25}
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="emi-tenure" className="text-xs font-semibold text-[#1F2937]">
                  Tenure
                </label>
                <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                  {tenureYears} {tenureYears === 1 ? 'Year' : 'Years'}
                </span>
              </div>
              <input
                id="emi-tenure"
                type="range"
                min={1}
                max={30}
                step={1}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value))}
                className="w-full accent-[#0F766E] cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#FFF8F1] border border-[#E7E0D8] rounded-xl p-5 space-y-4">
          <div className="pb-4 border-b border-[#E7E0D8]">
            <p className="text-xs font-medium text-[#4B5563]">Estimated Monthly EMI</p>
            <p className="mt-1 font-display text-3xl font-semibold text-[#0C2D6B] tabular-nums">
              {formatCurrency(calculation.monthlyEmi)}
              <span className="text-xs font-sans font-normal text-[#4B5563]"> / month</span>
            </p>
          </div>

          <div className="space-y-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#4B5563]">Down Payment ({downPaymentPct}%)</span>
              <span className="font-semibold text-[#1F2937] tabular-nums">
                {formatCurrency(calculation.downPaymentAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#4B5563]">Loan Principal</span>
              <span className="font-semibold text-[#0C2D6B] tabular-nums">
                {formatCurrency(calculation.principal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#4B5563]">Total Illustrative Interest</span>
              <span className="font-semibold text-[#9A3412] tabular-nums">
                {formatCurrency(calculation.totalInterest)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E7E0D8] flex items-center justify-between gap-2">
              <span className="font-semibold text-[#1F2937]">Total Payable</span>
              <span className="font-bold text-[#0C2D6B] tabular-nums">
                {formatCurrency(calculation.totalPayable)}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full overflow-hidden bg-[#0C2D6B] flex">
              <div
                className="bg-[#F47C1C] h-full transition-all duration-200"
                style={{ width: `${calculation.interestSharePct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#4B5563]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#0C2D6B]" />
                Principal ({100 - calculation.interestSharePct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#F47C1C]" />
                Interest ({calculation.interestSharePct}%)
              </span>
            </div>
          </div>

          <p className="flex items-start gap-2 text-[11px] text-[#4B5563] leading-relaxed pt-1">
            <Info className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Illustrative estimate only. Actual interest rates, processing charges, and loan eligibility depend on lender terms and applicant profile.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
