export const demoDirectory = [
  ['academic', 'Learning Studio', 'Study planning, tutoring and exam preparation.', 'List your upcoming deadlines and pick one task to work through with a tutor.'],
  ['wellbeing', 'Student Wellbeing Team', 'An introductory support conversation with the fictional campus team.', 'Write down the questions you would like to ask a campus support team. Keep them private.'],
  ['financial', 'Student Funding Desk', 'Guidance on fictional bursaries, fees and budgeting resources.', 'Make a list of the funding eligibility and deadline questions you want answered.'],
  ['housing', 'Residence Support', 'Help finding the right channel for campus housing questions.', 'Identify whether your question concerns applications, maintenance or residence policies.'],
  ['accessibility', 'Access and Inclusion Office', 'Guidance on campus access and academic accommodations.', 'List the campus processes or spaces you want to ask the access office about.']
].map(([category, name, description, resource]) => ({ slug: category, category, name, description, resource }));

export function offlineGuidance(category) {
  const service = demoDirectory.find(entry => entry.category === category);
  if (!service) throw new Error('Unknown category');
  return { category, service: service.name, message: service.description, source: 'offline' };
}
