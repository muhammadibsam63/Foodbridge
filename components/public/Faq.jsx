'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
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

export default function Faq({ items = FAQ_ITEMS }) {
  const [open, setOpen] = useState(0);

  return (
    <div className="mx-auto max-w-3xl divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white">
      {items.map((item, index) => {
        const isOpen = open === index;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? -1 : index)}
              className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-canvas/60 sm:px-7"
              aria-expanded={isOpen}
            >
              <span className="text-[15px] font-semibold text-ink sm:text-base">{item.q}</span>
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition duration-300',
                  isOpen ? 'rotate-45 border-forest bg-forest text-white' : 'border-line bg-white text-muted'
                )}
                aria-hidden="true"
              >
                <Plus className="h-4 w-4" />
              </span>
            </button>
            <div
              className={cn(
                'grid transition-all duration-300 ease-out',
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              )}
            >
              <div className="overflow-hidden">
                <p className="px-5 pb-6 text-[15px] leading-relaxed text-muted sm:px-7">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
