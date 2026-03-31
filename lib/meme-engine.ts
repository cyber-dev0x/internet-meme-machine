export type MemeStage = "signal" | "genesis" | "mutation" | "spread" | "final";

export interface MemeNode {
  id: string;
  label: string;
  stage: MemeStage;
  format: string;
  tone: string;
  virality: number;
  depth: number;
  createdAt: number;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface MemeLink {
  id: string;
  source: string | MemeNode;
  target: string | MemeNode;
  weight: number;
  stage: MemeStage;
}

export interface RevealEvent {
  at: number;
  stage: MemeStage;
  nodes: MemeNode[];
  links: MemeLink[];
}

export interface MemePlan {
  signal: string;
  events: RevealEvent[];
}

export const STAGE_META: Record<
  MemeStage,
  {
    title: string;
    subtitle: string;
  }
> = {
  signal: {
    title: "Signal",
    subtitle: "Raw input enters the machine",
  },
  genesis: {
    title: "Meme Genesis",
    subtitle: "Earliest interpretations appear",
  },
  mutation: {
    title: "Mutation Stage",
    subtitle: "Formats drift, tone bends, jokes fork",
  },
  spread: {
    title: "Spread Simulation",
    subtitle: "Platform remixing amplifies reach",
  },
  final: {
    title: "Final Form",
    subtitle: "Most contagious variant dominates",
  },
};

const stageOrder: MemeStage[] = ["signal", "genesis", "mutation", "spread", "final"];

const genesisTemplates = [
  "{signal}, but posted like breaking news",
  "POV: {signal} appears in every comment section",
  "Nobody asked for {signal}. Everyone reposted it.",
  "when {signal} becomes your whole personality",
  "{signal} speedrun any%",
  "me explaining {signal} with zero context",
  "{signal} if the internet had no moderators",
  "low quality {signal}, high emotional damage",
];

const mutationStyles = [
  "deep fried",
  "wholesome bait",
  "ironic overload",
  "doomer remix",
  "lore-accurate",
  "AI voiceover",
  "chaotic subtitles",
  "minimalist deadpan",
  "hyperpop cut",
  "corporate cringe",
];

const mutationEndings = [
  "and now it has lore",
  "with extra reaction shots",
  "except the punchline keeps mutating",
  "as a fake tutorial",
  "but every frame is compressed",
  "as a fake leaked screenshot",
  "but translated 12 times",
  "inside a voice note transcript",
  "with wrong captions on purpose",
  "except nobody knows the original",
];

const spreadPlatforms = [
  "group chat",
  "short-video feed",
  "forum thread",
  "reaction channel",
  "comment-war zone",
  "meme page",
  "fan wiki",
  "anonymous board",
  "live stream clip",
  "microblog timeline",
];

const spreadFormats = [
  "stitched video",
  "reaction screenshot",
  "caption macro",
  "copypasta chain",
  "duet challenge",
  "tier list template",
  "thread recap",
  "one-panel comic",
  "remix audio",
  "subtitled clip",
];

const tones = [
  "absurd",
  "deadpan",
  "chaotic",
  "cursed",
  "earnest",
  "nihilistic",
  "playful",
  "aggressive",
  "meta",
  "conspiracy-coded",
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRandom(seed: string) {
  let t = hashString(seed) || 0x12345678;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function randomOf<T>(list: T[], random: () => number): T {
  return list[Math.floor(random() * list.length) % list.length];
}

function normalizeSignal(raw: string): string {
  const clean = raw.replace(/\s+/g, " ").trim();
  if (!clean) {
    return "accidental internet prophecy";
  }
  return clean.slice(0, 120);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function jitter(value: number, amount: number, random: () => number): number {
  return value + (random() - 0.5) * amount;
}

function toVirality(value: number): number {
  return clamp(Math.round(value), 1, 100);
}

function createId(prefix: string, random: () => number): string {
  const token = Math.floor(random() * 1e9)
    .toString(36)
    .slice(0, 6);
  return `${prefix}-${Date.now().toString(36)}-${token}`;
}

function buildNode(args: {
  id: string;
  label: string;
  stage: MemeStage;
  format: string;
  tone: string;
  virality: number;
  depth: number;
  x: number;
  y: number;
}): MemeNode {
  return {
    ...args,
    createdAt: Date.now(),
    virality: toVirality(args.virality),
  };
}

function stageForParent(stage: MemeStage): MemeStage {
  switch (stage) {
    case "signal":
      return "genesis";
    case "genesis":
      return "mutation";
    case "mutation":
      return "spread";
    case "spread":
      return "final";
    case "final":
      return "spread";
    default:
      return "mutation";
  }
}

function genesisLabel(signal: string, random: () => number): string {
  const template = randomOf(genesisTemplates, random);
  return template.replaceAll("{signal}", signal);
}

function mutationLabel(base: string, random: () => number): string {
  const style = randomOf(mutationStyles, random);
  const ending = randomOf(mutationEndings, random);
  return `${style} ${base} — ${ending}`;
}

function spreadLabel(base: string, random: () => number): string {
  const platform = randomOf(spreadPlatforms, random);
  const format = randomOf(spreadFormats, random);
  return `${format} version of “${base}” leaks from ${platform}`;
}

function finalLabel(base: string, random: () => number): string {
  const hooks = [
    "this is the one everyone copies",
    "algorithm locks onto this variant",
    "now it outruns the original",
    "this becomes the default reference",
    "all roads lead back to this edit",
  ];
  return `${base} // ${randomOf(hooks, random)}`;
}

function buildLink(source: string, target: string, stage: MemeStage, weight: number): MemeLink {
  return {
    id: `${source}=>${target}`,
    source,
    target,
    stage,
    weight,
  };
}

export function stageRank(stage: MemeStage): number {
  return stageOrder.indexOf(stage);
}

export function generateMemePlan(
  signalInput: string,
  options?: { width?: number; height?: number; timeSeed?: number },
): MemePlan {
  const signal = normalizeSignal(signalInput);
  const width = options?.width ?? 1400;
  const height = options?.height ?? 800;
  const random = createRandom(`${signal}-${options?.timeSeed ?? Date.now()}`);

  const centerX = width / 2;
  const centerY = height / 2;
  const events: RevealEvent[] = [];

  const rootId = createId("signal", random);
  const root = buildNode({
    id: rootId,
    label: signal,
    stage: "signal",
    format: "raw signal",
    tone: "neutral",
    virality: 12 + random() * 12,
    depth: 0,
    x: centerX,
    y: centerY,
  });

  events.push({
    at: 60,
    stage: "signal",
    nodes: [root],
    links: [],
  });

  const genesis: MemeNode[] = [];
  const mutation: MemeNode[] = [];
  const spread: MemeNode[] = [];

  const genesisCount = 3 + Math.floor(random() * 2);
  for (let i = 0; i < genesisCount; i += 1) {
    const angle = (Math.PI * 2 * i) / genesisCount + random() * 0.45;
    const radius = 180 + random() * 90;
    const id = createId("genesis", random);
    const node = buildNode({
      id,
      label: genesisLabel(signal, random),
      stage: "genesis",
      format: "caption sketch",
      tone: randomOf(tones, random),
      virality: 24 + random() * 24,
      depth: 1,
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
    });

    genesis.push(node);

    events.push({
      at: 420 + i * 230,
      stage: "genesis",
      nodes: [node],
      links: [buildLink(rootId, id, "genesis", 38 + random() * 24)],
    });
  }

  let mutationIndex = 0;
  for (const source of genesis) {
    const branchCount = 2 + (random() > 0.74 ? 1 : 0);
    for (let i = 0; i < branchCount; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = 110 + random() * 100;
      const id = createId("mutation", random);
      const node = buildNode({
        id,
        label: mutationLabel(source.label, random),
        stage: "mutation",
        format: randomOf(spreadFormats, random),
        tone: randomOf(tones, random),
        virality: source.virality + 4 + random() * 26,
        depth: 2,
        x: jitter(source.x + Math.cos(angle) * radius, 50, random),
        y: jitter(source.y + Math.sin(angle) * radius, 50, random),
      });

      mutation.push(node);

      events.push({
        at: 1480 + mutationIndex * 170,
        stage: "mutation",
        nodes: [node],
        links: [buildLink(source.id, id, "mutation", 48 + random() * 28)],
      });

      mutationIndex += 1;
    }
  }

  let spreadIndex = 0;
  for (const source of mutation) {
    const branchCount = random() > 0.63 ? 2 : 1;
    for (let i = 0; i < branchCount; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = 100 + random() * 130;
      const id = createId("spread", random);
      const tone = randomOf(tones, random);
      const format = randomOf(spreadFormats, random);
      const platform = randomOf(spreadPlatforms, random);

      const node = buildNode({
        id,
        label: `${spreadLabel(source.label, random)} (${platform})`,
        stage: "spread",
        format,
        tone,
        virality: source.virality + 8 + random() * 24,
        depth: 3,
        x: jitter(source.x + Math.cos(angle) * radius, 70, random),
        y: jitter(source.y + Math.sin(angle) * radius, 70, random),
      });

      spread.push(node);

      events.push({
        at: 2850 + spreadIndex * 120,
        stage: "spread",
        nodes: [node],
        links: [buildLink(source.id, id, "spread", 58 + random() * 30)],
      });

      spreadIndex += 1;
    }
  }

  if (spread.length > 0) {
    const winner = [...spread].sort((a, b) => b.virality - a.virality)[0];
    const finalId = createId("final", random);

    const finalNode = buildNode({
      id: finalId,
      label: finalLabel(winner.label, random),
      stage: "final",
      format: "canonical remix",
      tone: "meta",
      virality: winner.virality + 14 + random() * 20,
      depth: 4,
      x: jitter(centerX, 90, random),
      y: jitter(height * 0.24, 50, random),
    });

    events.push({
      at: 4700,
      stage: "final",
      nodes: [finalNode],
      links: [buildLink(winner.id, finalId, "final", 90 + random() * 10)],
    });
  }

  return {
    signal,
    events: events.sort((a, b) => a.at - b.at),
  };
}

export function generateExpansion(
  parent: MemeNode,
  options?: {
    existingNodeIds?: Set<string>;
    width?: number;
    height?: number;
    timeSeed?: number;
  },
): { stage: MemeStage; nodes: MemeNode[]; links: MemeLink[] } {
  const random = createRandom(`${parent.id}-${parent.label}-${options?.timeSeed ?? Date.now()}`);
  const width = options?.width ?? 1400;
  const height = options?.height ?? 800;
  const existingNodeIds = options?.existingNodeIds ?? new Set<string>();
  const stage = stageForParent(parent.stage);

  const branchCount = stage === "final" ? 1 : 2 + (random() > 0.8 ? 1 : 0);
  const nodes: MemeNode[] = [];
  const links: MemeLink[] = [];

  const labelFactory: Record<MemeStage, (base: string, r: () => number) => string> = {
    signal: (base) => base,
    genesis: genesisLabel,
    mutation: mutationLabel,
    spread: spreadLabel,
    final: finalLabel,
  };

  for (let i = 0; i < branchCount; i += 1) {
    const id = createId(stage, random);
    if (existingNodeIds.has(id)) {
      continue;
    }

    const angle = (Math.PI * 2 * i) / branchCount + random() * 0.6;
    const distance = 90 + random() * 110;

    const format =
      stage === "genesis"
        ? "caption sketch"
        : stage === "mutation"
          ? randomOf(spreadFormats, random)
          : stage === "spread"
            ? `${randomOf(spreadPlatforms, random)} repost`
            : "canonical remix";

    const label = labelFactory[stage](parent.label, random);
    const tone = stage === "final" ? "meta" : randomOf(tones, random);

    const viralityBump =
      stage === "genesis"
        ? 8 + random() * 14
        : stage === "mutation"
          ? 10 + random() * 20
          : stage === "spread"
            ? 10 + random() * 18
            : 16 + random() * 22;

    const node = buildNode({
      id,
      label,
      stage,
      format,
      tone,
      virality: parent.virality + viralityBump,
      depth: parent.depth + 1,
      x: clamp(parent.x + Math.cos(angle) * distance, 60, width - 60),
      y: clamp(parent.y + Math.sin(angle) * distance, 60, height - 60),
    });

    nodes.push(node);
    links.push(buildLink(parent.id, node.id, stage, 50 + random() * 30));
  }

  return {
    stage,
    nodes,
    links,
  };
}

export function clipLabel(label: string, maxLength = 70): string {
  if (label.length <= maxLength) {
    return label;
  }
  return `${label.slice(0, maxLength - 1)}…`;
}
