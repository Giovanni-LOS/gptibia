import type { CodexTabSection, TacticalPreset, Vocation } from "@/types/chat";

export const DEFAULT_WEBHOOK_URL = "https://n8n.incluc0de.com.br/webhook/gptibia-chat";
export const HEALTH_URL = "https://laqjrfeigqoxpycuyhvn.supabase.co/functions/v1/tibiawiki-api/health";

export const VOCATION_OPTIONS: Array<{ value: Vocation; label: string; short: string }> = [
  { value: "", label: "Qualquer vocação", short: "Livre" },
  { value: "Elite Knight", label: "Elite Knight (EK)", short: "EK" },
  { value: "Royal Paladin", label: "Royal Paladin (RP)", short: "RP" },
  { value: "Master Sorcerer", label: "Master Sorcerer (MS)", short: "MS" },
  { value: "Elder Druid", label: "Elder Druid (ED)", short: "ED" },
];

export const ROTATING_PLACEHOLDERS: string[] = [
  "Ex: Qual a fraqueza do Dragon Lord ou o que cai da Annihilator?",
  "Ex: Sou Elite Knight level 200, onde caçar com bom profit hoje?",
  "Ex: Qual o ataque, defesa e slots da Magic Sword?",
  "Ex: Como está o servidor Antica ou Gentebra agora?",
];

export const QUICK_STARTERS: Array<{ label: string; prompt: string; presetId?: string }> = [
  {
    label: "Fraqueza do Dragon Lord",
    prompt: "Qual a fraqueza elemental do Dragon Lord e qual elemento não devo usar de jeito nenhum?",
    presetId: "CT01",
  },
  {
    label: "Atributos da Magic Sword",
    prompt: "Qual o ataque, defesa e peso da Magic Sword?",
    presetId: "CT08",
  },
  {
    label: "Antica agora",
    prompt: "Como está o servidor Antica agora? Quantos jogadores online e qual o tipo de PvP?",
    presetId: "LIVE",
  },
];

export const TACTICAL_PRESETS: TacticalPreset[] = [
  {
    id: "CT10",
    label: "Annihilator e Angry Demon",
    group: "Quests & Caçadas",
    tag: "Quest",
    icon: "skull",
    prompt: "Os demons da Annihilator são diferentes e quais são as recompensas da quest?",
  },
  {
    id: "CT09",
    label: "Demons na Inquisition",
    group: "Quests & Caçadas",
    tag: "Bosses",
    icon: "book",
    prompt: "O que preciso saber antes de enfrentar Demons na Inquisition Quest?",
  },
  {
    id: "CT03",
    label: "Onde caçar agora?",
    group: "Quests & Caçadas",
    tag: "Hunt",
    icon: "compass",
    prompt: "Me recomenda um lugar bom pra caçar agora?",
    preserveRawPrompt: true,
  },
  {
    id: "CT01",
    label: "Fraquezas do Dragon Lord",
    group: "Monstros & Equipamentos",
    tag: "Fogo",
    icon: "flame",
    prompt: "Qual a fraqueza elemental do Dragon Lord e qual elemento não devo usar de jeito nenhum?",
  },
  {
    id: "CT08",
    label: "Atributos da Magic Sword",
    group: "Monstros & Equipamentos",
    tag: "Espada",
    icon: "sword",
    prompt: "Qual o ataque, defesa e peso da Magic Sword?",
  },
  {
    id: "CT06",
    label: "Slayer of Destruction (EK 200)",
    group: "Monstros & Equipamentos",
    tag: "Build",
    icon: "layers",
    prompt: "Sou Elite Knight level 200. A Slayer of Destruction é uma boa arma?",
    preserveRawPrompt: true,
  },
  {
    id: "LIVE",
    label: "Movimento em Antica agora",
    group: "Servidores ao Vivo",
    tag: "Ao vivo",
    icon: "radio",
    prompt: "Como está o servidor Antica agora? Quantos jogadores online e qual o tipo de PvP?",
  },
  {
    id: "PLAYER_LIVE",
    label: "Checar jogador online (Bobeek)",
    group: "Servidores ao Vivo",
    tag: "Char",
    icon: "users",
    prompt: "O personagem Bobeek está online agora? Qual o level, vocação e mundo dele?",
  },
];

export const CODEX_TABS: CodexTabSection[] = [
  {
    id: "quests",
    label: "Quests & Perigos",
    cards: [
      {
        id: "annihilator",
        title: "The Annihilator Quest",
        badge: "Lv 100+",
        metric: "4 jogadores · Angry Demon",
        summary: "Compare o Demon comum com o Angry Demon da sala final e veja os quatro itens do baú.",
        prompt: "Os demons da Annihilator são diferentes e quais são as recompensas da quest?",
        presetId: "CT10",
      },
      {
        id: "inquisition",
        title: "The Inquisition Quest",
        badge: "Em grupo",
        metric: "Seals · Preparação",
        summary: "Requisitos de acesso, proteção contra fogo e táticas para enfrentar os selos com segurança.",
        prompt: "O que preciso saber antes de enfrentar Demons na Inquisition Quest?",
        presetId: "CT09",
      },
      {
        id: "hunt-triage",
        title: "Sugestão de caçada",
        badge: "Sob medida",
        metric: "Solo · Duo · Profit ou XP",
        summary: "Receba indicações de respawn ajustadas ao seu level, vocação e ritmo de caçada.",
        prompt: "Me recomenda um lugar bom pra caçar agora?",
        presetId: "CT03",
        preserveRawPrompt: true,
      },
    ],
  },
  {
    id: "bestiary",
    label: "Bestiário & Fraquezas",
    cards: [
      {
        id: "dragon-lord",
        title: "Dragon Lord",
        badge: "Dragões",
        metric: "1.900 HP · Imune a Fire",
        summary: "Saiba por que Ice e Energy rendem mais e evite perder dano com ataques de fogo.",
        prompt: "Qual a fraqueza elemental do Dragon Lord e qual elemento não devo usar de jeito nenhum?",
        presetId: "CT01",
      },
      {
        id: "demon",
        title: "Demon",
        badge: "Archdemon",
        metric: "8.200 HP · Ice 112%",
        summary: "Detalha multiplicadores de gelo e sagrado, imunidades e os principais loots raros.",
        prompt: "Quais são os pontos de vida, fraquezas elementais e principais loots do Demon?",
      },
      {
        id: "elemental-compare",
        title: "Comparar runas e elementos",
        badge: "Tática",
        metric: "Avalanche · GFB · SD",
        summary: "Escolha a runa certa antes de sair do depot comparando fraquezas entre criaturas.",
        prompt: "Qual a diferença de vulnerabilidade elemental entre Dragon Lord e Demon?",
      },
    ],
  },
  {
    id: "gear",
    label: "Armas & Imbuements",
    cards: [
      {
        id: "magic-sword",
        title: "Magic Sword (SoV)",
        badge: "1 Mão",
        metric: "Atk 48 · Def 35+3 · 42 oz",
        summary: "Consulte atributos exatos de ataque, bônus de defesa, peso e requisitos da recompensa.",
        prompt: "Qual o ataque, defesa e peso da Magic Sword?",
        presetId: "CT08",
      },
      {
        id: "slayer-destruction",
        title: "Slayer of Destruction",
        badge: "EK Lv 200",
        metric: "Atk 52 · Lv 200 · 3 slots",
        summary: "Avaliação direta para Elite Knight com sugestão dos 3 melhores imbuements na sequência.",
        prompt: "Sou Elite Knight level 200. A Slayer of Destruction é uma boa arma?",
        presetId: "CT06",
        preserveRawPrompt: true,
      },
      {
        id: "imbuements-t3",
        title: "Imbuements Tier 3",
        badge: "Poderoso",
        metric: "Crit · Life · Mana Leech",
        summary: "Veja quais encantamentos priorizar em armas físicas e os itens de criatura pedidos.",
        prompt: "Quais são os 3 imbuements Tier 3 mais usados em armas de ataque físico e quais itens pedem?",
      },
    ],
  },
  {
    id: "live",
    label: "Ao Vivo nos Mundos",
    cards: [
      {
        id: "antica-live",
        title: "Servidor Antica",
        badge: "Open PvP",
        metric: "Online agora · Europa",
        summary: "Veja quantos jogadores estão conectados no momento, regras de combate e atividade.",
        prompt: "Como está o servidor Antica agora? Quantos jogadores online e qual o tipo de PvP?",
        presetId: "LIVE",
      },
      {
        id: "worlds-online",
        title: "Mundos sul-americanos",
        badge: "Brasil",
        metric: "Gentebra · Belobra",
        summary: "Compare mundos brasileiros ativos neste instante com população conectada e tipo de servidor.",
        prompt: "Como estão os servidores brasileiros Gentebra e Belobra agora?",
      },
      {
        id: "player-lookup",
        title: "Consultar personagem",
        badge: "Jogador",
        metric: "Level · Vocação · Guild",
        summary: "Verifique em segundos se um jogador está online, seu mundo, cidade e informações públicas.",
        prompt: "O personagem Bobeek está online agora? Qual o level, vocação e mundo dele?",
      },
    ],
  },
];
