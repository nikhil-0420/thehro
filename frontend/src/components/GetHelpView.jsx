import { STATIC_HELP_CONTACTS } from '../api/index.js';
import { ChevronLeftIcon, ExternalLinkIcon, PhoneIcon } from './Icons.jsx';

export function GetHelpView({ onBackHome }) {
  return (
    <section className="help-page" aria-labelledby="help-title">
      <div>
        <button type="button" className="btn-secondary" onClick={onBackHome}>
          <ChevronLeftIcon />
          <span>Back to checker</span>
        </button>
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
          <article key={idx} className="glass-panel help-page-card">
            <span className="step-label" style={{ marginBottom: 0 }}>
              {String(idx + 1).padStart(2, '0')}.
            </span>
            <h2 className="help-page-card__title">{contact.name}</h2>
            <p className="help-page-card__note">{contact.note}</p>

            {contact.type === 'call' ? (
              <div>
                <a href={`tel:${contact.value}`} className="btn-primary">
                  <PhoneIcon />
                  <span>Call {contact.value}</span>
                </a>
              </div>
            ) : contact.type === 'link' ? (
              <div>
                <a
                  href={contact.value}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <span>Open cybercrime.gov.in</span>
                  <ExternalLinkIcon />
                </a>
              </div>
            ) : (
              <p className="help-page-card__value">{contact.value}</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
