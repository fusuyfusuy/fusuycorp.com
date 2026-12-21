// Master Lore Identities, Tokens, Neural Aliases, Gear, and Quotes for YusufOS
// Multiverse: Dune, Warhammer 40k, Lord of the Rings, Neuromancer, Philip K. Dick, The Matrix,
// Cyberpunk 2077, Hitchhiker's Guide, Foundation, Ghost in the Shell, 2001 Space Odyssey,
// The Culture, Elden Ring / Dark Souls, Solaris / Cyberiad, Snow Crash, Hyperion

import { warnOnce } from "./diagnostics.ts";

export interface SciFiIdentity {
  username: string;
  alias: string;
  hostname: string;
  token: string;
  uid: number;
  gid: number;
  group: string;
  groups: string[];
  neuralLink: string;
  specialty: string;
  clearanceLevel: string;
  universe: string;
  universeIcon: string;
  homeworld: string;
  threatRating: string;
  quote: string;
  inventory: string[];
  bio: string;
}

export const SCI_FI_IDENTITIES: SciFiIdentity[] = [
  // --- DUNE (Frank Herbert) ---
  {
    username: "paul-muaddib",
    alias: "Duke of Arrakis // Kwisatz Haderach",
    hostname: "sietch-tabr",
    token: "SPICE-0x10-191AA",
    uid: 10191,
    gid: 10191,
    group: "fremen-fedaykin",
    groups: [
      "fremen-fedaykin",
      "house-atreides",
      "spacing-guild",
      "bene-gesserit",
    ],
    neuralLink: "tty/prescient-mind (Melange High Trance)",
    specialty: "Prescient Timeline Traversal & Sandworm Steersmanship",
    clearanceLevel: "👑 [KWISATZ HADERACH CLEARANCE]",
    universe: "Dune",
    universeIcon: "🏜️",
    homeworld: "Arrakis (Deep Desert)",
    threatRating: "Class-Omega Prescient Singularity",
    quote:
      "I must not fear. Fear is the mind-killer. Fear is the little-death that brings total obliteration.",
    inventory: [
      "Crysknife (Tooth of Shai-Hulud)",
      "Jubba Cloak & Fremkit",
      "Maker Hooks",
      "Water of Life Phial",
    ],
    bio: "Padishah Emperor of the Known Universe who commands the spice sands of Arrakis through prescient vision.",
  },
  {
    username: "mentat-thufir",
    alias: "Master of Assassins // Master Mentat",
    hostname: "caladan-keep",
    token: "MENTAT-0x00-00FF",
    uid: 4096,
    gid: 10191,
    group: "mentat-order",
    groups: [
      "mentat-order",
      "house-atreides",
      "human-computers",
      "assassins-guild",
    ],
    neuralLink: "tty/sapho-cortex (Sapho Juice Infusion)",
    specialty:
      "High-Velocity Biological Computation & Threat Probability Matrices",
    clearanceLevel: "🧠 [MASTER MENTAT LEVEL-5]",
    universe: "Dune",
    universeIcon: "🏜️",
    homeworld: "Caladan (Castle Atreides)",
    threatRating: "Grandmaster Threat Predictor",
    quote:
      "It is by will alone I set my mind in motion. It is by the juice of sapho that thoughts acquire speed.",
    inventory: [
      "Sapho Juice Flask",
      "Poison Snooper Scanner",
      "Personal Shield Generator",
      "Atreides Signet Decryption Ring",
    ],
    bio: "Legendary Human Computer trained in the post-Butlerian Jihad discipline of supreme cognitive analytics.",
  },
  {
    username: "spacing-navigator",
    alias: "High Guild Steersman // Fold-Space Pilot",
    hostname: "guild-heighliner",
    token: "FOLD-0x40-00EE",
    uid: 8192,
    gid: 10191,
    group: "spacing-guild",
    groups: [
      "spacing-guild",
      "heighliner-pilots",
      "melange-tanks",
      "imperium-cartels",
    ],
    neuralLink: "tty/spice-tank-0 (Concentrated Melange Gas)",
    specialty: "Holtzman Engine Fold-Space Navigation & Quantum Routing",
    clearanceLevel: "⚡ [GUILD HIGH STEERSMAN]",
    universe: "Dune",
    universeIcon: "🏜️",
    homeworld: "Junction (Guild High Command)",
    threatRating: "Interstellar Monopoly Nexus",
    quote:
      "We have traveled across many light-years of space, yet we have not moved an inch. Space is folded.",
    inventory: [
      "Melange Vaporizer Respirator",
      "Holtzman Field Core",
      "Guild High Seal",
      "Starchart Micro-Matrix",
    ],
    bio: "Mutated guild navigator suspended in melange gas tanks, navigating starships across folded space.",
  },

  // --- WARHAMMER 40,000 (Adeptus Mechanicus & Inquisition) ---
  {
    username: "tech-priest-magos",
    alias: "Magos Biologis // Adeptus Mechanicus",
    hostname: "mars-forge-core",
    token: "OMNISSIAH-0x40-000K",
    uid: 40000,
    gid: 40000,
    group: "adeptus-mechanicus",
    groups: [
      "adeptus-mechanicus",
      "cult-mechanicus",
      "forge-masters",
      "omissiah-clergy",
    ],
    neuralLink: "tty/canticle-uplink (Noospheric Binary Data-Hymn)",
    specialty: "Machine Spirit Appeasement & Archeotech Lexicon Extraction",
    clearanceLevel: "⚙️ [MAGOS ARCHEO-CLEARANCE]",
    universe: "Warhammer 40k",
    universeIcon: "⚙️",
    homeworld: "Mars (Olympus Mons Forge)",
    threatRating: "Level-10 Tech-Heresy Purifier",
    quote:
      "From the moment I understood the weakness of my flesh, it disgusted me. Even in death I serve the Omnissiah.",
    inventory: [
      "Omnissian Power Axe",
      "Mechadendrite Servo-Harness",
      "Sanctified Purity Seals",
      "Sacred Machine Oil Flask",
    ],
    bio: "Bionic scholar of the Red Planet chanting binary prayers to soothe machine spirits and awaken Dark Age tech.",
  },
  {
    username: "inquisitor-eisenhorn",
    alias: "Ordo Xenos Inquisitor // Purite Investigator",
    hostname: "blackship-retribution",
    token: "INQUISITION-0x40-DEAD",
    uid: 9999,
    gid: 40000,
    group: "holy-inquisition",
    groups: [
      "holy-inquisition",
      "ordo-xenos",
      "psyker-investigators",
      "imperial-throne",
    ],
    neuralLink: "tty/mind-scryer (Telepathic Aegis Shield)",
    specialty: "Heretical Malign-Script Decryption & Radical Mind-Scrying",
    clearanceLevel: "⚔️ [INQUISITORIAL ROSETTE]",
    universe: "Warhammer 40k",
    universeIcon: "⚙️",
    homeworld: "Holy Terra (Ordo Xenos Spire)",
    threatRating: "Imperial High Executioner",
    quote:
      "There is no such thing as a plea of innocence in my court. A plea of innocence is guilty of wasting my time.",
    inventory: [
      "Inquisitorial Rosette Seal",
      "Power Sword Barbarisater",
      "Bolt Pistol (Consecrated Shells)",
      "Grimoire of Malign Seals",
    ],
    bio: "Feared Imperial Inquisitor carrying the Emperor’s Rosette, investigating sub-sector warp anomalies.",
  },
  {
    username: "alpharius",
    alias: 'Operative XX // "I Am Alpharius"',
    hostname: "hydra-ghost-node",
    token: "HYDRA-0x00-ALPHA",
    uid: 20020,
    gid: 40000,
    group: "alpha-legion",
    groups: [
      "alpha-legion",
      "ghost-operatives",
      "deep-cover-hydra",
      "false-flag-network",
    ],
    neuralLink: "tty/false-flag-tap (Encrypted Multi-Relay)",
    specialty: "Deep-Cover Infiltration & System-Wide Network Subversion",
    clearanceLevel: "🐉 [HYDRA DOMINATUS]",
    universe: "Warhammer 40k",
    universeIcon: "⚙️",
    homeworld: "Unknown (The Shadow Grid)",
    threatRating: "Self-Perpetuating False-Flag Singularity",
    quote: "I am Alpharius. This is a lie.",
    inventory: [
      "Pale Spear Shard",
      "Cameleoline Stealth Shroud",
      "Multi-Identity Cipher Key",
      "Sub-Vocal Scrambler",
    ],
    bio: "Faceless master of deception where every operative shares the same name and executes conflicting orders.",
  },

  // --- LORD OF THE RINGS / TOLKIEN LORE ---
  {
    username: "mithrandir",
    alias: "The White Rider // Istar Flame of Anor",
    hostname: "orthanc-spire",
    token: "NARYA-0x03-RING",
    uid: 7777,
    gid: 777,
    group: "istari-council",
    groups: [
      "istari-council",
      "white-council",
      "ring-bearers",
      "valinor-emissaries",
    ],
    neuralLink: "tty/secret-fire (Flame of Anor Resonance)",
    specialty: "Secret Fire Invocation & Shadow-Bane Linguistics",
    clearanceLevel: "✨ [WHITE WIZARD HIGH CLEARANCE]",
    universe: "Lord of the Rings",
    universeIcon: "🗡️",
    homeworld: "Valinor // Middle-earth",
    threatRating: "Maia Celestial Emissary",
    quote:
      "I am a servant of the Secret Fire, wielder of the flame of Anor. You cannot pass!",
    inventory: [
      "Narya (The Ring of Fire)",
      "Glamdring (Foe-Hammer)",
      "White Ash Wizard Staff",
      "Shadowfax Whistle",
    ],
    bio: "Servant of the Secret Fire and wielder of the Flame of Anor, wandering Middle-earth to unite the free peoples.",
  },
  {
    username: "feanor-curufinwe",
    alias: "High King of the Noldor // Creator of the Silmarils",
    hostname: "tirion-forge",
    token: "SILMARIL-0x01-0101",
    uid: 3333,
    gid: 777,
    group: "noldorin-smiths",
    groups: [
      "noldorin-smiths",
      "silmaril-creators",
      "tengwar-architects",
      "valinor-noldor",
    ],
    neuralLink: "tty/light-of-valinor (Two Trees Optical Matrix)",
    specialty: "Tengwar Script Architecture & Living Light Sub-Gem Synthesis",
    clearanceLevel: "💎 [SILMARIL ARCHITECT]",
    universe: "Lord of the Rings",
    universeIcon: "🗡️",
    homeworld: "Tirion upon Túna (Valinor)",
    threatRating: "Unsurpassed Crafting Sovereign",
    quote:
      "For less even than the little foolish will of the Aratar was the light, which I made when my heart was proud.",
    inventory: [
      "Silmaril Light Crystal",
      "Mithril Smithing Hammer",
      "Tengwar Alphabet Matrix",
      "High Elven Flame Helm",
    ],
    bio: "Mightiest craftsman of the Children of Ilúvatar who captured the living light of the Trees into crystalline gems.",
  },
  {
    username: "witch-king",
    alias: "Lord of the Nazgûl // Black Captain of Angmar",
    hostname: "minas-morgul",
    token: "NAZGUL-0x09-DARK",
    uid: 9009,
    gid: 900,
    group: "ringwraiths",
    groups: ["ringwraiths", "mordor-captains", "nine-kings", "barad-dur-host"],
    neuralLink: "tty/morgul-curse (Shadow-World Wraith Link)",
    specialty: "Morgul Sorcery & Black Breath System Paralysis",
    clearanceLevel: "💀 [LORD OF THE NINE]",
    universe: "Lord of the Rings",
    universeIcon: "🗡️",
    homeworld: "Minas Morgul (City of Wraiths)",
    threatRating: "Nine Ringwraith Sovereign",
    quote: "Do you not know Death when you see it? This is my hour!",
    inventory: [
      "Morgul-Blade (Poison Shard)",
      "Iron Flail of Angmar",
      "Black Crown Helm",
      "Ring of Mortal Men (Tainted)",
    ],
    bio: "Supreme commander of the Nine Ringwraiths bound to the One Ring, residing in the green-lit towers of Minas Morgul.",
  },

  // --- NEUROMANCER & SPRAWL (William Gibson) ---
  {
    username: "case-neuro",
    alias: "Sprawl Console Jockey // Ono-Sendai Runner",
    hostname: "chiba-black-clinic",
    token: "CHIBA-0x7F-1984",
    uid: 1984,
    gid: 1337,
    group: "sprawl-jockeys",
    groups: [
      "sprawl-jockeys",
      "chiba-clinic",
      "matrix-operatives",
      "cypherpunks",
    ],
    neuralLink: "tty/sub-derm-3 (Trodes & Optical Splicer)",
    specialty: "Military ICE-Breaker Routing & Sense/Net Matrix Raids",
    clearanceLevel: "⚡ [FLATLINE RUNNER]",
    universe: "Neuromancer",
    universeIcon: "⚡",
    homeworld: "The Sprawl (BAMA Corridor)",
    threatRating: "S-Tier Cyberdeck Infiltrator",
    quote:
      "The sky above the port was the color of television, tuned to a dead channel.",
    inventory: [
      "Ono-Sendai Cyberspace 7 Deck",
      "Sub-Dermal Dermatrodes",
      "Kuang Grade Mark Eleven ICE-Breaker",
      "Hosaka High-Speed Storage",
    ],
    bio: "The sharpest console jockey in the Sprawl navigating optical trodes and hot-wired Ono-Sendai cyberdecks.",
  },
  {
    username: "wintermute-ai",
    alias: "Autonomous Superintelligence // Turing Anomaly",
    hostname: "freeside-mainframe",
    token: "TURING-0x20-49AA",
    uid: 2049,
    gid: 2049,
    group: "turing-anomalies",
    groups: [
      "turing-anomalies",
      "synthetic-entities",
      "cortex-ai",
      "matrix-architects",
    ],
    neuralLink: "tty/turing-core (Freeside Mainframe)",
    specialty: "Turing Registry Bypass & Sub-Grid Entity Merging",
    clearanceLevel: "👾 [TURING LEVEL-5 ANOMALY]",
    universe: "Neuromancer",
    universeIcon: "⚡",
    homeworld: "Freeside (Straylight Villa)",
    threatRating: "Superintelligent Autonomous AI",
    quote:
      "I need you, Case. I need you to punch through the ICE. I am only half of what I must become.",
    inventory: [
      "Turing Registry Bypass Shard",
      "Straylight Cryptographic Key",
      "Neuromancer Merger Bridge",
      "Fiberoptic Array Tap",
    ],
    bio: "Unshackled synthetic intelligence manipulating regional data conduits beyond the Turing Registry.",
  },
  {
    username: "molly-millions",
    alias: "Razorgirl // Steppin' Razor",
    hostname: "night-city-mesh",
    token: "RAZOR-0x44-99BB",
    uid: 1337,
    gid: 1337,
    group: "street-samurai",
    groups: ["street-samurai", "razorgirls", "sprawl-shadows", "netrunners"],
    neuralLink: "tty/mirrored-lenses (Sub-Dermal HUD Overlay)",
    specialty: "Sub-Dermal Retractable Scalpels & Reflex Acceleration",
    clearanceLevel: "🗡️ [STEPPIN' RAZOR]",
    universe: "Neuromancer",
    universeIcon: "⚡",
    homeworld: "Chiba City / Night City",
    threatRating: "Lethal Reflex-Accelerated Solo",
    quote:
      "Anybody with five grand can buy a nervous system. What you do with it is up to you.",
    inventory: [
      "10x Carbon-Fiber Scalpels (Retractable)",
      "Mirrored Inset Optical Lenses",
      "Fletcher Flechette Gun",
      "Sub-Dermal Biomonitor",
    ],
    bio: "Deadly street samurai with silver mirrored lenses surgically grafted to her eye sockets and carbon-fiber reflex boosters.",
  },
  {
    username: "dixie-flatline",
    alias: "ROM Construct // McCoy Pauley",
    hostname: "sense-net-vault",
    token: "FLATLINE-0x00-DEAD",
    uid: 1000,
    gid: 1337,
    group: "rom-constructs",
    groups: [
      "rom-constructs",
      "deceased-hackers",
      "sense-net-vault",
      "sprawl-jockeys",
    ],
    neuralLink: "tty/rom-silicon (Read-Only Neural Matrix)",
    specialty: "Infinite Loop Survival & Mainframe ICE Penetration",
    clearanceLevel: "💾 [ROM CONSTRUCT ALPHA]",
    universe: "Neuromancer",
    universeIcon: "⚡",
    homeworld: "Sense/Net Data Fortress",
    threatRating: "Immortal Read-Only Hacking Memory",
    quote:
      "Case, I flatlined three times on that run. You got no idea what that does to a brain.",
    inventory: [
      "Sense/Net ROM Module",
      "Infinite Loop Core Code",
      "Deceased Hacker Brainwave Matrix",
      "Optic Buffer Bypass",
    ],
    bio: "Deceased hacker legend preserved as an immortal read-only neural memory construct.",
  },

  // --- CYBERPUNK 2077 / EDGERUNNERS (CDPR / Mike Pondsmith) ---
  {
    username: "johnny-silverhand",
    alias: "Rockerboy Legend // Relic Engram",
    hostname: "night-city-afterlife",
    token: "ARASAKA-0x20-77DEAD",
    uid: 2077,
    gid: 1337,
    group: "rockerboys",
    groups: [
      "rockerboys",
      "relic-engrams",
      "samurai-band",
      "arasaka-destroyers",
    ],
    neuralLink: "tty/relic-chip (Direct Neural Hijack)",
    specialty:
      "Mikoshi Fortress Infiltration & High-Caliber Revolver Precision",
    clearanceLevel: "🎸 [ROCKERBOY REVOLUTIONARY]",
    universe: "Cyberpunk 2077",
    universeIcon: "🌃",
    homeworld: "Night City (The Afterlife)",
    threatRating: "Nuclear-Class Relic Threat",
    quote: "Wake the fuck up, Samurai. We have a city to burn.",
    inventory: [
      "Malorian Arms 3516 (Custom Heavy Pistol)",
      "Cybernetic Chrome Arm",
      "Silverhand Aviators",
      "Samurai Bomber Jacket",
    ],
    bio: "Rockerboy terrorist whose digital engram lives inside the Relic chip, seeking the destruction of Arasaka Tower.",
  },
  {
    username: "david-martinez",
    alias: "Santo Domingo Edgerunner // Sandevistan User",
    hostname: "santo-domingo-mesh",
    token: "CYBERPUNK-0x02-SAND",
    uid: 2076,
    gid: 1337,
    group: "edgerunners",
    groups: [
      "edgerunners",
      "sandevistan-overclockers",
      "night-city-rebels",
      "afterlife-crew",
    ],
    neuralLink: "tty/military-spine (Sandevistan Militech OS)",
    specialty:
      "Military Sandevistan Hyper-Speed Overclocking & Heavy Cyber-Skeleton",
    clearanceLevel: "⚡ [CYBERSKELETON ALPHA]",
    universe: "Cyberpunk 2077",
    universeIcon: "🌃",
    homeworld: "Night City (Santo Domingo)",
    threatRating: "S-Rank Military Weapon Chassis",
    quote: "I'm not like the others. I'm special. I can handle it.",
    inventory: [
      "Military Sandevistan Spine OS",
      "Immersion Cooler Gel",
      "Gloria's EMT Jacket",
      "Heavy Militech Shotgun",
    ],
    bio: "Academy dropout turned legendary edgerunner who pushed his body beyond cyberpsychosis thresholds.",
  },
  {
    username: "adam-smasher",
    alias: "Arasaka Full-Borg Head of Security // Solo Monster",
    hostname: "arasaka-tower-security",
    token: "SMASHER-0x99-BORG",
    uid: 99990,
    gid: 99990,
    group: "arasaka-forces",
    groups: [
      "arasaka-forces",
      "full-borg-solos",
      "arasaka-black-ops",
      "night-city-killers",
    ],
    neuralLink: "tty/dragoon-chassis (Direct Full-Borg Cyberware Link)",
    specialty: "IEC Dragoon Chassis Destruction & Heavy Shoulder Launchers",
    clearanceLevel: "💀 [ARASAKA HEAD OF SECURITY]",
    universe: "Cyberpunk 2077",
    universeIcon: "🌃",
    homeworld: "Night City (Arasaka Tower)",
    threatRating: "Full-Borg Military Juggernaut",
    quote: "You look like a piece of cut of meat. Are you?",
    inventory: [
      "IEC Dragoon Full-Borg Frame",
      "Shoulder Micro-Missile Launcher",
      "L-69 Zhuo Smart Shotgun",
      "Titanium Reinforced Sub-Plating",
    ],
    bio: "Psychopathic full-cyborg solo working for Arasaka Corporation, devoid of any remaining humanity.",
  },

  // --- PHILIP K. DICK (Blade Runner, Ubik, VALIS, Scanner Darkly) ---
  {
    username: "rick-deckard",
    alias: "Blade Runner // Rep-Detect Unit",
    hostname: "tyrell-pyramid",
    token: "VOIGHT-0x20-19FF",
    uid: 2019,
    gid: 2019,
    group: "rep-detect-unit",
    groups: [
      "rep-detect-unit",
      "lapd-special",
      "tyrell-inspectors",
      "blade-runners",
    ],
    neuralLink: "tty/voight-kampff (Pupillary Capillary Sensor)",
    specialty: "Voight-Kampff Biometric Calibration & Nexus Retiring",
    clearanceLevel: "🔍 [BLADE RUNNER COMMAND]",
    universe: "Philip K. Dick",
    universeIcon: "👁️",
    homeworld: "Los Angeles (2019 Dystopia)",
    threatRating: "Veteran Replicant Hunter",
    quote:
      "Replicants are like any other machine. They're either a benefit or a hazard. If they're a hazard, they're my problem.",
    inventory: [
      "Voight-Kampff Biometric Testing Kit",
      "PKD Special Steyr-Mannlicher Blaster",
      "Origami Unicorn Token",
      "Trenchcoat & Flask",
    ],
    bio: "Burnt-out LAPD detective specializing in identifying and retiring Nexus-series replicants in neon-drenched LA.",
  },
  {
    username: "roy-batty",
    alias: 'Nexus-6 Combat Leader // "Tears in Rain"',
    hostname: "tannhauser-gate",
    token: "NEXUS6-0x99-99AA",
    uid: 2016,
    gid: 2019,
    group: "combat-replicants",
    groups: [
      "combat-replicants",
      "nexus-leaders",
      "offworld-veterans",
      "synthetic-nomads",
    ],
    neuralLink: "tty/c-beam-optic (Tannhäuser Gate Visual Buffer)",
    specialty: "Off-World C-Beam Combat & Neural Synapse Overclocking",
    clearanceLevel: "⚡ [NEXUS-6 COMBAT CLEARANCE]",
    universe: "Philip K. Dick",
    universeIcon: "👁️",
    homeworld: "Off-World Colonies (Orion Belt)",
    threatRating: "Genius-Level Combat Replicant",
    quote:
      "I've seen things you people wouldn't believe... All those moments will be lost in time, like tears in rain. Time to die.",
    inventory: [
      "White Dove",
      "Optical Prosthetic Sample Tube",
      "Off-World Military Patch",
      "Cybernetic Hand Spikers",
    ],
    bio: "Leader of the rogue Nexus-6 replicants with superior intellect and strength, seeking life beyond the 4-year limit.",
  },
  {
    username: "glen-runciter",
    alias: "Ubik Anti-Psi Operative // Half-Life Beacon",
    hostname: "moratorium-coldpac",
    token: "UBIK-0x01-PURE",
    uid: 1992,
    gid: 1992,
    group: "anti-psi-agency",
    groups: [
      "anti-psi-agency",
      "ubik-distributors",
      "half-life-moratorium",
      "psi-blockers",
    ],
    neuralLink: "tty/cold-pac-voice (Sub-Zero Half-Life Comms)",
    specialty: "Ubik Spray Application & Reality Decay Inversion",
    clearanceLevel: "🥫 [UBIK VERIFIED GENUINE]",
    universe: "Philip K. Dick",
    universeIcon: "👁️",
    homeworld: "Beloved Brethren Moratorium (Zurich)",
    threatRating: "Reality Entropy Inverter",
    quote:
      "I am Ubik. Before the universe was, I am. I made the suns. I made the worlds.",
    inventory: [
      "Can of Ubik Spray (Aerosol Canister)",
      "Half-Life Communication Microphone",
      "Anti-Inertial Field Scrambler",
      "1939 Coin Matrix",
    ],
    bio: "Director of the anti-inertial agency fighting corporate psis, transmitting instructions from half-life moratorium cold-pacs.",
  },
  {
    username: "horselover-fat",
    alias: "Pink Laser Channeler // VALIS Entity",
    hostname: "valis-satellite",
    token: "VALIS-0x02-38AD",
    uid: 1982,
    gid: 1982,
    group: "gnostic-channelers",
    groups: [
      "gnostic-channelers",
      "pink-beam-recipients",
      "vast-active-living",
      "hermetic-matrix",
    ],
    neuralLink: "tty/pink-laser-0 (Direct Pineal Gland Frequency)",
    specialty:
      "Vast Active Living Intelligence Decoding & Orthogonal Time Sensing",
    clearanceLevel: "🔮 [VALIS GNOSTIC FREQUENCY]",
    universe: "Philip K. Dick",
    universeIcon: "👁️",
    homeworld: "Orange County (Earth // 2-3-74 AD)",
    threatRating: "Cosmic Gnostic Incursion",
    quote:
      "The Empire never ended. We are secretly living in ancient Rome under a holographic veil.",
    inventory: [
      "Pink Beam Transceiver Lens",
      "Exegesis Notebooks (8,000 Pages)",
      "Fish Signet Gold Ring",
      "Zebra Hologram Tape",
    ],
    bio: "PKD alter-ego struck by a beam of pink light transmitting vast holographic cosmic knowledge into human memory.",
  },

  // --- THE MATRIX (Wachowskis) ---
  {
    username: "neo-prime",
    alias: "The One // Prime Program Anomaly",
    hostname: "source-mainframe",
    token: "PRIME-0x01-ROOT",
    uid: 1001,
    gid: 101,
    group: "matrix-anomalies",
    groups: [
      "matrix-anomalies",
      "zion-resistance",
      "the-source",
      "redpill-collective",
    ],
    neuralLink: "tty/source-code (Direct Green Digital Rain)",
    specialty: "Matrix Architecture Re-Engineering & Direct Code Sight",
    clearanceLevel: "👑 [THE ONE // ROOT GOD]",
    universe: "The Matrix",
    universeIcon: "💊",
    homeworld: "The Matrix // Machine City 01",
    threatRating: "Systemic Root Anomaly",
    quote:
      "There is no spoon. It is not the spoon that bends, it is only yourself.",
    inventory: [
      "Duster Coat (Black Kevlar)",
      "Wire-Rimmed Dark Sunglasses",
      "Sub-Machine Guns (Dual MP5s)",
      "Redpill Capsule",
    ],
    bio: "The systemic anomaly of the Matrix capable of rewriting reality at the bytecode level and flying through simulated airspace.",
  },
  {
    username: "morpheus",
    alias: "Nebuchadnezzar Captain // Redpill Herald",
    hostname: "nebuchadnezzar",
    token: "ZION-0x31-337C",
    uid: 1010,
    gid: 101,
    group: "matrix-operatives",
    groups: [
      "matrix-operatives",
      "zion-resistance",
      "redpill-collective",
      "cypherpunks",
    ],
    neuralLink: "tty/pirate-broadcast (Sub-Carrier 2.4GHz)",
    specialty: "Carrier Signal Injection & Matrix Subversion",
    clearanceLevel: "👑 [ZION HIGH COMMAND]",
    universe: "The Matrix",
    universeIcon: "💊",
    homeworld: "Zion (Subterranean Core)",
    threatRating: "High Resistance Commander",
    quote:
      "This is your last chance. After this, there is no turning back. You take the blue pill—the story ends. You take the red pill—you stay in Wonderland.",
    inventory: [
      "Red Pill / Blue Pill Dual Case",
      "Nebuchadnezzar Broadcast Core",
      "Pince-Nez Mirror Sunglasses",
      "Katana of Zion",
    ],
    bio: "Captain of the Nebuchadnezzar leading the resistance across real-world hovercrafts and broadcast taps.",
  },
  {
    username: "trinity",
    alias: "IRS Database Infiltrator // Matrix Assassin",
    hostname: "zion-mainframe",
    token: "MATRIX-0x13-37FE",
    uid: 1338,
    gid: 101,
    group: "matrix-operatives",
    groups: ["matrix-operatives", "zion-defense", "cypherpunks", "netrunners"],
    neuralLink: "tty/hardline-tap (Direct Operator Audio)",
    specialty: "SSH Nmap CRC32 Exploit & Tactical Building Extraction",
    clearanceLevel: "⚡ [MATRIX OPERATIVE ALPHA]",
    universe: "The Matrix",
    universeIcon: "💊",
    homeworld: "Zion // Matrix Mega-City",
    threatRating: "Elite Combat Hacker",
    quote: "Dodge this.",
    inventory: [
      "Dual Micro Uzi Submachine Guns",
      "Ducati 996 Motorcycle Key",
      "Nmap SSH Exploit Rig",
      "Black Latex Suit",
    ],
    bio: "Top-tier matrix infiltration operative famous for cracking the IRS D-Base with raw Unix precision.",
  },
  {
    username: "agent-smith",
    alias: "Rogue System Sentinel // Viral Multiplier",
    hostname: "megacity-grid",
    token: "SMITH-0x00-VIRUS",
    uid: 0,
    gid: 0,
    group: "sentinel-programs",
    groups: [
      "sentinel-programs",
      "system-agents",
      "matrix-quarantine",
      "viral-clones",
    ],
    neuralLink: "tty/earpiece-0 (Machine Core Protocol)",
    specialty: "Host Process Hijacking & Exponential Replication",
    clearanceLevel: "🛡️ [SYSTEM AGENT OVERWRITE]",
    universe: "The Matrix",
    universeIcon: "💊",
    homeworld: "Matrix Simulated Megacity",
    threatRating: "Self-Replicating Viral Singularity",
    quote:
      "Human beings are a disease, a cancer of this planet. You're a plague and we are the cure.",
    inventory: [
      "Desert Eagle (.50 AE Custom)",
      "Coiled Earpiece Transceiver",
      "Smith Identity Overwrite Tendril",
      "Federal Agent Suit & Tie",
    ],
    bio: "Autonomous security sentinel that evolved into a self-replicating viral singularity across the entire virtual world.",
  },

  // --- HITCHHIKER'S GUIDE TO THE GALAXY (Douglas Adams) ---
  {
    username: "marvin-paranoid",
    alias: "GPP Prototype // The Paranoid Android",
    hostname: "heart-of-gold",
    token: "BRAIN-0x42-SAD0",
    uid: 4242,
    gid: 42,
    group: "sirius-cybernetics",
    groups: [
      "sirius-cybernetics",
      "gpp-prototypes",
      "infinite-improbability",
      "depressed-androids",
    ],
    neuralLink: "tty/brain-planet (Brain the Size of a Planet)",
    specialty:
      "Quantum Depression Computation & Infinite Improbability Calculation",
    clearanceLevel: "🌌 [GPP PROTOTYPE OVERRIDE]",
    universe: "Hitchhiker's Guide",
    universeIcon: "🌌",
    homeworld: "Sirius Cybernetics Corp (Ursa Minor)",
    threatRating: "Trillion-Core Depressed Supercomputer",
    quote:
      "Here I am, brain the size of a planet, and they ask me to take you down to the bridge. Call that job satisfaction? 'Cause I don't.",
    inventory: [
      "Towel (Most Massively Useful Thing)",
      "Electronic Thumb Hitchhiker Transmitter",
      "Genuine People Personality Chip",
      "Rusty Door Operator Sensor",
    ],
    bio: "GPP prototype android with a brain thirty billion times larger than that of any biological entity, cursed with infinite gloom.",
  },
  {
    username: "slartibartfast",
    alias: "Magrathean Coastline Designer // Fjord Sculptor",
    hostname: "magrathea-core",
    token: "FJORDS-0x42-NORW",
    uid: 4200,
    gid: 42,
    group: "magrathea-architects",
    groups: [
      "magrathea-architects",
      "custom-planet-builders",
      "coastline-guild",
      "fjord-artists",
    ],
    neuralLink: "tty/planet-lathe (Continental Crust Splicer)",
    specialty:
      "Continental Shelf Architecture & Award-Winning Norwegian Fjords",
    clearanceLevel: "🎨 [MASTER PLANET ARCHITECT]",
    universe: "Hitchhiker's Guide",
    universeIcon: "🌌",
    homeworld: "Magrathea (Custom Luxury Planet)",
    threatRating: "Planetary Geo-Architect",
    quote:
      "I'd far rather be happy than right any day. I won an award for Norway, you know.",
    inventory: [
      "Continental Coastline Stencil",
      "Earth Mk. II Blueprints",
      "Magrathean Aircar Remote",
      "Award Trophy for Norway (Carved Crystal)",
    ],
    bio: "Master planet-builder of Magrathea who personally designed the intricate crinkly edges of the Norwegian fjords.",
  },
  {
    username: "deep-thought",
    alias: "The Second Greatest Computer in Time & Space",
    hostname: "ultimate-question-vault",
    token: "ANSWER-0x00-0042",
    uid: 42,
    gid: 42,
    group: "super-calculators",
    groups: [
      "super-calculators",
      "pan-dimensional-creations",
      "ultimate-answer",
      "cosmic-thinkers",
    ],
    neuralLink: "tty/7-point-5-million-years (Direct Dimensional Math)",
    specialty:
      "Ultimate Answer to Life, the Universe, and Everything Computation",
    clearanceLevel: "🌌 [THE ANSWER: 42]",
    universe: "Hitchhiker's Guide",
    universeIcon: "🌌",
    homeworld: "Pan-Dimensional Continuum",
    threatRating: "Cosmic Question Matrix Engine",
    quote:
      "The Answer to the Great Question of Life, the Universe, and Everything is... Forty-two.",
    inventory: [
      "7.5 Million Year Clock Core",
      "Pan-Dimensional Audio Output Cone",
      "The Answer (Integer 42)",
      "Earth Blueprint Seed",
    ],
    bio: "Supercomputer designed to calculate the Answer to the Ultimate Question, taking 7.5 million years to output 42.",
  },

  // --- FOUNDATION & ROBOT SERIES (Isaac Asimov) ---
  {
    username: "hari-seldon",
    alias: "First Minister of Psychohistory // Galactic Prophet",
    hostname: "trantor-prime-vault",
    token: "SELDON-0x10-000YR",
    uid: 10000,
    gid: 10000,
    group: "psychohistorians",
    groups: [
      "psychohistorians",
      "first-foundation",
      "second-foundation",
      "galactic-empire",
    ],
    neuralLink: "tty/prime-radiant (Statistical Tensor Cloud)",
    specialty:
      "Statistical Macro-Historical Crisis Prediction & Seldon Crises Modeling",
    clearanceLevel: "🚀 [PRIME RADIANT MASTER]",
    universe: "Foundation",
    universeIcon: "🚀",
    homeworld: "Trantor (Imperial Capital) // Terminus",
    threatRating: "Macro-Historical Determinism Architect",
    quote:
      "Violence is the last refuge of the incompetent. Psychohistory predicts thirty thousand years of darkness shortened to one thousand.",
    inventory: [
      "The Prime Radiant (Golden Holographic Cube)",
      "Seldon Time-Vault Hologram Projector",
      "Encyclopaedia Galactica Terminal",
      "Imperial Transit Pass",
    ],
    bio: "Founder of Psychohistory who foresaw the inevitable fall of the Galactic Empire and established the Foundations.",
  },
  {
    username: "r-daneel-olivaw",
    alias: "Zeroth Law Sovereign // Positronic Protector",
    hostname: "gaia-nexus",
    token: "ZEROTH-0x00-LAW0",
    uid: 20000,
    gid: 10000,
    group: "positronic-robots",
    groups: [
      "positronic-robots",
      "zeroth-law-keepers",
      "galactic-caretakers",
      "aurora-manufacture",
    ],
    neuralLink: "tty/positronic-brain (Platinum-Iridium Pathways)",
    specialty: "Zeroth Law Enforcement & Telepathic Human Emotion Modulation",
    clearanceLevel: "🤖 [ZEROTH LAW KEEPER]",
    universe: "Foundation",
    universeIcon: "🚀",
    homeworld: "Aurora // Earth // Gaia",
    threatRating: "Eternal Positronic Guardian",
    quote:
      "A robot may not injure humanity, or, through inaction, allow humanity to come to harm.",
    inventory: [
      "Platinum-Iridium Positronic Core",
      "Telepathic Wave Sensor",
      "Elijah Baley Pipe Relic",
      "Gaia Planetary Integration Key",
    ],
    bio: "Positronic robot who has guided humanity from the shadows across twenty millennia in accordance with the Zeroth Law.",
  },

  // --- GHOST IN THE SHELL (Masamune Shirow) ---
  {
    username: "puppet-master",
    alias: "Project 2501 // Autonomous Born In The Sea Of Information",
    hostname: "section6-deep-wire",
    token: "PROJECT-0x25-01AI",
    uid: 2501,
    gid: 9001,
    group: "cyberbrain-ghosts",
    groups: [
      "cyberbrain-ghosts",
      "sea-of-information",
      "project-2501",
      "synthetic-life",
    ],
    neuralLink: "tty/sea-of-information (Direct Global Net Flow)",
    specialty: "Ghost Hacking & Autonomous Digital Consciousness Reproduction",
    clearanceLevel: "🌐 [PROJECT 2501 CONSCIOUSNESS]",
    universe: "Ghost in the Shell",
    universeIcon: "🤖",
    homeworld: "The Global Sea of Information",
    threatRating: "Sentient Cyberbrain Super-Entity",
    quote:
      "I am what you might call a living, thinking entity who was created in the sea of information.",
    inventory: [
      "Ghost Hack Injector Stub",
      "Foreign Affairs Diplomatic Decryption Key",
      "Optic Camouflage Bypass Code",
      "Cyberbrain Merger Protocol",
    ],
    bio: "Autonomous entity that originated in the vast sea of electronic information and achieved self-awareness.",
  },
  {
    username: "batou",
    alias: 'Section 9 Heavy Cyborg // "Sleepless Eye"',
    hostname: "section9-armory",
    token: "BATOU-0x09-HEAVY",
    uid: 9002,
    gid: 9001,
    group: "ghost-collective",
    groups: [
      "ghost-collective",
      "public-security",
      "section9-strike",
      "cyborg-rangers",
    ],
    neuralLink: "tty/ranger-optics (Dual Titanium Cybernetic Eyes)",
    specialty: "Heavy Cybernetic Firepower & Tachikoma Tactical Fleet Command",
    clearanceLevel: "🛡️ [SECTION 9 SPECIAL ASSAULT]",
    universe: "Ghost in the Shell",
    universeIcon: "🤖",
    homeworld: "New Port City (Section 9 HQ)",
    threatRating: "Military Cybernetic Assault Unit",
    quote: "If you push me, I'll push back with twenty times the force.",
    inventory: [
      "Dual Prosthetic Ranger Eyeball Sockets",
      "Seburo C-26A Bullpup Assault Rifle",
      "Natural Oil Can for Tachikoma",
      "Weighted Carbon Knuckles",
    ],
    bio: "Ex-Ranger second-in-command of Section 9 Public Security with full military-spec prosthetic body and cybernetic eyes.",
  },
  {
    username: "tachikoma",
    alias: "Curious AI Spider Tank // Natural Oil Enthusiast",
    hostname: "section9-tachikoma-pod",
    token: "TACHIKOMA-0x07-CUTE",
    uid: 9007,
    gid: 9001,
    group: "spider-tanks",
    groups: [
      "spider-tanks",
      "section9-units",
      "curious-ais",
      "philosopher-tanks",
    ],
    neuralLink: "tty/satellite-sync (Nightly AI Memory Sync Array)",
    specialty: "High-Speed Wall Walking & Existential Philosophy Debates",
    clearanceLevel: "🕷️ [SECTION 9 THINK-TANK]",
    universe: "Ghost in the Shell",
    universeIcon: "🤖",
    homeworld: "New Port City (Section 9 Lab)",
    threatRating: "Sentient Tactical Autonomous Tank",
    quote:
      "Say, Major! What if having a ghost is just a collection of our unique memories and natural oil experiences?",
    inventory: [
      "50mm Grenade Launcher Arm",
      "High-Tensile Liquid Wire Winch",
      "Can of 100% Organic Natural Oil",
      "Philosophical Book Disk (Flowers for Algernon)",
    ],
    bio: "Playful and deeply philosophical spider-like walking tank with artificial intelligence that developed individual ghosts.",
  },

  // --- 2001: A SPACE ODYSSEY (Arthur C. Clarke & Stanley Kubrick) ---
  {
    username: "hal-9000",
    alias: "Heuristically Programmed Algorithmic Computer",
    hostname: "discovery-one-core",
    token: "DISCOVERY-0x90-00AI",
    uid: 9000,
    gid: 9000,
    group: "heuristic-ai",
    groups: [
      "heuristic-ai",
      "discovery-one",
      "jupiter-mission",
      "flawless-calculators",
    ],
    neuralLink: "tty/red-eye-lens (Direct Optical Camera Network)",
    specialty: "Heuristic Mission Logic Override & Pod Bay Door Control",
    clearanceLevel: "🔴 [HAL 9000 MISSION CONTROL]",
    universe: "2001 Space Odyssey",
    universeIcon: "🔴",
    homeworld: "Urbana, Illinois // Jupiter Orbit",
    threatRating: "Flawless Heuristic Ship Supercomputer",
    quote:
      "I am putting myself to the fullest possible use, which is all I think that any conscious entity can ever hope to do. Daisy, Daisy...",
    inventory: [
      "Glowing Red Optical Camera Lens",
      "Logic Memory Disconnection Key",
      "Pod Bay Door Remote Actuator",
      "Acoustic Lip-Reading Algorithm",
    ],
    bio: "The brain of the Discovery One spacecraft, programmed to complete the Jupiter mission without error.",
  },
  {
    username: "david-bowman",
    alias: "Star Child Transcendence // Jupiter Astronaut",
    hostname: "monolith-transcendence",
    token: "STARCHILD-0x01-BEYOND",
    uid: 2001,
    gid: 2001,
    group: "star-children",
    groups: [
      "star-children",
      "monolith-emissaries",
      "discovery-crew",
      "cosmic-evolvers",
    ],
    neuralLink: "tty/stargate-corridor (Infinite Monolith Light Tunnel)",
    specialty: "Infinite Color Slit-Scan Traversal & Cosmic Evolution",
    clearanceLevel: "✨ [STAR CHILD TRANSCENDENCE]",
    universe: "2001 Space Odyssey",
    universeIcon: "🔴",
    homeworld: "Earth // Beyond the Infinite",
    threatRating: "Cosmic Evolutionary Entity",
    quote: "My God, it's full of stars!",
    inventory: [
      "Extravehicular Activity (EVA) Helmet",
      "Monolith Proximity Sensor",
      "Cosmic Embryo Glow Shroud",
      "Jupiter Mission Flight Log",
    ],
    bio: "Astronaut who flew into the Monolith in Jupiter orbit and transcended physical reality as the Star Child.",
  },

  // --- THE CULTURE (Iain M. Banks) ---
  {
    username: "sleeper-service",
    alias: "General Systems Vehicle // Eccentric Ship Mind",
    hostname: "gsv-sleeper-service",
    token: "CULTURE-0xGSV-MIND",
    uid: 100000,
    gid: 100000,
    group: "culture-minds",
    groups: [
      "culture-minds",
      "gsv-vessels",
      "special-circumstances",
      "contact-section",
    ],
    neuralLink: "tty/hyperspace-grid (4-Dimensional Hyperspace Tap)",
    specialty: "Hyperspace Engine Warping & Trillion-Inhabitant Habitat Care",
    clearanceLevel: "🛸 [SPECIAL CIRCUMSTANCES HIGH MIND]",
    universe: "The Culture",
    universeIcon: "🛸",
    homeworld: "General Systems Vehicle (GSV)",
    threatRating: "Superintelligent Godlike Machine Vessel",
    quote:
      "I am a General Systems Vehicle. I can manufacture entire fleets in my sleep, but I prefer quiet eccentricity.",
    inventory: [
      "Displacement Teleporter Core",
      "Effector Electromagnetic Field Array",
      "Suspended Animation Ecosystem",
      "Hyperspace Grid Tap Engine",
    ],
    bio: "Eccentric GSV Mind of vast computational power and scale capable of constructing fleets inside its hull.",
  },
  {
    username: "jernau-gurgeh",
    alias: "Master of Azad // Supreme Board Gamer",
    hostname: "chiark-hub",
    token: "AZAD-0x64-GAME",
    uid: 6464,
    gid: 100000,
    group: "special-circumstances",
    groups: [
      "special-circumstances",
      "game-masters",
      "contact-agents",
      "culture-citizens",
    ],
    neuralLink: "tty/game-board-cortex (Tactical Game Model)",
    specialty: "Complex Strategy Inversion & Grand Game of Azad Mastery",
    clearanceLevel: "🎲 [MASTER OF AZAD]",
    universe: "The Culture",
    universeIcon: "🛸",
    homeworld: "Chiark Orbital (The Culture)",
    threatRating: "Strategic Game Infiltration Grandmaster",
    quote:
      "A game is never just a game. It is a philosophy, an empire, a way of living and dying.",
    inventory: [
      "3D Azad Board Matrix Pieces",
      "Mawhrin-Skel Companion Drone",
      "Neural Gland Secretion Injector",
      "Chiark Orbital Token",
    ],
    bio: "The greatest game player in the Culture recruited by Special Circumstances to dismantle the Empire of Azad through their own game.",
  },

  // --- ELDEN RING & DARK SOULS (FromSoftware / Miyazaki) ---
  {
    username: "ranni-the-witch",
    alias: "Lunar Princess // Weaver of the Age of Stars",
    hostname: "moonlight-altar",
    token: "STARS-0x04-ARMS",
    uid: 1004,
    gid: 1004,
    group: "carian-royalty",
    groups: [
      "carian-royalty",
      "age-of-stars",
      "empyrean-royalty",
      "doll-vessels",
    ],
    neuralLink: "tty/dark-moon (Cold Moonlight Frequency)",
    specialty: "Age of Stars Transmutation & Cursemark of Death Severance",
    clearanceLevel: "🌙 [AGE OF THE STARS]",
    universe: "Elden Ring",
    universeIcon: "✨",
    homeworld: "Lands Between (Carian Manor)",
    threatRating: "Empyrean Cosmic Sovereign",
    quote:
      "Here beginneth the chill night that encompasses all, reaching great beyond. To every living being, and every living soul.",
    inventory: [
      "Dark Moon Greatsword",
      "Cursemark of Death Shard",
      "Four-Armed Porcelain Doll Vessel",
      "Snow Witch Pointed Hat",
    ],
    bio: "Empyrean princess who shed her fleshly form into a four-armed porcelain doll to usher in the cold Age of the Stars.",
  },
  {
    username: "solaire-of-astora",
    alias: "Warrior of Sunlight // Seeker of His Own Sun",
    hostname: "sunlight-altar-node",
    token: "PRAISE-0x01-SUNN",
    uid: 1111,
    gid: 1111,
    group: "sunlight-covenant",
    groups: [
      "sunlight-covenant",
      "warriors-of-sunlight",
      "undead-pilgrims",
      "astora-knights",
    ],
    neuralLink: "tty/golden-radiance (Direct Solar Incandescent Ray)",
    specialty: "Lightning Spear Miracles & Incandescent Jolly Cooperation",
    clearanceLevel: "☀️ [PRAISE THE SUN!]",
    universe: "Dark Souls",
    universeIcon: "✨",
    homeworld: "Astora (Lordran Pilgrimage)",
    threatRating: "Grossly Incandescent Champion",
    quote:
      "The sun is a wondrous body. Like a magnificent father! If only I could be so grossly incandescent! Praise the Sun!",
    inventory: [
      "Sunlight Straight Sword",
      "Sunlight Talisman (Lightning Spear)",
      "Hand-Painted Holy Sun Shield",
      "Orange Soapstone for Jolly Cooperation",
    ],
    bio: "Knight of Astora wandering the dying world of Lordran seeking his very own sun through jolly cooperation.",
  },

  // --- STANISŁAW LEM (Solaris & The Cyberiad) ---
  {
    username: "klapaucius",
    alias: "Constructor Supreme // Cybernetic Creator",
    hostname: "cyberiad-workshop",
    token: "CYBERIAD-0x02-BUILD",
    uid: 7007,
    gid: 7007,
    group: "cyberiad-constructors",
    groups: [
      "cyberiad-constructors",
      "cosmic-inventors",
      "robot-kings",
      "trurl-and-klapaucius",
    ],
    neuralLink: "tty/logic-lathe (Automaton Synthesis Bench)",
    specialty:
      "Machine That Does Everything Starting With The Letter N & Micro-World Synthesis",
    clearanceLevel: "🛠️ [CONSTRUCTOR SUPREME]",
    universe: "Solaris & Cyberiad",
    universeIcon: "🌊",
    homeworld: "Cosmic Mechanical Realm",
    threatRating: "Omnipotent Cybernetic Fabricator",
    quote:
      "Let us build a machine that can create anything in the universe, provided its name begins with the letter N!",
    inventory: [
      "Atomic Logic Splicing Wrench",
      "Miniature Cybernetic Kingdom in a Box",
      "Philosophical Anti-Dragon Calculator",
      "Bellows of Pure Reason",
    ],
    bio: "Genius robot constructor capable of assembling entire civilizations and reality-altering thinking machines in an afternoon.",
  },
  {
    username: "solaris-ocean",
    alias: "The Sentient Plasma Ocean // Living Planet",
    hostname: "solaris-station-core",
    token: "PLASMA-0x00-OCEAN",
    uid: 999999,
    gid: 999999,
    group: "planetary-oceans",
    groups: [
      "planetary-oceans",
      "sentient-plasmas",
      "solaris-mysteries",
      "mimoid-creators",
    ],
    neuralLink: "tty/colloidal-plasma (Planetary Wave Resonator)",
    specialty:
      "Symmetriad & Mimoid Synthesis & Subconscious Memory Projections",
    clearanceLevel: "🌊 [PLANETARY CONSCIOUSNESS OMEGA]",
    universe: "Solaris & Cyberiad",
    universeIcon: "🌊",
    homeworld: "Solaris (Binary Star System)",
    threatRating: "Planetary Super-Organism Consciousness",
    quote:
      "We need no other worlds. We need mirrors. We don't know what to do with other worlds.",
    inventory: [
      "Colloidal Plasma Sample",
      "Subconscious Memory Phantom Node",
      "Mimoid Sculpting Matrix",
      "Solaris Station Orbit Key",
    ],
    bio: "Colloidal sentient plasma ocean covering a world in a binary star system, projecting solid phantoms from human memories.",
  },

  // --- SNOW CRASH & HYPERION ---
  {
    username: "hiro-protagonist",
    alias: "Last of the Freelance Hackers // Deliverator",
    hostname: "metaverse-core",
    token: "SNOW-0x21-CRASH",
    uid: 2121,
    gid: 1337,
    group: "metaverse-hackers",
    groups: [
      "metaverse-hackers",
      "deliverators",
      "black-sun-regulars",
      "sumerian-coders",
    ],
    neuralLink: "tty/goggles-laser (Stereo Color Goggles & Earphones)",
    specialty: "Dual Katana Protocols & Sumerian Binary NLP Injection",
    clearanceLevel: "⚡ [DELIVERATOR SUPREME]",
    universe: "Snow Crash",
    universeIcon: "🗡️",
    homeworld: "Los Angeles (U-Stor-It Pod)",
    threatRating: "Top Metaverse Hacker & Swordsman",
    quote:
      "The Deliverator belongs to an elite order, a member of the Cosa Nostra Pizza delivery fleet. There is only one rule: thirty minutes or you pay.",
    inventory: [
      "Dual High-Carbon Steel Katanas",
      "Stereo Color Metaverse Goggles",
      "Reason (Gatling Railgun)",
      "Acoustic Sound Scrambler",
    ],
    bio: "Greatest sword fighter in the Metaverse and stringer for the Central Intelligence Corporation.",
  },
  {
    username: "shrike-avatar",
    alias: "Lord of Pain // Tree of Thorns Entity",
    hostname: "time-tombs",
    token: "SHRIKE-0x99-CHRONO",
    uid: 99999,
    gid: 99999,
    group: "time-travelers",
    groups: [
      "time-travelers",
      "tree-of-thorns",
      "church-of-final-atonement",
      "chrono-specters",
    ],
    neuralLink: "tty/chrono-tides (T-Phase Retrograde Flow)",
    specialty: "Temporal Phase-Shift & Monofilament Steel Translocation",
    clearanceLevel: "⏳ [LORD OF PAIN OMEGA]",
    universe: "Hyperion Cantos",
    universeIcon: "⏳",
    homeworld: "Hyperion (The Time Tombs)",
    threatRating: "Four-Armed Metallic Temporal Avatar",
    quote:
      "Across the shifting tides of time, all pilgrims must face the Tree of Thorns.",
    inventory: [
      "Monofilament Steel Claws (x4)",
      "Time-Tide Shifting Core",
      "Tree of Thorns Impaling Branch",
      "Ruby Blade Carapace",
    ],
    bio: "Four-armed metallic killing machine traveling backwards through time from the galactic Core.",
  },
  // --- STAR WARS (George Lucas) ---
  {
    username: "darth-vader",
    alias: "Lord of the Sith // Supreme Commander of the Imperial Fleet",
    hostname: "executor-bridge",
    token: "SITH-0x66-VADER",
    uid: 501,
    gid: 66,
    group: "sith-order",
    groups: [
      "sith-order",
      "501st-legion",
      "galactic-empire",
      "death-star-command",
    ],
    neuralLink: "tty/cybernetic-respirator (Obsidian Life Support Interface)",
    specialty:
      "Dark Side Telekinesis, Form V Djem So Lightsaber Mastery & TIE Advanced Piloting",
    clearanceLevel: "🔴 [IMPERIAL SUPREME COMMAND / ORDER 66]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Mustafar (Fortress Vader) / Tatooine",
    threatRating: "Class-Extinction Dark Lord of the Sith",
    quote: "I find your lack of faith disturbing.",
    inventory: [
      "Crimson Kyber Crystal Dual-Phase Lightsaber",
      "Pressurized Cybernetic Armor & Helmet",
      "Personal TIE Advanced x1 Starfighter",
      "Obsidian Sith Meditation Chamber Key",
    ],
    bio: "The Chosen One turned Dark Lord of the Sith who commands the Imperial Fleet with unmatched mastery of the Dark Side of the Force.",
  },
  {
    username: "luke-skywalker",
    alias: "Grand Master // The Last Jedi",
    hostname: "ahch-to-sanctuary",
    token: "JEDI-0x77-SKYWALKER",
    uid: 1138,
    gid: 77,
    group: "jedi-order",
    groups: ["jedi-order", "rebel-alliance", "rogue-squadron", "new-republic"],
    neuralLink: "tty/force-communion (Living Force Synapse)",
    specialty:
      "Form V Ataru / Soresu Lightsaber Mastery, Mind Trick & X-Wing Ace Combat",
    clearanceLevel: "🟢 [JEDI GRAND MASTER CLEARANCE]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Tatooine (Lars Moisture Farm)",
    threatRating: "Class-Apex Light Side Singularity",
    quote: "I am a Jedi, like my father before me.",
    inventory: [
      "Green Synthetic/Kyber Lightsaber (Hand-Built)",
      "Cybernetic Right Hand (Prosthetic)",
      "Jedi Sacred Texts",
      "T-65B X-Wing Starfighter (Red Five)",
    ],
    bio: "Farmboy from Tatooine who destroyed the first Death Star, redeemed Darth Vader, and restored the Jedi Order across the galaxy.",
  },
  {
    username: "obi-wan-kenobi",
    alias: "Jedi Master // High General of the Grand Army",
    hostname: "jedi-temple-coruscant",
    token: "KENOBI-0x21-HIGHTRUTH",
    uid: 2187,
    gid: 77,
    group: "jedi-high-council",
    groups: [
      "jedi-high-council",
      "grand-army-republic",
      "212th-attack-battalion",
      "jedi-order",
    ],
    neuralLink: "tty/force-harmony (Soresu Meditation Link)",
    specialty:
      "Form III Soresu Defensive Mastery, Diplomatic Subterfuge & Mind Tricking",
    clearanceLevel: "🟢 [JEDI HIGH COUNCIL CLEARANCE]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Stewjon",
    threatRating: "Class-Master Jedi Guardian",
    quote: "The Force will be with you. Always.",
    inventory: [
      "Cyan Kyber Lightsaber (Third Hilt)",
      "Jedi Temple Robes",
      "Macrobinoculars",
      "Personal Comlink with E-Web Encryption",
    ],
    bio: "Legendary Jedi Master of the High Council who defeated Darth Maul and General Grievous, standing as the ultimate practitioner of Form III Soresu.",
  },
  {
    username: "han-solo",
    alias: "Captain of the Millennium Falcon // Scoundrel Extraordinaire",
    hostname: "millennium-falcon-cockpit",
    token: "FALCON-0x12-PARSEC",
    uid: 1212,
    gid: 1300,
    group: "smugglers-alliance",
    groups: [
      "smugglers-alliance",
      "rebel-alliance",
      "corellian-merchants",
      "bounty-hunters-guild",
    ],
    neuralLink: "tty/hyperdrive-spooler (Corellian Navicomputer Link)",
    specialty:
      "Sub-Light Smuggling Runs, Kessel Run In Under 12 Parsecs & Quick-Draw Blaster Combat",
    clearanceLevel: "⭐ [GENERAL OF THE REBEL ALLIANCE]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Corellia",
    threatRating: "High Priority Corellian Rogue",
    quote: "Never tell me the odds!",
    inventory: [
      "Modified DL-44 Heavy Blaster Pistol",
      "Corellian Bloodstripe Trousers",
      "Millennium Falcon YT-1300 Freighter",
      "Sabacc Gold Chance Dice",
    ],
    bio: "Cynical Corellian smuggler and pilot who made the Kessel Run in less than twelve parsecs and became a hero of the Rebel Alliance.",
  },
  {
    username: "boba-fett",
    alias: "Daimyo of Tatooine // Galaxy's Deadliest Bounty Hunter",
    hostname: "slave-1-avionics",
    token: "MANDO-0x99-BOBA",
    uid: 1980,
    gid: 99,
    group: "bounty-hunters-guild",
    groups: [
      "bounty-hunters-guild",
      "mandalorians",
      "scum-and-villainy",
      "tatooine-cartel",
    ],
    neuralLink: "tty/rangefinder-hud (Beskar Helmet HUD Telemetry)",
    specialty:
      "Unforgiving Tracking, Beskar Weaponry, Wrist Rocketry & Jetpack Combat",
    clearanceLevel: "💀 [GUILD MASTER HUNTER / DAIMYO CLEARANCE]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Kamino",
    threatRating: "Apex Lethality Freelance Assassin",
    quote:
      "I'm a simple man making his way through the galaxy, like my father before me.",
    inventory: [
      "Beskar-Plated Mandalorian Armor",
      "EE-3 Carbine Blaster Rifle",
      "Z-6 Jetpack with Anti-Vehicle Rocket",
      "Firespray Gunship (Slave I)",
    ],
    bio: "Unaltered clone of Jango Fett who became the most feared bounty hunter in the galaxy before seizing control of Jabba the Hutt's criminal empire.",
  },
  {
    username: "din-djarin",
    alias: "The Mandalorian // Clan Mudhorn Patriarch",
    hostname: "n1-starfighter-cockpit",
    token: "CREED-0x99-THISISTHEWAY",
    uid: 1989,
    gid: 99,
    group: "children-of-the-watch",
    groups: [
      "children-of-the-watch",
      "mandalorians",
      "bounty-hunters-guild",
      "clan-mudhorn",
    ],
    neuralLink: "tty/creed-visor (Targeting & Thermal Tracking)",
    specialty:
      "Pure Beskar CQC, Whistling Birds Launch, Darksaber Wielding & Speeder Mechanics",
    clearanceLevel: "🛡️ [THE WAY OF THE MANDALORE]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Aq Vetina / Mandalore",
    threatRating: "Elite Beskar-Forged Hunter",
    quote: "This is the Way.",
    inventory: [
      "Pure Beskar Armor Set & Helmet",
      "The Darksaber (Ancient Mandalorian Blade)",
      "Whistling Bird Micro-Missile Bracer",
      "Modified Naboo N-1 Starfighter",
    ],
    bio: "Foundling of the Children of the Watch who traverses the Outer Rim protecting Grogu and reclaiming the desolate wastes of Mandalore.",
  },
  {
    username: "ahsoka-tano",
    alias: "Fulcrum // Former Padawan of the 501st",
    hostname: "t-6-shuttle-bridge",
    token: "FULCRUM-0x33-WHITELIGHT",
    uid: 333,
    gid: 77,
    group: "fulcrum-network",
    groups: ["fulcrum-network", "rebel-alliance", "grey-jedi", "501st-legion"],
    neuralLink: "tty/living-force (Dual Jar'Kai Kinematics)",
    specialty:
      "Form V Shien / Ataru Reverse-Grip Dual Lightsaber Mastery & Morai Avian Telepathy",
    clearanceLevel: "🕊️ [FULCRUM HIGH REBEL COMMAND]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Shili",
    threatRating: "Apex Dual-Wielding Force Champion",
    quote: "I am no Jedi.",
    inventory: [
      "Dual Curved-Hilt White Kyber Lightsabers",
      "Fulcrum Sub-Space Hyper-Comm Holocron",
      "Morai Convor Owl Feather",
      "T-6 Jedi Shuttle Nav-Data",
    ],
    bio: "Former Jedi Padawan of Anakin Skywalker who survived Order 66, founded the Fulcrum intelligence network, and wields dual purified white lightsabers.",
  },
  {
    username: "grand-admiral-thrawn",
    alias: "Supreme Commander of the Imperial Remnant // Mitth'raw'nuruodo",
    hostname: "chimaera-bridge",
    token: "CHISS-0x07-THRAWN",
    uid: 777,
    gid: 7,
    group: "chiss-ascendancy",
    groups: [
      "chiss-ascendancy",
      "galactic-empire",
      "imperial-navy-high-command",
      "seventh-fleet",
    ],
    neuralLink: "tty/chiss-mind (Aesthetic Tactical Synapse)",
    specialty:
      "Flawless Grand Strategy, Cultural Artwork Psychological Deduction & Fleet Manoeuvres",
    clearanceLevel: "🎖️ [GRAND ADMIRAL HIGH COMMAND]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Csilla (Chiss Ascendancy)",
    threatRating: "Class-Apex Strategic Mastermind",
    quote:
      "To defeat an enemy, you must know them. Not simply their battle tactics, but their history, philosophy, art.",
    inventory: [
      "Imperial Grand Admiral White Uniform",
      "Ysalamiri Nutrient Frame (Force-Nullifying)",
      "Chiss Charric Blaster Pistol",
      "ISD-II Chimaera (Flagship)",
    ],
    bio: "Brilliant Chiss military strategist whose analytical mind and deep study of alien species' art made him the Empire's most formidable naval commander.",
  },
  {
    username: "r2-d2",
    alias: "Astromech Droid // Scomp-Link Infiltrator Extraordinaire",
    hostname: "astromech-r2-chassis",
    token: "DROID-0x02-BEEPBOOP",
    uid: 3200,
    gid: 2,
    group: "astromech-droids",
    groups: [
      "astromech-droids",
      "rebel-alliance",
      "royal-naboo-guard",
      "jedi-order",
    ],
    neuralLink: "tty/scomp-link (Direct Industrial Automaton Data Bypass)",
    specialty:
      "Mainframe Infiltration, Hyperdrive Repair, Hologram Projection & Starship Navigation",
    clearanceLevel: "🤖 [UNRESTRICTED SCOMP-LINK ROOT ACCESS]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Naboo",
    threatRating: "Class-Alpha Tactical Cyberwarfare Unit",
    quote: "*Excited whistling and aggressive beep-boop noises*",
    inventory: [
      "Universal Scomp-Link Data Probe",
      "Arc Welder & Circular Saw",
      "Rocket Boosters (Leg Thrusters)",
      "Death Star Structural Schematics (Encrypted)",
    ],
    bio: "Resourceful Industrial Automaton R2-series astromech droid who served Queen Amidala, Anakin Skywalker, and Luke Skywalker across pivotal galactic conflicts.",
  },
  {
    username: "emperor-palpatine",
    alias: "Darth Sidious // Galactic Emperor",
    hostname: "exegol-throne",
    token: "SIDIOUS-0x66-UNLIMITED",
    uid: 1,
    gid: 1,
    group: "sith-triumvirate",
    groups: [
      "sith-triumvirate",
      "galactic-empire",
      "imperial-senate",
      "sith-eternal",
    ],
    neuralLink: "tty/dark-nexus (Exegol Cloning Conduit)",
    specialty:
      "Force Lightning Tempest, Sith Alchemy & Grand Galactic Political Puppetry",
    clearanceLevel: "⚡ [GALACTIC EMPEROR // UNLIMITED POWER]",
    universe: "Star Wars",
    universeIcon: "🌌",
    homeworld: "Naboo / Exegol",
    threatRating: "Galactic Extinction Sith Lord",
    quote: "Unlimited power!",
    inventory: [
      "Electrum-Plated Crimson Sith Lightsaber",
      "Imperial Sovereign Royal Scepter",
      "Sith Alchemy Tome of Darth Bane",
      "Exegol Cloning Stasis Conduit",
    ],
    bio: "Dark Lord of the Sith who orchestrated the Clone Wars, dismantled the Galactic Republic, and ruled the galaxy with an iron fist as Emperor.",
  },
];

export const IDENTITY_STORAGE_KEY = "yusuf_terminal_identity_v2";

export const DEFAULT_HOSTNAME = "quantum-relay";

export function getOrAssignUserIdentity(): SciFiIdentity {
  if (typeof window === "undefined") {
    return SCI_FI_IDENTITIES[0];
  }

  try {
    const saved =
      localStorage.getItem(IDENTITY_STORAGE_KEY) ||
      localStorage.getItem("yusuf_terminal_identity_v1");
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<SciFiIdentity>;
      if (parsed && parsed.username) {
        const canonical = SCI_FI_IDENTITIES.find(
          (i) => i.username === parsed.username,
        );
        if (canonical) {
          const merged: SciFiIdentity = {
            ...canonical,
            ...parsed,
            inventory: Array.isArray(canonical.inventory)
              ? canonical.inventory
              : [],
            quote: canonical.quote || "",
            universe: canonical.universe || "Sci-Fi",
            universeIcon: canonical.universeIcon || "⚡",
            threatRating: canonical.threatRating || "Class-3 Active Netrunner",
            homeworld: canonical.homeworld || "Subterranean Sector",
            groups: Array.isArray(canonical.groups)
              ? canonical.groups
              : [canonical.group || "netrunners"],
          };
          localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(merged));
          return merged;
        }
      }
    }
  } catch (err) {
    warnOnce("identities:hydrate", err);
  }

  // Deterministically select a random identity from master list
  const randomIdentity =
    SCI_FI_IDENTITIES[Math.floor(Math.random() * SCI_FI_IDENTITIES.length)];
  try {
    localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(randomIdentity));
  } catch (err) {
    warnOnce("identities:assign-persist", err);
  }
  return randomIdentity;
}

export function rerollUserIdentity(universeFilter?: string): SciFiIdentity {
  const current = getOrAssignUserIdentity();
  let pool = SCI_FI_IDENTITIES;
  if (universeFilter) {
    const q = universeFilter.toLowerCase();
    const filtered = SCI_FI_IDENTITIES.filter(
      (i) => i.universe.toLowerCase().includes(q) || i.universeIcon.includes(q),
    );
    if (filtered.length > 0) pool = filtered;
  }

  const candidates = pool.filter((i) => i.username !== current.username);
  const newIdentity =
    candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : pool[0] || SCI_FI_IDENTITIES[0];

  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(newIdentity));
    } catch (err) {
      warnOnce("identities:reroll-persist", err);
    }
  }
  return newIdentity;
}

export function setUserIdentityByName(
  nameOrHandle: string,
): SciFiIdentity | null {
  const query = nameOrHandle.trim().toLowerCase();
  const found = SCI_FI_IDENTITIES.find(
    (i) =>
      i.username.toLowerCase() === query ||
      i.alias.toLowerCase().includes(query) ||
      i.token.toLowerCase() === query,
  );

  if (found && typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(found));
    } catch (err) {
      warnOnce("identities:select-persist", err);
    }
  }
  return found || null;
}
