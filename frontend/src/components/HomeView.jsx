import { useState } from 'react';
import { MAX_TEXT_CHARS } from '../api/index.js';
import { ArrowRightIcon } from './Icons.jsx';

export function HomeView({
  text,
  onTextChange,
  onSubmit,
  textareaRef,
  inlineError,
}) {
  const [localError, setLocalError] = useState('');

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (!text.trim()) {
      setLocalError('Please paste a message to check first.');
      textareaRef?.current?.focus();
      return;
    }
    setLocalError('');
    onSubmit();
  };

  const handleFocusChecker = () => {
    textareaRef?.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    textareaRef?.current?.focus();
  };

  const displayError = inlineError || localError;

  return (
    <>
      <section className="home-grid" aria-labelledby="hero-title">
        <div>
          <span className="step-label">01.</span>
          <h1 id="hero-title" className="hero-heading">
            Hold on.
            <span className="hero-heading__muted">Before you act.</span>
          </h1>
          <p className="hero-subtext">
            Paste a message, screenshot or voice note. We&apos;ll tell you if it&apos;s a scam and what to do next.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={handleFocusChecker}
            >
              <span>Check now</span>
              <ArrowRightIcon />
            </button>
          </div>
        </div>

        <form className="glass-panel checker-card" onSubmit={handleFormSubmit} noValidate>
          <div>
            <label htmlFor="checker-input" className="checker-label">
              Paste what they sent or told you
            </label>
            <textarea
              id="checker-input"
              ref={textareaRef}
              className="checker-textarea"
              value={text}
              maxLength={MAX_TEXT_CHARS}
              onChange={(e) => {
                if (localError) setLocalError('');
                onTextChange(e.target.value);
              }}
              placeholder="Example: This is CBI. You are under digital arrest, stay on video and do not tell anyone..."
              aria-describedby="checker-char-count"
            />
            <div className="checker-meta">
              <span id="checker-char-count">
                {text.length} / {MAX_TEXT_CHARS} characters
              </span>
            </div>
          </div>

          {displayError ? (
            <p
              role="alert"
              style={{
                margin: 0,
                color: 'var(--verdict-suspicious)',
                fontSize: '0.95rem',
                fontWeight: 500,
              }}
            >
              {displayError}
            </p>
          ) : null}

          <div className="checker-submit-row">
            <button type="submit" className="btn-primary">
              <span>Check this now</span>
              <ArrowRightIcon />
            </button>
          </div>

          <p className="privacy-note">Nothing you share is stored.</p>
        </form>
      </section>

      <section id="how-it-works" className="how-section" aria-labelledby="how-heading">
        <h2 id="how-heading" className="how-heading">
          How it works
        </h2>
        <div className="how-grid">
          <div className="glass-panel how-card">
            <span className="step-label">01.</span>
            <h3 className="how-card__title">01. Paste what you received</h3>
            <p className="how-card__body">
              Drop in a suspicious SMS, WhatsApp message, screenshot, or voice note.
            </p>
          </div>
          <div className="glass-panel how-card">
            <span className="step-label">02.</span>
            <h3 className="how-card__title">02. Hold on, see what we found</h3>
            <p className="how-card__body">
              We highlight the exact pressure words and links used to rush or scare you.
            </p>
          </div>
          <div className="glass-panel how-card">
            <span className="step-label">03.</span>
            <h3 className="how-card__title">03. Do this now</h3>
            <p className="how-card__body">
              Follow calm, plain steps and alert someone you trust before sending any money.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
