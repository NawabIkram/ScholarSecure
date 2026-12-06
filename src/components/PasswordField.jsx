import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useState } from 'react';

export default function PasswordField({ label = 'Password', id = 'password', ...inputProps }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <LockKeyhole size={18} aria-hidden="true" />
        <input {...inputProps} id={id} type={visible ? 'text' : 'password'} />
        <button
          type="button" className="password-toggle" onClick={() => setVisible(!visible)}
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </>
  );
}
