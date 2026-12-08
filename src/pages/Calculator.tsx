import { useEffect, useLayoutEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EstimateToolsMenu, useEstimateActions } from '../components/calculator/EstimateToolsMenu';
import { Stepper } from '../components/calculator/Stepper';
import { StepCustomize, StepPackage, StepService, StepSummary } from '../components/calculator/Steps';
import { StickyPriceBar } from '../components/calculator/StickyPriceBar';
import { EstimateBreakdown } from '../components/quotation/EstimateBreakdown';
import { CurrencySwitcher } from '../components/shared/CurrencySwitcher';
import { SaveIndicator } from '../components/shared/SaveIndicator';
import { useAppStore } from '../context/AppStore';
import { useToast } from '../context/Toast';
import type { CalculatorStep } from '../types/app';
import { isServiceId } from '../utils/pricingCalculator';

const HEADINGS: Record<CalculatorStep, [string, string]> = {
  1: ['What are we building?', 'Choose a service to start your estimate.'],
  2: ['Pick your package', 'Every package can be customised in the next step.'],
  3: ['Customise your requirements', 'Add the features you need — your total updates instantly.'],
  4: ['Your project estimate', 'Review, save, download or send it to QuadTricks on WhatsApp.'],
};

export default function CalculatorPage() {
  const actions = useEstimateActions();
  const { calc } = actions;
  const { restoredSession, hadCorruptData } = useAppStore();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const step = calc.calculator.step;

  // Deep link: /calculator?service=website
  useEffect(() => {
    const s = params.get('service');
    if (s && isServiceId(s)) {
      if (calc.calculator.serviceId !== s) calc.selectService(s);
      else if (step === 1) calc.setStep(2);
      params.delete('service');
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One-time "welcome back" notice per browser session.
  useEffect(() => {
    try {
      if (sessionStorage.getItem('qt_welcomed')) return;
      sessionStorage.setItem('qt_welcomed', '1');
    } catch {
      return;
    }
    if (hadCorruptData) toast.show('Some of your saved progress could not be opened, so the calculator was reset.', 'error');
    else if (restoredSession) toast.show('Welcome back — your last estimate was restored.', 'info');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the page exactly where it is when the step changes, so selecting an
  // option never makes the page jump. The position is read while rendering
  // (before the new step is on screen) and put back right after it appears.
  const scrollBeforeStep = useRef(0);
  const lastStep = useRef(step);
  if (lastStep.current !== step && typeof window !== 'undefined') scrollBeforeStep.current = window.scrollY;
  useLayoutEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.min(scrollBeforeStep.current, Math.max(0, max)), behavior: 'instant' as ScrollBehavior });
  }, [step]);

  // Guard: never sit on a step whose prerequisites are missing.
  useEffect(() => {
    if (step >= 2 && !calc.service) calc.setStep(1);
    else if (step >= 3 && !calc.selection.packageTier) calc.setStep(2);
  }, [step, calc.service, calc.selection.packageTier, calc.setStep]);

  const maxReachable: CalculatorStep = !calc.calculator.serviceId ? 1 : !calc.selection.packageTier ? 2 : 4;
  const showSidebar = step === 3 && !!calc.quoteDoc;
  const showBar = (step === 2 || step === 3) && !!calc.quoteDoc;
  const [title, subtitle] = HEADINGS[step];

  return (
    <div className={`mx-auto max-w-7xl px-4 sm:px-6 ${showBar ? 'pb-28 lg:pb-0' : ''}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="label">Project calculator</p>
          <h1 className="mt-2 font-display text-[1.7rem] leading-tight font-bold sm:text-4xl">{title}</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CurrencySwitcher value={calc.calculator.currency} onChange={calc.setCurrency} />
          <EstimateToolsMenu />
        </div>
      </div>
      <SaveIndicator className="mt-3" />

      <div className="mt-6 sm:mt-8">
        <Stepper current={step} maxReachable={maxReachable} onStep={calc.setStep} />
      </div>

      <div className={`mt-6 sm:mt-8 ${showSidebar ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]' : ''}`}>
        <section aria-live="polite" className="min-w-0">
          {step === 1 && <StepService calc={calc} />}
          {step === 2 && calc.service && <StepPackage calc={calc} />}
          {step === 3 && calc.service && calc.selection.packageTier && <StepCustomize calc={calc} />}
          {step === 4 && calc.quoteDoc && <StepSummary actions={actions} />}
        </section>
        {showSidebar && calc.quoteDoc && (
          <aside className="hidden lg:block">
            <div className="panel sticky top-28 max-h-[calc(100svh-8rem)] overflow-y-auto p-5">
              <EstimateBreakdown doc={calc.quoteDoc} currency={calc.calculator.currency} compact />
              <button className="btn-glow mt-5 w-full" onClick={() => calc.setStep(4)}>
                View summary
              </button>
            </div>
          </aside>
        )}
      </div>

      {showBar && calc.quoteDoc && (
        <StickyPriceBar
          doc={calc.quoteDoc}
          currency={calc.calculator.currency}
          onContinue={() => calc.setStep(step === 2 ? 3 : 4)}
          continueLabel={step === 2 ? 'Customise features' : 'Continue to summary'}
        />
      )}
    </div>
  );
}
