import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const topics = {
  academic: {
    label: 'Coursework and deadlines',
    question: 'What do you need to do?',
    options: [
      {
        label: 'Ask for more time on an assignment',
        recipient: 'Your instructor or the course team listed on the course page',
        title: 'Find your course’s extension process',
        steps: ['Open your course page and look for the assessment or extension policy.', 'Check the request deadline and whether you must submit a form or contact the course team.', 'Submit through the official channel and save your confirmation.'],
        template: 'Hello, could you point me to the extension process for [assignment], due [date]? Is there a form or deadline I should know about?'
      },
      {
        label: 'Get unstuck on a topic',
        recipient: 'Your instructor, teaching assistant, or course discussion forum',
        title: 'Prepare a focused study question',
        steps: ['Pick one topic or example you cannot complete.', 'Write down the last step you understood and check the worked examples or discussion board.', 'Use that specific question in your course forum or a tutoring session if it remains unresolved.'],
        template: 'I’m working through [topic]. I can get as far as [step]. Could you point me to a worked example that explains the next step?'
      }
    ]
  },
  housing: {
    label: 'Housing and residence',
    question: 'Which housing issue are you trying to resolve?',
    options: [
      {
        label: 'Report a maintenance issue',
        recipient: 'Your residence maintenance team',
        title: 'Find and use the residence maintenance channel',
        steps: ['Open your residence handbook or housing portal and look for maintenance reporting.', 'Gather the room or shared-space location and when the issue started.', 'Submit the report through the official channel and keep the reference number for follow-up.'],
        template: 'I’d like to report a maintenance issue at [location]. It started on [date]. Could you confirm the reporting channel and how I can track it?'
      },
      {
        label: 'Check a housing application',
        recipient: 'Your institution’s housing office',
        title: 'Check your application status',
        steps: ['Sign in to your institution’s housing portal and open your latest application.', 'Check for a missing document or action and confirm the response deadline.', 'If the status is unclear, contact the housing office through its official channel with your application reference.'],
        template: 'Could you confirm the status of housing application [reference] and whether any action is needed from me?'
      }
    ]
  },
  financial: {
    label: 'Fees and student funding',
    question: 'What are you trying to find out?',
    options: [
      {
        label: 'Find payment options before a fee deadline',
        recipient: 'Your institution’s student funding or fees office',
        title: 'Check your balance and payment options',
        steps: ['Confirm the amount and due date in the official student portal.', 'Look for the institution’s published instalment or hardship process.', 'Check the deadline for requesting help and use the official funding channel to ask about eligibility.'],
        template: 'I’m checking the options for a fee due on [date]. Could you tell me where to find the instalment or hardship process and its deadline?'
      },
      {
        label: 'Check whether I can apply for funding',
        recipient: 'The funding office or contact listed on the programme page',
        title: 'Check the funding criteria',
        steps: ['Find the current funding or bursary page on your institution’s website.', 'Compare the published criteria, deadlines and required documents.', 'Ask the funding office about any criterion you cannot verify before submitting.'],
        template: 'I’m reviewing [funding programme]. Could you clarify [eligibility criterion] and confirm the application deadline?'
      }
    ]
  },
  accessibility: {
    label: 'Accessibility',
    question: 'What would you like to arrange?',
    options: [
      {
        label: 'Find the academic accommodation process',
        recipient: 'Your institution’s accessibility or accommodations office',
        title: 'Locate the accommodation request process',
        steps: ['Find the institution’s accessibility or accommodations page.', 'Check how to open a request and whether deadlines apply to your course or assessment.', 'Use the official channel to ask which information is required before sending any documents.'],
        template: 'Could you direct me to the process for requesting an academic accommodation and tell me which deadlines apply?'
      },
      {
        label: 'Plan access to a campus location',
        recipient: 'Your institution’s campus accessibility team',
        title: 'Check the accessible route in advance',
        steps: ['Find the building and room on the official campus map.', 'Check the listed entrances, lifts and accessible routes.', 'Ask the institution’s access team to confirm the route if any part of the map is unclear.'],
        template: 'I’m planning a visit to [building/room] on [date]. Could you confirm the accessible entrance and route?'
      }
    ]
  },
  wellbeing: {
    label: 'Finding someone to talk to',
    question: 'What information would help you get started?',
    options: [
      {
        label: 'Understand how campus support works',
        recipient: 'Your institution’s student wellbeing team',
        title: 'Check what happens in a first conversation',
        steps: ['Open your institution’s student support page.', 'Look for opening hours, how to make first contact and what the service publishes about confidentiality.', 'Ask the team what to expect if the details are unclear.'],
        template: 'Could you explain how to make first contact with student support and what to expect in an introductory conversation?'
      },
      {
        label: 'Find contact options',
        recipient: 'Your institution’s student wellbeing team',
        title: 'Choose a contact method',
        steps: ['Look for the campus support team on your institution’s official site.', 'Check which contact methods and hours it lists.', 'Pick the option you feel comfortable using and ask what the next step is.'],
        template: 'Could you tell me the available ways to contact student support and when the team is available?'
      }
    ]
  }
};

export default function ResolveIssue() {
  const [topic, setTopic] = useState('');
  const [issue, setIssue] = useState(null);
  const [attempt, setAttempt] = useState('');
  const [copied, setCopied] = useState('');
  const group = topics[topic];
  const result = issue !== null && group?.options[issue];
  const finished = result && attempt;
  const steps = !finished ? [] : attempt === 'blocked'
    ? ['Keep any reference number from the process you already tried.', 'Use the draft below to ask the relevant campus team what to do next.']
    : result.steps;
  const draft = finished && attempt === 'blocked'
    ? 'Hello, I tried [process] on [date]. My reference is [reference, if available]. I am still waiting for [next step]. Could you tell me what to do next?'
    : result?.template;

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied('Message draft copied.');
    } catch {
      setCopied('Select the text in the message draft to copy it.');
    }
  }

  return <section className="card mx-auto max-w-2xl">
    <h1>Solve a student issue</h1>
    <p>Choose your situation to get a step-by-step plan. Your selections stay on this page.</p>
    <form>
      <label>What is the issue about?
        <select value={topic} onChange={event => {
          setTopic(event.target.value);
          setIssue(null);
          setAttempt('');
          setCopied('');
        }}>
          <option value="">Choose a topic</option>
          {Object.entries(topics).map(([id, entry]) => <option key={id} value={id}>{entry.label}</option>)}
        </select>
      </label>
      {group && <label>{group.question}
        <select value={issue ?? ''} onChange={event => {
          setIssue(event.target.value === '' ? null : Number(event.target.value));
          setAttempt('');
          setCopied('');
        }}>
          <option value="">Choose a situation</option>
          {group.options.map((option, index) => <option key={option.label} value={index}>{option.label}</option>)}
        </select>
      </label>}
      {result && <label>Have you already tried the official process?
        <select value={attempt} onChange={event => {
          setAttempt(event.target.value);
          setCopied('');
        }}>
          <option value="">Choose an answer</option>
          <option value="start">I need help getting started</option>
          <option value="blocked">I tried it and still need help</option>
        </select>
      </label>}
    </form>
    {finished && <section className="result" aria-labelledby="plan-heading">
      <h2 id="plan-heading">{attempt === 'blocked' ? 'Follow up on your request' : result.title}</h2>
      <ol className="my-3 grid list-decimal gap-2 pl-6">{steps.map(step => <li key={step}>{step}</li>)}</ol>
      <details>
        <summary>Message draft</summary>
        <p><strong>Who to contact</strong> · {result.recipient}</p>
        <p>Use the official form or contact channel listed by your institution.</p>
        <p>{draft}</p>
        <button type="button" className="button secondary" onClick={copyDraft}>Copy message draft</button>
        <p role="status">{copied}</p>
      </details>
      <p className="mt-3"><Link className="text-link" to={'/?category=' + topic}>Find the matching campus service →</Link></p>
    </section>}
  </section>;
}
