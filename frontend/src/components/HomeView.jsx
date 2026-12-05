import { useRef, useState } from 'react';
import {
  EXAMPLE_SCENARIOS,
  MAX_TEXT_CHARS,
  validateFileBeforeUpload,
} from '../api/index.js';
import { ENABLE_LIVE_GUARD } from '../config.js';
import {
  ArrowRightIcon,
  CloseIcon,
  ImageIcon,
  MicIcon,
  PhoneIcon,
  ShieldAlertIcon,
} from './Icons.jsx';
import {
  Chip,
  GlassCard,
  PillButton,
  Reveal,
  SectionHeading,
  StepCard,
  VerdictRing,
} from './ui/index.js';

const MARQUEE_TEXT =
  'Digital arrest · KYC and bank · Courier and parcel · Fake job offers · Family voice clones · Fake police and CBI';

export function HomeView({
  text,
  file,
  onTextChange,
  onFileChange,
  onSubmit,
  onOpenOnCall,
  onOpenLiveGuard,
  textareaRef,
  inlineError,
}) {
  const [localError, setLocalError] = useState('');
  const [pasteHint, setPasteHint] = useState('');
  const [selectedExampleId, setSelectedExampleId] = useState(null);
  const imageInputRef = useRef(null);
  const audioInputRef = useRef(null);

  const handlePasteClick = async () => {
    if (!navigator?.clipboard?.readText) {
      setPasteHint('Press and hold in the box, then tap Paste.');
      textareaRef?.current?.focus();
      return;
    }
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        setPasteHint('');
        setLocalError('');
        setSelectedExampleId(null);
        onTextChange(clipText.slice(0, MAX_TEXT_CHARS));
      } else {
        setPasteHint('Your clipboard looks empty. Press and hold in the box, then tap Paste.');
      }
      textareaRef?.current?.focus();
    } catch {
      setPasteHint('Press and hold in the box, then tap Paste.');
      textareaRef?.current?.focus();
    }
  };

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
    setSelectedExampleId(example.id);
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
            <PillButton variant="primary" hasArrow onClick={handleFocusChecker}>
              <span>Check now</span>
              <ArrowRightIcon />
            </PillButton>
          </div>

          <GlassCard
            as="aside"
            variant="light"
            className="sample-result-card"
            aria-label="Example result preview"
          >
            <div className="sample-result-card__header">
              <span className="sample-result-card__label">Example result</span>
              <span className="sample-result-card__pill">Sample</span>
            </div>
            <div className="sample-result-card__top">
              <VerdictRing score={94} verdict="scam_likely" size={84} animate={false} />
              <div className="sample-result-card__verdict">
                <span className="sample-result-card__badge">
                  <ShieldAlertIcon />
                  <span>Likely a scam</span>
                </span>
                <span className="sample-result-card__sub">Risk 94 / 100 · Digital arrest</span>
              </div>
            </div>
            <ul className="sample-result-card__lines">
              <li>Pretends to be CBI</li>
              <li>Tells you to keep it secret</li>
            </ul>
          </GlassCard>
        </div>

        <div className="checker-stage">
          <GlassCard
            as="form"
            variant="strong"
            className="checker-card"
            onSubmit={handleFormSubmit}
            noValidate
          >
            <div>
              <div className="checker-label-row">
                <label htmlFor="checker-input" className="checker-label">
                  Paste what they sent or told you
                </label>
                <PillButton
                  variant="secondary"
                  className="paste-btn"
                  onClick={handlePasteClick}
                >
                  Paste
                </PillButton>
              </div>
              <textarea
                id="checker-input"
                ref={textareaRef}
                className="checker-textarea"
                value={text}
                maxLength={MAX_TEXT_CHARS}
                onChange={(e) => {
                  if (localError) setLocalError('');
                  if (pasteHint) setPasteHint('');
                  if (selectedExampleId) setSelectedExampleId(null);
                  onTextChange(e.target.value);
                }}
                placeholder="Example: This is CBI. You are under digital arrest, stay on video and do not tell anyone..."
                aria-describedby="checker-char-count"
              />
              {pasteHint ? (
                <p className="paste-hint" role="status">
                  {pasteHint}
                </p>
              ) : null}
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
                  <Chip
                    key={example.id}
                    selected={selectedExampleId === example.id}
                    onClick={() => handleExampleClick(example)}
                  >
                    {example.label}
                  </Chip>
                ))}
              </div>
            </div>

            {displayError ? (
              <p
                role="alert"
                style={{
                  margin: 0,
                  color: 'var(--verdict-suspicious)',
                  fontSize: '1rem',
                  fontWeight: 500,
                }}
              >
                {displayError}
              </p>
            ) : null}

            <div className="checker-submit-row checker-submit-row--split">
              <PillButton type="submit" variant="primary" hasArrow>
                <span>Analyze message</span>
                <ArrowRightIcon />
              </PillButton>
              <PillButton variant="secondary" onClick={onOpenOnCall}>
                <PhoneIcon />
                <span>On a call now</span>
              </PillButton>
            </div>

            {ENABLE_LIVE_GUARD ? (
              <div className="checker-submit-row">
                <PillButton variant="secondary" onClick={onOpenLiveGuard}>
                  <MicIcon />
                  <span>Live call guard (beta)</span>
                </PillButton>
              </div>
            ) : null}

            <p className="privacy-note">Nothing you share is stored.</p>
          </GlassCard>
        </div>
      </section>

      <div className="scam-marquee" aria-label="Common scam types checked">
        <div className="scam-marquee__track">
          <span>{MARQUEE_TEXT}</span>
          <span aria-hidden="true">&nbsp;&middot;&nbsp;{MARQUEE_TEXT}</span>
        </div>
      </div>

      <section id="how-it-works" className="how-section" aria-labelledby="how-heading">
        <SectionHeading id="how-heading" title="How it works" />
        <div className="how-grid">
          <Reveal index={0} delayMs={80}>
            <StepCard
              number="01."
              title="Paste what you received"
              description="Drop in a suspicious SMS, WhatsApp message, screenshot, or voice note."
            />
          </Reveal>
          <Reveal index={1} delayMs={80}>
            <StepCard
              number="02."
              title="Hold on, see what we found"
              description="We highlight the exact pressure words and links used to rush or scare you."
            />
          </Reveal>
          <Reveal index={2} delayMs={80}>
            <StepCard
              number="03."
              title="Do this now"
              description="Follow calm, plain steps and alert someone you trust before sending any money."
            />
          </Reveal>
        </div>
      </section>
    </>
  );
}
