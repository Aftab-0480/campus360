import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const guides = [
  {
    id: 'academic', label: 'Study and deadlines', title: 'Make a plan for a busy week',
    description: 'Turn a list of deadlines into a short plan you can start today.',
    steps: [
      'List your deadlines for the next seven days on paper or in your own notes.',
      'Pick the nearest deadline and break the work into two or three smaller tasks.',
      'Set aside a short block for the first task and decide what you can finish during that block.',
      'If a deadline is at risk, check your course’s extension process and its submission deadline.'
    ],
    escalation: 'Open the academic support directory if you need help with tutoring or planning.'
  },
  {
    id: 'financial', label: 'Fees and funding', title: 'Prepare a funding enquiry',
    description: 'Find what to check before asking about a fee or student funding.',
    steps: [
      'Check the fee or payment deadline in your institution’s official student portal.',
      'Look for published eligibility, required documents and application deadlines.',
      'Make a private list of questions about eligibility or instalments.',
      'Use the institution’s official channel if a form requires financial documents.'
    ],
    escalation: 'Open the funding directory if eligibility or payment options are still unclear.'
  },
  {
    id: 'housing', label: 'Housing', title: 'Find the right housing process',
    description: 'Decide where to take a maintenance, residence or application question.',
    steps: [
      'Identify whether your question is about maintenance, a room application or residence rules.',
      'Check your residence’s official handbook for the matching process.',
      'Make a private note of the issue, when it started and what you already tried.',
      'If you submit a report on the official channel, save its reference number.'
    ],
    escalation: 'Open the residence support directory for help locating the right channel.'
  },
  {
    id: 'accessibility', label: 'Accessibility', title: 'Prepare an accessibility question',
    description: 'Identify the barrier and the information you need from campus staff.',
    steps: [
      'Identify the activity or location you need to access.',
      'Check the institution’s published accessibility process and any request deadlines.',
      'Make a private note of the change or information that would help.',
      'Use an official institutional channel if you are asked to submit documentation.'
    ],
    escalation: 'Open the accessibility directory if you need help with the process.'
  },
  {
    id: 'wellbeing', label: 'Wellbeing', title: 'Find someone to talk to',
    description: 'Explore where to start and what to ask about a first conversation.',
    steps: [
      'Decide whether you would prefer to start with someone you trust or a campus support team.',
      'Check the institution’s official site for contact methods and opening hours.',
      'Prepare a short private list of questions about what a first conversation involves.',
      'If you decide to reach out, choose the contact method you feel comfortable using.'
    ],
    escalation: 'Open the wellbeing directory to see the fictional campus service.'
  }
];

export default function SelfHelp({ search }) {
  const [topic, setTopic] = useState(() => {
    const requested = new URLSearchParams(search).get('topic');
    return guides.find(item => item.id === requested)?.id ?? guides[0].id;
  });
  const [completed, setCompleted] = useState({});
  const guide = guides.find(item => item.id === topic);
  const checked = completed[topic] ?? [];
  function toggle(index) {
    setCompleted(previous => {
      const current = previous[topic] ?? [];
      return { ...previous, [topic]: current.includes(index)
        ? current.filter(item => item !== index)
        : [...current, index] };
    });
  }
  return <section>
    <h1>Self-help library</h1>
    <p>Choose a situation and work through the steps at your own pace. Checklist progress resets when you leave this page.</p>
    <div className="mt-6 grid gap-4 md:grid-cols-[minmax(11rem,1fr)_3fr]">
      <div className="card grid gap-2 self-start" role="group" aria-label="Self-help topics">
        {guides.map(item => <button
          key={item.id}
          type="button"
          className={'button justify-start ' + (topic === item.id ? '' : 'secondary')}
          aria-pressed={topic === item.id}
          onClick={() => setTopic(item.id)}
        >{item.label}</button>)}
      </div>
      <article className="card">
        <h2>{guide.title}</h2>
        <p className="mt-2">{guide.description}</p>
        <fieldset className="mt-5">
          <legend className="font-semibold">Your checklist</legend>
          <p role="status" className="mb-3 text-sm">{checked.length} of {guide.steps.length} steps complete</p>
          <ul className="grid gap-2">
            {guide.steps.map((step, index) => <li key={step}>
              <label className="check !items-start rounded-lg border border-[#d9e3d7] p-3">
                <input type="checkbox" checked={checked.includes(index)} onChange={() => toggle(index)} />
                <span>{step}</span>
              </label>
            </li>)}
          </ul>
        </fieldset>
        <p className="mt-5">{guide.escalation}</p>
        <Link className="text-link inline-block mt-2" to={'/?category=' + topic}>View matching campus service →</Link>
      </article>
    </div>
  </section>;
}
