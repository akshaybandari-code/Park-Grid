import React, { useState } from 'react';

function ShutterEyeGlyph(props) {
  const visible = props.visible;

  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
    >
      {/* Precision corner scanner reticle */}
      <g
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={
          visible
            ? 'opacity-100 transition-all duration-200 motion-reduce:transition-none'
            : 'opacity-40 transition-all duration-200 motion-reduce:transition-none'
        }
        style={{
          transformOrigin: '12px 12px',
          transform: visible ? 'scale(1.06)' : 'scale(0.94)',
        }}
      >
        <path d="M3.5 8.2V5.6C3.5 4.44 4.44 3.5 5.6 3.5H8.2" />
        <path d="M15.8 3.5H18.4C19.56 3.5 20.5 4.44 20.5 5.6V8.2" />
        <path d="M20.5 15.8V18.4C20.5 19.56 19.56 20.5 18.4 20.5H15.8" />
        <path d="M8.2 20.5H5.6C4.44 20.5 3.5 19.56 3.5 18.4V15.8" />
      </g>

      {/* Aperture eye contour */}
      <path
        d="M4.8 12C6.9 8.75 9.35 7.25 12 7.25C14.65 7.25 17.1 8.75 19.2 12C17.1 15.25 14.65 16.75 12 16.75C9.35 16.75 6.9 15.25 4.8 12Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-all duration-200 motion-reduce:transition-none"
        style={{
          transformOrigin: '12px 12px',
          transform: visible ? 'scaleY(1)' : 'scaleY(0.76)',
        }}
      />

      {/* Signature diamond optical iris */}
      <g
        className={
          visible
            ? 'opacity-100 transition-all duration-200 motion-reduce:transition-none'
            : 'opacity-0 transition-all duration-200 motion-reduce:transition-none'
        }
        style={{
          transformOrigin: '12px 12px',
          transform: visible ? 'scale(1) rotate(0deg)' : 'scale(0.35) rotate(45deg)',
        }}
      >
        <path
          d="M12 9.15L14.85 12L12 14.85L9.15 12Z"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="1.15" fill="currentColor" />
      </g>

      {/* Retractable barrier slash when masked */}
      <g
        className={
          visible
            ? 'opacity-0 transition-all duration-200 motion-reduce:transition-none'
            : 'opacity-100 transition-all duration-200 motion-reduce:transition-none'
        }
        style={{
          transformOrigin: '12px 12px',
          transform: visible ? 'scale(0.45) rotate(-18deg)' : 'scale(1) rotate(0deg)',
        }}
      >
        <line
          x1="6"
          y1="18"
          x2="18"
          y2="6"
          strokeWidth="3.4"
          strokeLinecap="round"
          className="stroke-white dark:stroke-slate-950"
        />
        <line
          x1="6"
          y1="18"
          x2="18"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function PasswordInput(props) {
  const [showPassword, setShowPassword] = useState(false);

  const wrapperClassName = props.wrapperClassName
    ? 'relative ' + props.wrapperClassName
    : 'relative';
  const baseInputClass = props.className || '';
  const inputClassName = baseInputClass.includes('pr-')
    ? baseInputClass
    : baseInputClass + ' pr-11';

  const handleToggle = () => {
    setShowPassword((prev) => !prev);
  };

  return (
    <div className={wrapperClassName}>
      <input
        id={props.id}
        name={props.name}
        type={showPassword ? 'text' : 'password'}
        required={props.required}
        minLength={props.minLength}
        autoComplete={props.autoComplete}
        disabled={props.disabled}
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder}
        className={inputClassName}
      />
      <button
        type="button"
        onClick={handleToggle}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        aria-pressed={showPassword}
        title={showPassword ? 'Hide password' : 'Show password'}
        className={
          showPassword
            ? 'absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md bg-black text-white transition-colors hover:bg-neutral-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-black dark:bg-white dark:text-black dark:hover:bg-neutral-200 dark:focus-visible:ring-white'
            : 'absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white dark:focus-visible:ring-white'
        }
      >
        <ShutterEyeGlyph visible={showPassword} />
      </button>
    </div>
  );
}
