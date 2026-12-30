import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
}

export const PasswordInput: React.FC<PasswordInputProps> = ({ id, ...props }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field-wrap">
      <input
        {...props}
        id={id}
        type={visible ? 'text' : 'password'}
      />
      <button
        type="button"
        className="password-toggle-btn"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
};
