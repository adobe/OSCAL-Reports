/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
const types = [
  'Policy',
  'Process (Isolated Implementation by Human)',
  'Orchestrated in Clusters or Pools by Tools',
  'Automated by Tools',
  'Self Configured',
  'Self Implemented',
  'Not Applicable',
];

export default function ControlTypeOptions({ value }) {
  return <>
    <option value="">Select...</option>
    {value && !types.includes(value) && <option value={value}>
      {value.trim() === 'No_Input_Recorded' ? 'Not recorded' : value}
    </option>}
    {types.map(type => <option key={type} value={type}>{type}</option>)}
  </>;
}
