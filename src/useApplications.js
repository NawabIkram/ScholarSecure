import { useEffect, useState } from 'react';
import { fetchApplications } from './api';

const pending = { status: 'loading', applications: [] };

export default function useApplications() {
  const [result, setResult] = useState(pending);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchApplications(signal).then((applications) => {
      if (!Array.isArray(applications)) throw new Error('The application list could not be read.');
      if (!signal.aborted) setResult({ status: 'loaded', applications });
    }).catch(() => {
      if (!signal.aborted) setResult({ status: 'error', applications: [] });
    });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setResult(pending);
    setAttempt((value) => value + 1);
  }

  return { ...result, retry };
}
