/*
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 *
 * Shared layout primitives for every Platform Settings tab. Styling lives only in
 * src/styles/platform-settings.css, so new tabs inherit it by using these components.
 */
import React from 'react';

export function SettingsIntro({ title, headingLevel = 3, headingId, actions, children }) {
  const Heading = `h${headingLevel}`;
  return (
    <header className="settings-intro">
      <div className="settings-intro-heading">
        <Heading id={headingId}>{title}</Heading>
        {actions}
      </div>
      {children}
    </header>
  );
}

export function SettingsCard({
  as: Element = 'section', icon, title, headingLevel = 4, headingId, actions, className = '', children, ...rest
}) {
  const Heading = `h${headingLevel}`;
  return (
    <Element className={`settings-card ${className}`.trim()} {...rest}>
      {(title || actions) && (
        <div className="settings-card-header">
          <div className="settings-card-title">
            {icon && <span className="settings-card-icon" aria-hidden="true">{icon}</span>}
            {title && <Heading id={headingId}>{title}</Heading>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </Element>
  );
}

export function SettingsNotice({ variant = 'info', children, ...rest }) {
  return <div className={`settings-notice ${variant}`} {...rest}>{children}</div>;
}

export function SettingsMessage({ variant, className = '', children, ...rest }) {
  if (!children) return null;
  const tone = ['success', 'error', 'warning', 'info'].includes(variant) ? variant : 'info';
  return (
    <div
      className={`settings-message ${tone} ${className}`.trim()}
      role={tone === 'error' ? 'alert' : 'status'}
      {...rest}
    >
      {children}
    </div>
  );
}

export function SettingsToggle({ id, checked, onChange, disabled, label, ariaLabel, onLabel = 'Enabled', offLabel = 'Disabled' }) {
  return (
    <label className="toggle-switch">
      <input id={id} type="checkbox" checked={checked} onChange={onChange} disabled={disabled} aria-label={ariaLabel} />
      <span className="toggle-slider" aria-hidden="true"></span>
      <span className="toggle-label">{label ?? (checked ? onLabel : offLabel)}</span>
    </label>
  );
}
