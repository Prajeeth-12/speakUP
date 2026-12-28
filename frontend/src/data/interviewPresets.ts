export type PresetBrand = 'aws' | 'openai' | 'palantir' | 'stripe';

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
    jobDescription: `Role: Software Development Engineer (SDE) Intern — Amazon / AWS.
Interview Focus & Evaluation Criteria:
1. Data Structures & Algorithms (LeetCode Easy–Medium): Arrays, Sliding Window, HashMaps, Trees/Graphs (BFS/DFS, Topological Sort), Heaps, and basic DP. Probe time/space complexity, edge cases, and trade-offs.
2. Core CS & Low-Level Design (LLD): Clean OOP design, SOLID principles, API separation, and basic database/concurrency fundamentals.
3. Amazon Leadership Principles (evaluated throughout): Customer Obsession, Ownership, Dive Deep, Bias for Action, and Learn and Be Curious. Expect structured STAR-format examples from real projects, internships, or hackathons with measurable outcomes.`,
  },
  {
    id: 'ai-ml-engineer',
    brand: 'openai',
    shortLabel: 'OpenAI · AI/ML',
    title: 'AI / ML Engineer',
    company: 'OpenAI',
    summary: 'LLMs, RAG Pipelines & Evals',
    focusAreas: ['LLMs', 'RAG', 'Evals'],
    style: 'technical',
    difficulty: 'hard',
    duration: 20,
    jobDescription: `Role: AI / Machine Learning Engineer (LLM & Production ML).
Interview Focus & Evaluation Criteria:
1. LLM & Transformer First Principles: Self-attention O(N^2) scaling, KV cache memory bottlenecks, PagedAttention/continuous batching, quantization (PTQ vs QAT), and LoRA/QLoRA fine-tuning vs RAG trade-offs.
2. Production RAG Architecture: Chunking strategies, hybrid retrieval (dense embeddings + BM25), cross-encoder reranking, citation grounding, and hallucination/staleness mitigation.
3. Evaluation & LLMOps: Designing offline golden eval sets, RAG triad metrics (faithfulness, context relevance, answer relevance), LLM-as-a-Judge bias, TTFT/token latency budgets, and prompt-injection/PII guardrails.`,
  },
  {
    id: 'fde',
    brand: 'palantir',
    shortLabel: 'Palantir · FDE',
    title: 'Forward Deployed Engineer',
    company: 'Palantir',
    summary: 'Decomposition & Brownfield Systems',
    focusAreas: ['Decomp', 'Systems', 'MVP'],
    style: 'aggressive',
    difficulty: 'hard',
    duration: 20,
    jobDescription: `Role: Forward Deployed Software Engineer (FDE — Palantir / Enterprise AI).
Interview Focus & Evaluation Criteria:
1. Ambiguous Problem Decomposition ("Decomp"): Candidate must ask clarifying questions to uncover users, messy data sources, and success metrics, then scope a shippable MVP in days/weeks instead of boiling the ocean.
2. Brownfield System & AI Design: Integrating with legacy enterprise databases, strict access controls/silos, dirty data ingestion, RAG/agentic workflows, and deterministic regression evals/guardrails.
3. Execution Velocity & Customer Backbone: Managing scope creep, defending pragmatic architectural shortcuts, communicating trade-offs to non-technical stakeholders, and showing high-ownership startup-CTO execution.`,
  },
  {
    id: 'backend-sde',
    brand: 'stripe',
    shortLabel: 'Stripe · Backend',
    title: 'Backend Engineer',
    company: 'Stripe',
    summary: 'APIs, PostgreSQL, Caching & Scale',
    focusAreas: ['APIs', 'PostgreSQL', 'Reliability'],
    style: 'technical',
    difficulty: 'medium',
    duration: 15,
    jobDescription: `Role: Backend / Systems Software Engineer (Stripe style).
Interview Focus & Evaluation Criteria:
1. API & Real-Time Systems: Clean REST and WebSocket lifecycle design, authentication/authorization boundaries, rate limiting, idempotency keys, and backpressure.
2. Databases & Caching: 3NF schema modeling, PostgreSQL composite B-Tree indexing, EXPLAIN ANALYZE query tuning, transaction isolation, and Redis cache invalidation strategies.
3. Reliability & Scale: Async worker queues, retry/dead-letter handling, failure recovery, observability, and concrete trade-off analysis from the candidate's past backend projects.`,
  },
];

export function getInterviewPresetById(id: string | null): InterviewPreset | undefined {
  if (!id) return undefined;
  return INTERVIEW_PRESETS.find((p) => p.id === id);
}
