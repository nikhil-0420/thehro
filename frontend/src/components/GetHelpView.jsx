import { STATIC_HELP_CONTACTS } from '../api/index.js';
import { ChevronLeftIcon, ExternalLinkIcon, PhoneIcon } from './Icons.jsx';
import { PillButton, SpotlightCard } from './ui/index.js';

export function GetHelpView({ onBackHome }) {
  return (
    <section className="help-page" aria-labelledby="help-title">
      <div>
        <PillButton variant="secondary" onClick={onBackHome}>
          <ChevronLeftIcon />
          <span>Back to checker</span>
        </PillButton>
      </div>

      <div>
        <span className="step-label">Official help</span>
        <h1 id="help-title" className="hero-heading" style={{ fontSize: 'clamp(34px, 6vw, 56px)' }}>
          Get help right now.
        </h1>
        <p className="hero-subtext" style={{ marginBottom: 0 }}>
          If you already shared money, an OTP, or card details, report it immediately. The first hour matters most.
        </p>
      </div>

      <div className="help-page-cards">
        {STATIC_HELP_CONTACTS.map((contact, idx) => (
          <SpotlightCard as="article" key={idx} className="help-page-card">
            <span className="step-label" style={{ marginBottom: 0 }}>
              {String(idx + 1).padStart(2, '0')}.
            </span>
            <h2 className="help-page-card__title">{contact.name}</h2>
            <p className="help-page-card__note">{contact.note}</p>

            {contact.type === 'call' ? (
              <div>
                <PillButton as="a" variant="primary" href={`tel:${contact.value}`}>
                  <PhoneIcon />
                  <span>Call {contact.value}</span>
                </PillButton>
              </div>
            ) : contact.type === 'link' ? (
              <div>
                <PillButton
                  as="a"
                  variant="primary"
                  href={contact.value}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Open cybercrime.gov.in</span>
                  <ExternalLinkIcon />
                </PillButton>
              </div>
            ) : (
              <p className="help-page-card__value">{contact.value}</p>
            )}
          </SpotlightCard>
        ))}
      </div>
    </section>
  );
}
