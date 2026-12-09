/**
 * Copyright 2025 Adobe. All rights reserved.
 * Copyright (c) 2025 Mukesh Kesharwani
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 *
 * Licensed under the MIT License. See LICENSE file for details.
 */
import React from 'react';
import AuthorCreditsFooter from './AuthorCreditsFooter';
import { getSupportedCatalogueSummary } from '../catalogues/sampleCatalogues.js';
import './UseCases.css';

function UseCases({ onGetStarted, onMultiReportComparison }) {
  const useCases = [
    {
      id: 1,
      icon: '🆕',
      title: "Fresh Deployment for New Adobe's Solution Platform Implementation",
      comparisonTitle: 'Fresh Deployment',
      subtitle: 'Meet New Regulatory Standards',
      description: 'Starting from scratch with a new compliance framework',
      features: [
        `Select from ${getSupportedCatalogueSummary()}`,
        'Choose appropriate security classification level',
        'Document controls from the ground up',
        'Generate complete SSP documentation'
      ],
      workflow: [
        { step: 1, action: 'Start New Report', icon: '✨' },
        { step: 2, action: 'Select Catalog', icon: '📚' },
        { step: 3, action: 'Enter System Info', icon: '🖥️' },
        { step: 4, action: 'Document Controls', icon: '📝' },
        { step: 5, action: 'Export SSP', icon: '📤' }
      ],
      color: 'blue',
      featureComparison: [
        { feature: 'Load Existing Report', value: '❌' },
        { feature: 'Catalog Selection', value: '✅ New' },
        { feature: 'Control Documentation', value: '✅ Full' },
        { feature: 'Change Tracking', value: '❌' },
        { feature: 'Export Formats', value: '✅ All (JSON, Excel, PDF, CCM)' }
      ]
    },
    {
      id: 2,
      icon: '🔄',
      title: 'Update & Analyse Existing Assessment',
      comparisonTitle: 'Update & Analyse Existing',
      subtitle: 'Update Standards and Track Improvements',
      description: 'Update your existing OSCAL report and analyse changes since your last assessment',
      features: [
        'Load your existing OSCAL SSP JSON file',
        'Upgrade to higher classification level',
        'Update to latest catalog version',
        'Preserve all existing control data',
        'Compare old vs new catalog versions',
        'Identify new controls added',
        'Detect modified control requirements',
        'Generate change summary report'
      ],
      workflow: [
        { step: 1, action: 'Load Existing Report', icon: '📂' },
        { step: 2, action: 'Select Updated Catalog', icon: '📚' },
        { step: 3, action: 'Compare & Review Changes', icon: '🔍' },
        { step: 4, action: 'Update Controls', icon: '✏️' },
        { step: 5, action: 'Export Updated SSP', icon: '📤' }
      ],
      color: 'green',
      featureComparison: [
        { feature: 'Load Existing Report', value: '✅' },
        { feature: 'Catalog Selection', value: '✅ Update & Compare' },
        { feature: 'Control Documentation', value: '✅ Incremental + Changed Controls' },
        { feature: 'Change Tracking', value: '✅ Detailed' },
        { feature: 'Export Formats', value: '✅ All + Summary' }
      ]
    },
    {
      id: 4,
      icon: '📊',
      title: 'Multi-Report Comparison',
      comparisonTitle: 'Multi-Report Comparison',
      subtitle: 'Compare CSP Reports with Your Baseline',
      description: 'Compare your report with multiple Cloud Service Provider (IaaS/PaaS/SaaS) reports',
      features: [
        'Upload up to 3 OSCAL reports for comparison',
        'Compare baseline with IaaS, PaaS, SaaS providers',
        'Identify control differences across platforms',
        'Track catalog version changes',
        'Load reports via URL or file upload (per user)',
        'Last-used URLs remembered in this browser only (not on server)',
      ],
      workflow: [
        { step: 1, action: 'Load Baseline Report', icon: '📄' },
        { step: 2, action: 'Upload CSP Reports', icon: '☁️' },
        { step: 3, action: 'Compare Controls', icon: '⚖️' },
        { step: 4, action: 'Review Differences', icon: '🔍' },
        { step: 5, action: 'Analyze Results', icon: '📊' }
      ],
      color: 'orange',
      isSpecial: true,
      featureComparison: [
        { feature: 'Load Existing Report', value: '✅ Multiple' },
        { feature: 'Catalog Selection', value: '✅ Auto-detect' },
        { feature: 'Control Documentation', value: '✅ First report only' },
        { feature: 'Change Tracking', value: '✅ Multi-source' },
        { feature: 'Export Formats', value: '✅ Comparison Report' }
      ]
    }
  ];

  return (
    <div className="usecases-container">
      <div className="usecases-header">
        <h1>🛡️ OSCAL Report Generator <span className="beta-badge" title="Beta Release">Beta</span></h1>
        <h2>Three Powerful Use Cases for Compliance Management</h2>
        <p className="subtitle">
          Choose your scenario and let us guide you through the process
        </p>
      </div>

      <div className="usecases-grid">
        {useCases.map((useCase) => (
          <div key={useCase.id} className={`usecase-card usecase-${useCase.color}`}>
            <div className="usecase-header">
              <span className="usecase-icon">{useCase.icon}</span>
              <div className="usecase-title-section">
                <h3>{useCase.title}</h3>
                <p className="usecase-subtitle">{useCase.subtitle}</p>
              </div>
            </div>

            <p className="usecase-description">{useCase.description}</p>

            <div className="usecase-features">
              <h4>Key Features:</h4>
              <ul>
                {useCase.features.map((feature, idx) => (
                  <li key={idx}>
                    <span className="check-icon">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>

            <div className="usecase-workflow">
              <h4>Workflow:</h4>
              <div className="workflow-steps">
                {useCase.workflow.map((step, idx) => (
                  <div key={idx} className="workflow-step">
                    <div className="step-number">{step.step}</div>
                    <div className="step-icon">{step.icon}</div>
                    <div className="step-action">{step.action}</div>
                    {idx < useCase.workflow.length - 1 && (
                      <div className="step-arrow">→</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              className={`btn btn-${useCase.color} usecase-btn`}
              onClick={useCase.isSpecial ? onMultiReportComparison : onGetStarted}
            >
              {useCase.isSpecial ? 'Launch Multi-Report Comparison' : 'Get Started with This Use Case'}
            </button>
          </div>
        ))}

        {/* Single shared Feature Comparison table — one centered pop-up shown on hover of any tile */}
        <div className="feature-comparison-tooltip">
          <div className="tooltip-header">📋 Feature Comparison</div>
          <table className="tooltip-table">
            <thead>
              <tr>
                <th>Feature</th>
                {useCases.map((useCase) => (
                  <th key={useCase.id} scope="col">{useCase.comparisonTitle}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {useCases[0].featureComparison.map(({ feature }, featureIndex) => (
                <tr key={feature}>
                  <td>{feature}</td>
                  {useCases.map((useCase) => (
                    <td key={useCase.id}>{useCase.featureComparison[featureIndex].value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="usecases-footer">

        <div className="info-boxes">
          <div className="info-box">
            <span className="info-icon">📚</span>
            <h4>Supported Frameworks</h4>
            <p>{getSupportedCatalogueSummary()}</p>
          </div>
          <div className="info-box">
            <span className="info-icon">📊</span>
            <h4>Export Formats</h4>
            <p>OSCAL JSON, Excel, PDF, Cloud Control Matrix (CCM)</p>
          </div>
          <div className="info-box">
            <span className="info-icon">💾</span>
            <h4>User and Assessor Role Data Persistence</h4>
            <p>
              Your work data stays locally on your laptop—your data is safe. 
              Auto-save occurs every 2 seconds using browser local storage.
            </p>
            <p style={{ marginTop: '0.5rem' }}>
              <span style={{ fontWeight: 'bold', color: '#d32f2f' }}>⚠️ Important:</span> Export OSCAL before exiting and clear browser local storage.
            </p>
          </div>
        </div>
      </div>

      <div className="usecases-credits">
        <AuthorCreditsFooter />
      </div>
    </div>
  );
}

export default UseCases;
