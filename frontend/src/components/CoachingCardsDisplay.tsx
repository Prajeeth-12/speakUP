import React from 'react';

interface CoachingCard {
  competency?: string;
  say?: string;
  avoid?: string;
  fix?: string;
}

interface CoachingCardsDisplayProps {
  cards: CoachingCard[];
}

const CardSection: React.FC<{ label: string; text: string; tone: string }> = ({ label, text, tone }) => (
  <div className={`rounded-xl p-3.5 border ${tone}`}>
    <p className="text-[11px] font-semibold uppercase tracking-wider mb-1">{label}</p>
    <p className="text-xs text-[#18181B] leading-relaxed">{text}</p>
  </div>
);

export const CoachingCardsDisplay: React.FC<CoachingCardsDisplayProps> = ({ cards }) => {
  if (!cards?.length) return null;

  return (
    <div className="rounded-2xl bg-white border border-[#EBEBEB] p-6">
      <h3 className="text-sm font-semibold text-[#0A0A0A] mb-4">Coaching Cards</h3>
      <div className="space-y-4">
        {cards.map((card, i) => (
          <div key={i} className="border border-[#EBEBEB] rounded-2xl p-4 bg-[#FAFAFA]/60">
            {card.competency && (
              <p className="text-xs font-semibold text-[#6D28D9] uppercase tracking-wider mb-3">
                {card.competency}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {card.say && (
                <CardSection
                  label="Say"
                  text={card.say}
                  tone="bg-[#DCFCE7]/50 border-[#15803D]/20 text-[#15803D]"
                />
              )}
              {card.avoid && (
                <CardSection
                  label="Avoid"
                  text={card.avoid}
                  tone="bg-[#FEE2E2]/50 border-[#B91C1C]/20 text-[#B91C1C]"
                />
              )}
              {card.fix && (
                <CardSection
                  label="Fix"
                  text={card.fix}
                  tone="bg-[#F3EFFE]/70 border-[#947AFC]/30 text-[#6D28D9]"
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CoachingCardsDisplay;
