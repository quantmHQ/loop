import type { PageLoad } from './$types';
import data from './data.json';

export interface StageRow {
  label: string;
  state: string;
  tone: 'done' | 'active' | 'muted';
}

export interface Terminal {
  title: string;
  command: string;
  rows: StageRow[];
}

export interface StageItem {
  id: string;
  title: string;
  heading: string;
  problem: string;
  fix: string;
  terminal: Terminal;
}

export interface Link {
  label: string;
  href: string;
}

export interface CapabilityItem {
  title: string;
  summary: string;
  link?: Link;
  proof: string;
}

export interface WorkflowItem {
  name: string;
  steps: string;
  purpose: string;
}

export interface HarnessItem {
  name: string;
  integration: string;
}

export interface ProofItem {
  value: string;
  label: string;
}

export interface Proof {
  lead: string;
  items: ProofItem[];
  link: Link;
}

export interface Hero {
  title: string;
  content: string;
  cmd: string;
  caption: string;
  consult: string;
}

interface Copy {
  hero: Hero;
  proof: Proof;
  stages: StageItem[];
  capabilities: CapabilityItem[];
  workflows: WorkflowItem[];
  harnesses: HarnessItem[];
}

export const load: PageLoad = () => {
  const copy = data as Copy;

  return {
    hero: copy.hero,
    proof: copy.proof,
    stages: copy.stages,
    capabilities: copy.capabilities,
    workflows: copy.workflows,
    harnesses: copy.harnesses,
    title: 'Context Engineering for long horizon agents | Quantm',
    description:
      'Quantm is an MCP workflow engine that feeds coding agents one step at a time with OKF memory to prevent context drift in OpenCode, Claude Code, and Cursor.',
  };
};
