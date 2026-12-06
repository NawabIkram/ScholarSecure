import { useEffect, useState } from 'react';
import { getScholarshipDate } from '../server/scholarships.js';

export default function useScholarshipDate() {
  const [date, setDate] = useState(getScholarshipDate);
  useEffect(() => {
    const update = () => setDate(getScholarshipDate());
    const interval = window.setInterval(update, 1000);
    window.addEventListener('focus', update);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', update);
    };
  }, []);
  return date;
}
