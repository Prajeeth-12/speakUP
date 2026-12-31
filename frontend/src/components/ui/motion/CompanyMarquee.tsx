import React from 'react';
import { motion } from 'framer-motion';
import { CompanyLogo, type CompanyBrand } from '@/components/ui/company-logo';

const MARQUEE_COMPANIES: { name: string; brand?: CompanyBrand }[] = [
  { name: 'Amazon AWS', brand: 'aws' },
  { name: 'ServiceNow', brand: 'servicenow' },
  { name: 'Zoho', brand: 'zoho' },
  { name: 'HCLTech', brand: 'hcl' },
  { name: 'TCS Prime', brand: 'tcs' },
  { name: 'PayPal', brand: 'paypal' },
];

/** Smooth infinite horizontal company track marquee for the landing page (C7). */
export const CompanyMarquee: React.FC = () => {
  const track = [...MARQUEE_COMPANIES, ...MARQUEE_COMPANIES];
  return (
    <div className="relative w-full overflow-hidden py-4">
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-16 z-10 bg-gradient-to-r from-[#FAFAFA] to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-16 z-10 bg-gradient-to-l from-[#FAFAFA] to-transparent"
        aria-hidden="true"
      />
      <motion.div
        className="flex items-center gap-4 w-max"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
      >
        {track.map((c, idx) => (
          <div
            key={`${c.name}-${idx}`}
            className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-[#EBEBEB] text-xs font-semibold text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.03)] shrink-0"
          >
            {c.brand && <CompanyLogo brand={c.brand} size="sm" />}
            <span>{c.name}</span>
          </div>
        ))}
      </motion.div>
    </div>
  );
};
