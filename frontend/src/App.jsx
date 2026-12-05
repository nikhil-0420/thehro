import { useEffect, useRef, useState } from 'react';
import { analyzeInput, ApiError } from './api/index.js';
import {
  ErrorState,
  HomeView,
  LayoutShell,
  LoadingState,
  ResultView,
} from './components/index.js';

function getRouteFromHash() {
  const hash = window.location.hash || '#/';
  if (hash.startsWith('#/help')) return 'help';
  if (hash.startsWith('#/on-call')) return 'on-call';
  return 'home';
}

export function App() {
  const [route, setRoute] = useState(getRouteFromHash);
  const [text, setText] = useState('');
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
      nextRoute === 'help' ? '#/help' : nextRoute === 'on-call' ? '#/on-call' : '#/';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute);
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
      const data = await analyzeInput({ text });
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
      {status === 'loading' ? (
        <LoadingState />
      ) : status === 'error' ? (
        <ErrorState
          code={errorState?.code}
          message={errorState?.message}
          onRetry={runAnalysis}
          onBack={handleReset}
        />
      ) : status === 'result' && result ? (
        <ResultView result={result} onReset={handleReset} />
      ) : (
        <HomeView
          text={text}
          onTextChange={setText}
          onSubmit={runAnalysis}
          textareaRef={textareaRef}
          inlineError={null}
        />
      )}
    </LayoutShell>
  );
}

export default App;
