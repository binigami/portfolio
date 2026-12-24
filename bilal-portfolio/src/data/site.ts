/** Personal settings. Empty optional URLs deliberately render an honest slot, not a dead link. */
export const site = {
  name: 'Muhammad Bilal',
  handle: 'binigami',
  wordmark: 'binigami.',
  bio: 'Engineering local-first desktop software, cross-device pipelines, and fault-tolerant AI systems.',
  email: 'bilallatif1357@gmail.com',
  githubUrl: 'https://github.com/binigami',
  linkedinUrl: 'https://www.linkedin.com/in/binigami', // Set to your public LinkedIn profile URL.
  resumeUrl: '', // Example: '/resume.pdf' after adding public/resume.pdf.
  location: 'Lahore, Pakistan',
  timezone: 'Asia/Karachi',
  portraitPath: '/images/portrait.png',
} as const satisfies {
  name: string; handle: string; wordmark: string; bio: string; email: string; githubUrl: string;
  linkedinUrl: string; resumeUrl: string; location: string; timezone: string; portraitPath: string;
};
