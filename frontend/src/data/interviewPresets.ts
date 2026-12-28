export type PresetBrand = 'aws' | 'servicenow' | 'zoho' | 'hcl' | 'tcs' | 'paypal';

export interface InterviewPreset {
  id: string;
  brand: PresetBrand;
  shortLabel: string;
  title: string;
  company: string;
  summary: string;
  focusAreas: string[];
  style: 'formal' | 'casual' | 'aggressive' | 'technical';
  difficulty: 'easy' | 'medium' | 'hard';
  duration: number;
  jobDescription: string;
}

export const INTERVIEW_PRESETS: InterviewPreset[] = [
  {
    id: 'aws-sde-intern',
    brand: 'aws',
    shortLabel: 'AWS · SDE Intern',
    title: 'SDE Intern',
    company: 'Amazon AWS',
    summary: 'DSA, OOP/LLD & Leadership Principles',
    focusAreas: ['DSA', 'Leadership Principles', 'LLD'],
    style: 'formal',
    difficulty: 'medium',
    duration: 15,
    jobDescription: `Role: Software Development Engineer (SDE) Intern — Amazon / AWS (Chennai).
Interview Focus & Evaluation Criteria:
1. Data Structures & Algorithms (LeetCode Easy–Medium): Arrays, Sliding Window, HashMaps, Trees/Graphs (BFS/DFS, Topological Sort), Heaps, and basic DP. Probe time/space complexity, edge cases, and trade-offs.
2. Core CS & Low-Level Design (LLD): Clean OOP design, SOLID principles, API separation, and database/concurrency fundamentals.
3. Amazon Leadership Principles (evaluated throughout): Customer Obsession, Ownership, Dive Deep, Bias for Action, and Learn and Be Curious using structured STAR stories.`,
  },
  {
    id: 'servicenow-ase',
    brand: 'servicenow',
    shortLabel: 'ServiceNow · ASE',
    title: 'Associate Software Engineer',
    company: 'ServiceNow',
    summary: 'DSA, Cloud Workflows & OOP Architecture',
    focusAreas: ['DSA & DP', 'System Architecture', 'REST APIs'],
    style: 'technical',
    difficulty: 'medium',
    duration: 20,
    jobDescription: `Role: Associate Software Engineer — ServiceNow (Chennai Development Center).
Interview Focus & Evaluation Criteria:
1. Data Structures & Algorithms: Medium-to-hard coding reasoning on Trees, Graphs, Dynamic Programming, and optimal array/string manipulation.
2. Object-Oriented & Workflow Architecture: Clean OOP modeling, REST API design, enterprise workflow scalability, and deep walkthrough of past project codebases.
3. Collaboration & Ownership: Debugging trade-offs, customer focus, humility, and clear communication under follow-up probing.`,
  },
  {
    id: 'zoho-mts',
    brand: 'zoho',
    shortLabel: 'Zoho · MTS',
    title: 'Member Technical Staff',
    company: 'Zoho',
    summary: 'Problem Solving, Machine Coding & LLD',
    focusAreas: ['Strings & Matrices', 'OOP / LLD', 'DBMS & OS'],
    style: 'technical',
    difficulty: 'medium',
    duration: 20,
    jobDescription: `Role: Member Technical Staff (Software Developer) — Zoho Corporation (Chennai).
Interview Focus & Evaluation Criteria:
1. Strong Programming Fundamentals: Arrays, Strings, Matrices, Recursion, Pointers/Memory behavior, and writing clean, optimal logic without relying on heavy libraries.
2. Machine Coding & Low-Level Design (LLD): Designing modular console/backend applications (e.g., ticket booking, inventory, or billing engines) with clean OOP separation and extensibility.
3. Core CS & Project Depth: DBMS normalization and SQL queries, OS fundamentals, and thorough defense of every project on the resume.`,
  },
  {
    id: 'hcl-get',
    brand: 'hcl',
    shortLabel: 'HCLTech · GET',
    title: 'Graduate Engineer Trainee',
    company: 'HCLTech',
    summary: 'Core CS, OOPs, SQL & Project Walkthrough',
    focusAreas: ['OOPs Pillars', 'SQL & DBMS', 'Communication'],
    style: 'formal',
    difficulty: 'easy',
    duration: 15,
    jobDescription: `Role: Graduate Engineer Trainee (Software Engineer) — HCLTech (Chennai).
Interview Focus & Evaluation Criteria:
1. Core Computer Science: OOPs pillars (encapsulation, inheritance, polymorphism, abstraction), basic DSA (arrays, linked lists, sorting/searching), and OS fundamentals.
2. Databases & SQL: Writing clean SQL joins, aggregations, normalization, and primary/foreign key constraints.
3. Project Defense & Communication: Clear, structured explanation of academic/internship projects, role ownership, and professional communication.`,
  },
  {
    id: 'tcs-prime',
    brand: 'tcs',
    shortLabel: 'TCS · Prime',
    title: 'Systems Engineer (Prime)',
    company: 'TCS',
    summary: 'DSA, Full-Stack Projects & Core CS',
    focusAreas: ['DSA', 'Web / Backend', 'DBMS & Networks'],
    style: 'formal',
    difficulty: 'medium',
    duration: 15,
    jobDescription: `Role: Systems Engineer — TCS Prime Track (Chennai).
Interview Focus & Evaluation Criteria:
1. Algorithmic Problem Solving: Arrays, hashing, recursion, trees, and time/space complexity justification.
2. Production & Full-Stack Depth: End-to-end architecture of candidate projects (APIs, authentication, database schema, deployment) and debugging real bottlenecks.
3. CS Fundamentals: DBMS transactions/ACID, Computer Networks (HTTP/HTTPS, TCP/IP), OS processes vs threads, and situational scenarios.`,
  },
  {
    id: 'paypal-swe',
    brand: 'paypal',
    shortLabel: 'PayPal · SWE',
    title: 'Software Engineer',
    company: 'PayPal',
    summary: 'Backend Scale, Payments Reliability & DSA',
    focusAreas: ['DSA', 'Distributed Systems', 'Idempotency'],
    style: 'technical',
    difficulty: 'hard',
    duration: 20,
    jobDescription: `Role: Software Engineer — PayPal (Chennai Technology Center).
Interview Focus & Evaluation Criteria:
1. Data Structures & Algorithms: Medium-to-hard DSA with clean edge-case analysis and complexity bounds.
2. Payments & Backend Engineering: REST API design, idempotency keys, database transactions and isolation levels, caching/invalidation, and fault tolerance under load.
3. Security & Engineering Rigor: Input validation, authentication/authorization boundaries, observability, and trade-off articulation from past projects.`,
  },
];

export function getInterviewPresetById(id: string | null): InterviewPreset | undefined {
  if (!id) return undefined;
  return INTERVIEW_PRESETS.find((p) => p.id === id);
}
