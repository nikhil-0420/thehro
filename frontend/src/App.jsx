import { useEffect, useRef, useState } from 'react';
import { analyzeInput, ApiError } from './api/index.js';
import { ENABLE_LIVE_GUARD } from './config.js';
import {
  ErrorState,
  GetHelpView,
  HomeView,
  LayoutShell,
  LiveGuardView,
  LoadingState,
  OnCallView,
  ResultView,
} from './components/index.js';

function getRouteFromHash() {
  const hash = window.location.hash || '#/';
  if (hash.startsWith('#/help')) return 'help';
  if (hash.startsWith('#/on-call')) return 'on-call';
  if (ENABLE_LIVE_GUARD && hash.startsWith('#/live')) return 'live';
  return 'home';
}

export function App() {
  const [route, setRoute] = useState(getRouteFromHash);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | result | error
  const [result, setResult] = useState(null);
  const [errorState, setErrorState] = useState(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(getRouteFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (nextRoute) => {
    const targetHash =
      nextRoute === 'help'
        ? '#/help'
        : nextRoute === 'on-call'
          ? '#/on-call'
          : nextRoute === 'live' && ENABLE_LIVE_GUARD
            ? '#/live'
            : '#/';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute === 'live' && !ENABLE_LIVE_GUARD ? 'home' : nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCheckNowNav = () => {
    setStatus('idle');
    setErrorState(null);
    navigate('home');
    setTimeout(() => {
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      textareaRef.current?.focus();
    }, 60);
  };

  const runAnalysis = async () => {
    setStatus('loading');
    setErrorState(null);
    try {
      const data = await analyzeInput({ text, file });
      setResult(data);
      setStatus('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const apiErr =
        err instanceof ApiError
          ? err
          : new ApiError(err?.message || 'Unexpected error.', 500, 'INTERNAL');
      setErrorState({ code: apiErr.code, message: apiErr.message });
      setStatus('error');
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setErrorState(null);
    setResult(null);
    navigate('home');
  };

  const renderContent = () => {
    if (route === 'live' && ENABLE_LIVE_GUARD) {
      return (
        <LiveGuardView
          onBackHome={() => {
            setStatus('idle');
            navigate('home');
          }}
          onOpenOnCall={() => {
            setStatus('idle');
            navigate('on-call');
          }}
          onFinishWithResult={(finalResult) => {
            setResult(finalResult);
            setStatus('result');
            navigate('home');
          }}
        />
      );
    }

    if (route === 'on-call') {
      return (
        <OnCallView
          onBackHome={() => {
            setStatus('idle');
            navigate('home');
          }}
          onOpenHelp={() => {
            setStatus('idle');
            navigate('help');
          }}
          onOpenLiveGuard={() => {
            setStatus('idle');
            navigate('live');
          }}
        />
      );
    }

    if (route === 'help') {
      return (
        <GetHelpView
          onBackHome={() => {
            setStatus('idle');
            navigate('home');
          }}
        />
      );
    }

    if (status === 'loading') {
      return <LoadingState />;
    }

    if (status === 'error') {
      return (
        <ErrorState
          code={errorState?.code}
          message={errorState?.message}
          onRetry={runAnalysis}
          onBack={handleReset}
        />
      );
    }

    if (status === 'result' && result) {
      return <ResultView result={result} onReset={handleReset} />;
    }

    return (
      <HomeView
        text={text}
        file={file}
        onTextChange={setText}
        onFileChange={setFile}
        onSubmit={runAnalysis}
        onOpenOnCall={() => navigate('on-call')}
        onOpenLiveGuard={() => navigate('live')}
        textareaRef={textareaRef}
        inlineError={null}
      />
    );
  };

  const getViewKey = () => {
    if (route === 'live' && ENABLE_LIVE_GUARD) return 'live';
    if (route === 'on-call') return 'on-call';
    if (route === 'help') return 'help';
    if (status === 'loading') return 'loading';
    if (status === 'error') return 'error';
    if (status === 'result' && result) return 'result';
    return 'home';
  };

  return (
    <LayoutShell
      currentRoute={route}
      onNavigate={(nextRoute) => {
        setStatus('idle');
        setErrorState(null);
        navigate(nextRoute);
      }}
      onCheckNow={handleCheckNowNav}
    >
      <div key={getViewKey()} className="view-transition">
        {renderContent()}
      </div>
    </LayoutShell>
  );
}

export default App;
