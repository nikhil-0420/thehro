import { useEffect, useState } from 'react';
import { ArrowRightIcon, BrandMarkIcon } from './Icons.jsx';
import { PillButton } from './ui/index.js';

const LARGE_TEXT_KEY = 'thehro_large_text';

function readInitialLargeText() {
  try {
    return window.localStorage.getItem(LARGE_TEXT_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Shared fluted-glass shell and floating glass pill navigation bar.
 */
export function LayoutShell({ currentRoute, onNavigate, onCheckNow, children }) {
  const [scrolled, setScrolled] = useState(false);
  const [largeText, setLargeText] = useState(readInitialLargeText);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('text-large', largeText);
    try {
      window.localStorage.setItem(LARGE_TEXT_KEY, String(largeText));
    } catch {
      // Ignore storage errors (private mode, disabled storage)
    }
  }, [largeText]);

  const handleNavClick = (event, route) => {
    event.preventDefault();
    onNavigate(route);
  };

  const handleHowClick = (event) => {
    event.preventDefault();
    if (currentRoute !== 'home') {
      onNavigate('home');
      setTimeout(() => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <div className="bg-fluted" aria-hidden="true">
        <div className="bg-fluted__stripes" />
        <div className="bg-fluted__bloom" />
        <div className="bg-fluted__vignette" />
      </div>

      <div className="app-shell">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="top-nav-wrap">
          <header className={`top-nav ${scrolled ? 'top-nav--scrolled' : ''}`}>
            <div className="top-nav__inner">
              <a
                href="#/"
                className="brand-link"
                onClick={(e) => handleNavClick(e, 'home')}
                aria-label="thehro home"
              >
                <BrandMarkIcon />
                <span>thehro</span>
              </a>

              <nav className="nav-links" aria-label="Primary">
                <a
                  href="#how-it-works"
                  className="nav-link"
                  onClick={handleHowClick}
                >
                  How it works
                </a>
                <a
                  href="#/help"
                  className={`nav-link ${currentRoute === 'help' ? 'nav-link--active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'help')}
                >
                  Get help
                </a>
              </nav>

              <div className="nav-actions">
                <PillButton
                  variant="secondary"
                  className="text-size-btn"
                  onClick={() => setLargeText((prev) => !prev)}
                  aria-pressed={largeText}
                  aria-label={largeText ? 'Use normal text size' : 'Use larger text size'}
                >
                  {largeText ? 'A' : 'A+'}
                </PillButton>

                <PillButton
                  variant="primary"
                  hasArrow
                  className="nav-cta"
                  onClick={onCheckNow}
                >
                  <span>Check now</span>
                  <ArrowRightIcon />
                </PillButton>
              </div>
            </div>
          </header>
        </div>

        <main id="main-content" className="app-main" tabIndex={-1}>
          {children}
        </main>

        <footer className="app-footer">
          <div className="app-footer__inner">
            <p className="app-footer__text">
              thehro gives guidance, not a guarantee. If in doubt, hang up and call 1930.
            </p>
            <p className="app-footer__meta">Built for PromptWars x Quad AI.</p>
          </div>
        </footer>
      </div>
    </>
  );
}
