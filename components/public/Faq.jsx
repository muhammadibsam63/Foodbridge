'use client';

import { useId, useState } from 'react';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import Icon from '@/components/ui/Icon';
import { cn } from '@/utils/cn';

export const FAQ_ITEMS = [
  {
    q: 'Who can donate food on FoodBridge?',
    a: 'Restaurants, hotels, caterers, bakeries, grocery stores, event organizers and households in Karachi can register as donors. You need an account, the food details, and a pickup address that stays private until you accept a request.',
  },
  {
    q: 'How do you make sure the food is safe?',
    a: 'Every donation must pass timing and storage rules before it is listed, for example a maximum age from preparation to the end of the pickup window. Donors confirm that their details are accurate. FoodBridge does not certify food as safe. Receiving organizations inspect every donation before use.',
  },
  {
    q: 'How does an organization become verified?',
    a: 'A welfare organization registers with its registration number, contact details, area and daily capacity. A FoodBridge admin reviews the application and approves or rejects it. Only approved organizations can request donations.',
  },
  {
    q: 'When is the exact pickup address shared?',
    a: 'The public listing shows only the pickup area, such as Clifton or Gulshan-e-Iqbal. The full address is shared only with the organization whose request you accept.',
  },
  {
    q: 'How does pickup verification work?',
    a: 'After you accept a request, you mark the donation ready for pickup. FoodBridge then creates a one-time 6-digit code and a QR token. The organization enters the code or opens the QR link at handover. Each code works once and expires automatically.',
  },
  {
    q: 'What happens if nobody collects the food?',
    a: 'When the pickup window ends, the donation expires automatically and any open requests are closed, so the listing never shows food that is no longer available.',
  },
  {
    q: 'Does FoodBridge charge any fee?',
    a: 'No. FoodBridge is a social-impact platform. Donors and welfare organizations use it free of charge.',
  },
];

// Accessible accordion: real buttons, aria-expanded/controls, labelled regions,
// keyboard friendly, smooth height animation that respects reduced motion.
export default function Faq({ items = FAQ_ITEMS }) {
  const [open, setOpen] = useState(0);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      {items.map((item, index) => {
        const isOpen = open === index;
        const buttonId = `faq-${baseId}-button-${index}`;
        const panelId = `faq-${baseId}-panel-${index}`;
        return (
          <div
            key={item.q}
            className={cn(
              'overflow-hidden rounded-3xl border bg-graphite transition duration-300',
              isOpen ? 'border-emerald/30 shadow-lift' : 'border-line shadow-card hover:border-emerald/25'
            )}
          >
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? -1 : index)}
                className="flex w-full items-center gap-4 px-5 py-5 text-left transition hover:bg-soft/70 sm:px-7"
              >
                <span
                  className={cn(
                    'num hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold sm:flex',
                    isOpen ? 'bg-forest text-white' : 'bg-mint text-softemerald'
                  )}
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="flex-1 text-[15px] font-bold text-ink sm:text-base">{item.q}</span>
                <span
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition duration-300',
                    isOpen ? 'rotate-45 border-forest bg-forest text-white' : 'border-line bg-graphite text-muted'
                  )}
                  aria-hidden="true"
                >
                  <Icon icon={faPlus} className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={cn('grid transition-all duration-300 ease-out', isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-6 text-[15px] leading-relaxed text-muted sm:px-7 sm:pl-[76px]">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
