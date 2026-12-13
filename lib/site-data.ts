export const profile = {
  name: 'Haadil Basha',
  fullName: 'Haadil Hayath Basha',
  email: 'haadilhayath.b25@iiits.in',
  githubHandle: 'Haadil-iiitian',
  githubUrl: 'https://github.com/Haadil-iiitian',
  linkedinUrl: '',
  creatorHandle: '@codeh',
  availability: 'Available for Dec 2026 hackathons & roles',
}

export const navLinks = [
  { id: 'architecture', label: '01. ARCHITECTURE' },
  { id: 'deployments', label: '02. DEPLOYMENTS' },
  { id: 'telemetry', label: '03. TELEMETRY' },
  { id: 'github', label: '04. SOURCE CONTROLLER' },
  { id: 'resume', label: '05. DOCUMENTATION' },
  { id: 'content', label: '06. CONTENT STUDIO' },
  { id: 'blog', label: '07. KNOWLEDGE BASE' },
  { id: 'transmit', label: '08. TRANSMIT' },
]

export const tickerItems = [
  'World Record Holder',
  'AI/ML Researcher @ IIIT Sri City',
  '@codeh Creator',
  'BNB Hackathon Participant',
  'GDG AI/ML Executive',
  '90+ LeetCode Problems',
]

export const callouts = [
  { slot: 'tl', key: 'ROLE', value: 'Full-Stack & AI Systems Engineer' },
  { slot: 'tr', key: 'BASE', value: 'IIIT Sri City • India' },
  { slot: 'bl', key: 'LEADERSHIP', value: 'GDG AI/ML Executive Member' },
  { slot: 'br', key: 'STATUS', value: 'Available for Dec 2026 hackathons & roles' },
] as const

export const principles = [
  {
    title: 'Pipelines over notebooks',
    text: 'Imputation, transforms and evaluation are built as repeatable stages, not one-off cells.',
  },
  {
    title: 'Teach what you ship',
    text: 'Every build turns into a breakdown other developers can learn from.',
  },
]

export const education = [
  { key: 'Program', value: 'B.Tech, Computer Science & Engineering' },
  { key: 'Institute', value: 'IIIT Sri City' },
  { key: 'Graduation', value: 'Class of 2029' },
  { key: 'Focus', value: 'AI/ML • Deep Learning • Backend Systems' },
]

export type SchematicKind = 'radar' | 'signal' | 'vitals' | 'regression' | 'orbit'

export type Project = {
  id: string
  name: string
  subtitle: string
  description: string
  overview: string
  features: string[]
  pill: { label: string; tone: 'crimson' | 'gold' | 'cyan' }
  schematic: SchematicKind
  metrics: { key: string; value: string }[]
  stack: string[]
  githubUrl: string
  githubLabel: string
  span: 3 | 4 | 5 | 7
}

export const projects: Project[] = [
  {
    id: 'DPL-01',
    name: 'Smart Hire AI',
    subtitle: '6-Dimensional Candidate Evaluation Engine',
    description:
      'AI interview evaluation platform built for the BNB Hackathon. Candidate responses are scored across six dimensions with the Gemini API behind a FastAPI service and a JavaScript front end.',
    overview:
      'Built for the BNB Hackathon, Smart Hire AI streamlines technical interview evaluation by passing candidate responses through a FastAPI backend to the Gemini API, returning structured multi-dimensional scores and actionable rubric feedback to a responsive JavaScript interface.',
    features: [
      'Scores candidate interview responses across six structured evaluation dimensions',
      'Uses the Gemini API for rubric-guided qualitative and quantitative response analysis',
      'FastAPI backend service exposing clean REST endpoints for real-time evaluation',
      'Interactive JavaScript front end displaying dimensional score breakdowns',
    ],
    pill: { label: 'BNB Hackathon', tone: 'crimson' },
    schematic: 'radar',
    metrics: [
      { key: 'Dimensions', value: '06' },
      { key: 'Engine', value: 'Gemini API' },
      { key: 'Service', value: 'FastAPI' },
    ],
    stack: ['Gemini API', 'FastAPI', 'JavaScript', 'Python'],
    githubUrl: 'https://github.com/Haadil-iiitian/Smart-Hire-AI-',
    githubLabel: 'View on GitHub',
    span: 7,
  },
  {
    id: 'DPL-02',
    name: 'House Price Prediction System',
    subtitle: 'Advanced ML Regression Pipeline',
    description:
      'A regression pipeline that uses k-NN imputation for missing values and log transformations to tame skewed features and targets.',
    overview:
      'An end-to-end tabular machine learning regression pipeline engineered for messy real estate data. Instead of ad-hoc notebook cells, missing feature values are imputed via k-Nearest Neighbors and skewed distributions are stabilized using log transformations before regression modeling.',
    features: [
      'k-NN imputation stage to estimate missing values from similar property profiles',
      'Log transformations applied to skewed numerical features and house price targets',
      'Repeatable preprocessing-to-regression pipeline preventing data leakage',
      'Residual and log-scale error evaluation for consistent price forecasting',
    ],
    pill: { label: 'ML Pipeline', tone: 'gold' },
    schematic: 'regression',
    metrics: [
      { key: 'Imputation', value: 'k-NN' },
      { key: 'Transform', value: 'Log' },
    ],
    stack: ['Python', 'Regression', 'k-NN Imputation'],
    githubUrl: 'https://github.com/Haadil-IIITS/house-price-predictor',
    githubLabel: 'View on GitHub',
    span: 7,
  },
  {
    id: 'DPL-03',
    name: 'Python Automation Suite',
    subtitle: 'ISS Overhead Notifier & Utilities',
    description: 'An ISS overhead notifier and a set of everyday utilities scripted in Python.',
    overview:
      'A collection of lightweight Python automation utilities featuring an International Space Station (ISS) overhead pass notifier alongside everyday productivity scripts.',
    features: [
      'Tracks live ISS coordinates against local latitude and longitude',
      'Triggers automated overhead alerts when visibility conditions align',
      'Modular Python scripts built for repeatable everyday task automation',
    ],
    pill: { label: 'Utilities', tone: 'cyan' },
    schematic: 'orbit',
    metrics: [{ key: 'Module', value: 'ISS Notifier' }],
    stack: ['Python', 'Automation'],
    githubUrl: 'https://github.com/Haadil-IIITS/ISS-Overhead-Notifier',
    githubLabel: 'View on GitHub',
    span: 5,
  },
]

export const stackMatrix = [
  {
    id: 'SPEC-A',
    title: 'Core Languages',
    items: [
      { name: 'Python', level: 90 },
      { name: 'Java', level: 78 },
      { name: 'SQL', level: 76 },
      { name: 'JavaScript', level: 74 },
    ],
  },
  {
    id: 'SPEC-B',
    title: 'AI & Inference',
    items: [
      { name: 'Regression & feature pipelines', level: 84 },
      { name: 'Gemini API', level: 80 },
      { name: 'Prompt engineering', level: 78 },
    ],
  },
  {
    id: 'SPEC-C',
    title: 'Backend & Databases',
    items: [
      { name: 'FastAPI', level: 84 },
      { name: 'Streamlit', level: 80 },
      { name: 'MySQL 8.0', level: 78 },
      { name: 'Java JDBC', level: 72 },
    ],
  },
  {
    id: 'SPEC-D',
    title: 'Systems & DevOps',
    items: [
      { name: 'Python automation', level: 86 },
      { name: 'Git & GitHub', level: 82 },
      { name: 'REST API design', level: 78 },
      { name: 'Google Cloud', level: 64 },
    ],
  },
]

export const impactStats = [
  { value: 200, suffix: '+', label: 'Registrations', detail: 'Google Cloud Study Jams organised' },
  { value: 175, suffix: '+', label: 'Participants', detail: 'Technical sessions led' },
  { value: 90, suffix: '+', label: 'Problems', detail: 'Solved on LeetCode' },
]

export const roles = [
  {
    org: 'Google Developer Groups (GDG)',
    role: 'Executive Member — AI/ML Domain',
    text: 'Organising Google Cloud Study Jams and running AI/ML sessions for the campus developer community.',
  },
]

export const creatorTopics = ['Software architecture', 'ML implementations', 'Backend logic']

export const credential = {
  label: 'Guinness World Records',
  title: 'World Record Achievement',
  subtitle: 'Certificate of Participation // Officially Amazing',
  meta: 'Largest picture mosaic formed by people — 4,500 participants, Jeddah, 14 Nov 2017',
  description:
    'Recognized by Guinness World Records as part of the 4,500-participant human mosaic organized by Abeer Medical Group in Jeddah, Saudi Arabia on World Diabetes Day (14 November 2017).',
  image: '/images/guinness-certificate.jpg',
  alt: 'Official Guinness World Records Certificate of Participation issued to Haadil Hayath Basha for contributing to the largest picture mosaic formed by people (4,500 participants, Jeddah, 14 November 2017)',
  eventImage: '/images/world-diabetes-day-2017.jpg',
  eventAlt:
    'Aerial view of the World Diabetes Day 2017 Guinness World Records human picture mosaic formed by 4,500 participants in Jeddah, Saudi Arabia',
  eventCaption: 'World Diabetes Day 2017 // 4,500-Person Human Mosaic',
  videoUrl: 'https://youtu.be/f_yf76H5wvY?si=Hf29WrZJurY0N3Z-',
  stats: [
    { key: 'Participants', value: '4,500' },
    { key: 'Verified Date', value: '14 Nov 2017' },
    { key: 'Location', value: 'Jeddah, KSA' },
  ],
}
