import { useRef, useState } from 'react';
import {
  EXAMPLE_SCENARIOS,
  MAX_TEXT_CHARS,
  validateFileBeforeUpload,
} from '../api/index.js';
import {
  ArrowRightIcon,
  CloseIcon,
  ImageIcon,
  MicIcon,
  PhoneIcon,
} from './Icons.jsx';

export function HomeView({
  text,
  file,
  onTextChange,
  onFileChange,
  onSubmit,
  onOpenOnCall,
  textareaRef,
  inlineError,
}) {
  const [localError, setLocalError] = useState('');
  const imageInputRef = useRef(null);
  const audioInputRef = useRef(null);

  const handleFileSelect = (event) => {
    const selected = event.target.files?.[0] || null;
    event.target.value = '';
    if (!selected) return;

    const validationError = validateFileBeforeUpload(selected);
    if (validationError) {
      setLocalError(validationError.message);
      return;
    }
    setLocalError('');
    onFileChange(selected);
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (!text.trim() && !file) {
      setLocalError('Please paste a message or upload a screenshot or voice note first.');
      textareaRef?.current?.focus();
      return;
    }
    setLocalError('');
    onSubmit();
  };

  const handleExampleClick = (example) => {
    setLocalError('');
    onTextChange(example.text);
    textareaRef?.current?.focus();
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
              <span>Max file size: 8 MB</span>
            </div>
          </div>

          <div className="upload-row">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              hidden
              aria-label="Upload screenshot"
            />
            <button
              type="button"
              className="upload-btn"
              onClick={() => imageInputRef.current?.click()}
            >
              <ImageIcon />
              <span>Upload screenshot</span>
            </button>

            <input
              ref={audioInputRef}
              type="file"
              accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/x-m4a,audio/webm,audio/ogg,.mp3,.wav,.m4a,.mp4,.webm,.ogg"
              onChange={handleFileSelect}
              hidden
              aria-label="Upload voice note"
            />
            <button
              type="button"
              className="upload-btn"
              onClick={() => audioInputRef.current?.click()}
            >
              <MicIcon />
              <span>Upload voice note</span>
            </button>
          </div>

          {file ? (
            <div className="file-pill">
              <span>
                Attached: <strong>{file.name}</strong> (
                {(file.size / (1024 * 1024)).toFixed(2)} MB)
              </span>
              <button
                type="button"
                className="file-pill__remove"
                onClick={() => onFileChange(null)}
                aria-label="Remove attached file"
              >
                <CloseIcon />
              </button>
            </div>
          ) : null}

          <div className="examples-section">
            <p className="examples-label">Try an example:</p>
            <div className="chips-wrap">
              {EXAMPLE_SCENARIOS.map((example) => (
                <button
                  key={example.id}
                  type="button"
                  className="chip-btn"
                  onClick={() => handleExampleClick(example)}
                >
                  {example.label}
                </button>
              ))}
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
            <button
              type="button"
              className="btn-secondary"
              onClick={onOpenOnCall}
            >
              <PhoneIcon />
              <span>I&apos;m on a call right now</span>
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
