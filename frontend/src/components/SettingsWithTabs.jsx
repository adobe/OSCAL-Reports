/**
 * Copyright 2025 Adobe. All rights reserved.
 * Copyright (c) 2025 Mukesh Kesharwani
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 *
 * Licensed under the MIT License. See LICENSE file for details.
 */
import React, { useState } from 'react';
import Settings from './Settings';
import SSOIntegration from './SSOIntegration';
import MessagingConfiguration from './MessagingConfiguration';
import AIIntegration from './AIIntegration';
import DatabaseIntegration from './DatabaseIntegration';
import { SettingsMessage } from './settings/SettingsLayout.jsx';
import './SettingsWithTabs.css';
import '../styles/platform-settings.css';

/** Error boundary so a tab (e.g. SSO) does not leave a blank screen on render error */
class TabErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('Tab content error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const err = this.state.error;
      const message = err?.message || (err && String(err)) || 'Unknown error';
      return (
        <div className="settings-view">
          <SettingsMessage variant="error">
            <strong>Something went wrong loading this tab</strong>
            <p>If the problem persists, check the browser console or try refreshing.</p>
            <details>
              <summary>Error details</summary>
              <pre>{message}</pre>
            </details>
          </SettingsMessage>
          <div className="settings-actions">
            <button type="button" className="btn-secondary" onClick={() => this.setState({ hasError: false, error: null })}>
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function SettingsWithTabs({ onClose }) {
  const [activeTab, setActiveTab] = useState('sso');

  return (
    <div className="settings-tabs-container">
      <div className="settings-tabs-header">
        <h2>⚙️ Platform Settings</h2>
        {onClose && (
          <button className="settings-close-btn" onClick={onClose}>✖</button>
        )}
      </div>

      <div className="settings-tabs-nav">
        <button
          className={`settings-tab-btn ${activeTab === 'sso' ? 'active' : ''}`}
          onClick={() => setActiveTab('sso')}
        >
          🔐 SSO Integration
        </button>
        <button
          className={`settings-tab-btn ${activeTab === 'messaging' ? 'active' : ''}`}
          onClick={() => setActiveTab('messaging')}
        >
          💬 Slack Notifications
        </button>
        <button
          className={`settings-tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          🤖 AI Integration
        </button>
        <button
          className={`settings-tab-btn ${activeTab === 'database' ? 'active' : ''}`}
          onClick={() => setActiveTab('database')}
        >
          🗄️ Database Integration
        </button>
        <button
          className={`settings-tab-btn ${activeTab === 'guardian' ? 'active' : ''}`}
          onClick={() => setActiveTab('guardian')}
        >
          🌐 Guardian Agent Integration
        </button>
        <button
          className={`settings-tab-btn ${activeTab === 'api-gateway' ? 'active' : ''}`}
          onClick={() => setActiveTab('api-gateway')}
        >
          ☁️ API Gateway Configuration
        </button>
      </div>

      <div className="settings-tabs-content">
        {(activeTab === 'guardian' || activeTab === 'api-gateway') && (
          <div className="settings-tab-panel">
            <Settings key={activeTab} integration={activeTab === 'guardian' ? 'guardian' : 'gateway'} />
          </div>
        )}
        {activeTab === 'sso' && (
          <TabErrorBoundary>
            <div className="settings-tab-panel">
              <SSOIntegration embedded={true} />
            </div>
          </TabErrorBoundary>
        )}
        {activeTab === 'messaging' && (
          <div className="settings-tab-panel">
            <MessagingConfiguration embedded={true} />
          </div>
        )}
        {activeTab === 'ai' && (
          <div className="settings-tab-panel">
            <AIIntegration embedded={true} />
          </div>
        )}
        {activeTab === 'database' && (
          <TabErrorBoundary>
            <div className="settings-tab-panel">
              <DatabaseIntegration embedded={true} />
            </div>
          </TabErrorBoundary>
        )}
      </div>
    </div>
  );
}

export default SettingsWithTabs;
