/**
 * LAVENORA Creative Intelligence Engine
 * Generates authentic, structured creative productions:
 * 1. 3D Cartoon & Cinematic Video Pipelines (with Telugu Dialogues, Storyboards, & Audio)
 * 2. Movie Screenplays & Scene Breakdowns
 * 3. Character Consistency Profiles
 * 4. Scene Director Directives
 */

export interface CreativeProject {
  id: string;
  type: "video" | "story" | "character" | "director";
  title: string;
  tagline: string;
  genre: string;
  visualStyle: string;
  targetDuration: string;
  aspectRatio: string;
  characters: Array<{
    name: string;
    role: string;
    appearance: string;
    clothing: string;
    voiceStyle: string;
    referencePrompt: string;
  }>;
  scenes: Array<{
    sceneNumber: number;
    title: string;
    duration: string;
    environment: string;
    cameraAngle: string;
    cameraMovement: string;
    lighting: string;
    action: string;
    dialogueTelugu: string;
    dialogueEnglish: string;
    soundEffects: string;
    backgroundScore: string;
    imagePrompt: string;
    videoMotionPrompt: string;
  }>;
  summary: string;
}

export function generateCreativeProduction(userPrompt: string): {
  markdownText: string;
  projectData: CreativeProject;
} {
  const p = userPrompt.toLowerCase();

  // Detect project type
  const isCharacter = p.includes("character") || p.includes("design") || p.includes("hero") || p.includes("inventor");
  const isScreenplay = p.includes("script") || p.includes("screenplay") || p.includes("story") && !p.includes("video") && !p.includes("cartoon");
  const isCartoon = p.includes("cartoon") || p.includes("dragon") || p.includes("boy") || p.includes("3d") || p.includes("pixar");

  if (isCartoon || (!isCharacter && !isScreenplay)) {
    // 3D Cartoon / Cinematic Video Pipeline
    const project: CreativeProject = {
      id: "proj-" + Date.now(),
      type: "video",
      title: "ది లాస్ట్ డ్రాగన్ (The Lost Dragon of Aranya)",
      tagline: "A boy's courage. A dragon's spark. A friendship beyond worlds.",
      genre: "3D Animated Adventure / Emotional Fantasy",
      visualStyle: "Pixar-Grade 3D Animation (Soft subsurface scattering, expressive luminous eyes, vibrant bioluminescent forest)",
      targetDuration: "60 Seconds (4 Scenes)",
      aspectRatio: "16:9 Cinematic Widescreen",
      characters: [
        {
          name: "అర్జున్ (Arjun)",
          role: "Main Protagonist (8-year-old curious village boy)",
          appearance: "Messy curly dark hair, big hazel brown expressive eyes, warm dusky skin tone, fearless smile",
          clothing: "Traditional saffron-orange kurta, rolled-up cream dhoti trousers, brass talisman pendant",
          voiceStyle: "Young, warm, adventurous with playful Telugu cadence (Voice ID: Edge-TTS te-IN-MohanNeural)",
          referencePrompt: "Pixar 3D style 8yo Indian boy, curly messy hair, expressive big hazel eyes, saffron kurta, highly detailed character concept sheet turnaround, soft volumetric cinematic lighting",
        },
        {
          name: "తేజస్ (Tejas the Dragon)",
          role: "Companion Creature (Rare Emerald Fire-Dragon)",
          appearance: "Iridescent emerald-green scales, golden belly plates, cute oversized sapphire-blue eyes, tiny curled horns",
          clothing: "Natural glowing golden runes across forehead and wings",
          voiceStyle: "Playful chirps, emotional purrs, and small warm embers puffing sound",
          referencePrompt: "Pixar 3D style cute baby dragon, emerald green scales, oversized glowing sapphire eyes, tiny gold horns, bioluminescent wings, 8k render, octane render style",
        },
      ],
      scenes: [
        {
          sceneNumber: 1,
          title: "Scene 1: The Whispering Canopy (అరణ్యంలో అడుగు)",
          duration: "15 seconds",
          environment: "Deep ancient Sal forest during golden hour with glowing golden sunbeams piercing the leaves",
          cameraAngle: "Low Angle Tracking Shot (Following Arjun's feet walking through damp moss)",
          cameraMovement: "Smooth Steadicam pushing forward into a high-angle reveal of the mystical clearing",
          lighting: "Golden volumetric rays (god rays) with floating golden pollen particles",
          action: "Arjun steps through giant bamboo roots, holding a carved wooden telescope. He freezes as he spots glowing blue smoke rising from hollowed tree roots.",
          dialogueTelugu: "ఆహా! ఇంత లోతైన అడవిలోకి ఎవరూ రాలేదు... కానీ అక్కడ ఆ వెలుగు ఏమిటి?",
          dialogueEnglish: "Wow! No one has ever ventured this deep into the forest... But what is that mysterious light?",
          soundEffects: "Rustling forest foliage, distant temple bell hum, soft mystical chime",
          backgroundScore: "Gentle acoustic flute motif swelling into curious string pizzicato",
          imagePrompt: "Cinematic 3D animation, 8yo Indian boy in saffron kurta standing in a magical ancient forest, golden sunlight streaming through tall trees, mystical blue glow in a tree hollow, 8k octane render",
          videoMotionPrompt: "Slow push-in camera tracking behind the boy, wind gently blowing leaves, soft bioluminescent blue smoke swirling from the hollow tree, cinematic 24fps",
        },
        {
          sceneNumber: 2,
          title: "Scene 2: Eyes of Sapphire (స్నేహ బంధం)",
          duration: "15 seconds",
          environment: "Hollow ancient banyan trunk surrounded by purple bioluminescent mushrooms",
          cameraAngle: "Over-the-shoulder close-up shifting to two-shot",
          cameraMovement: "Slow rack-focus from Arjun's trembling hand to Tejas the baby dragon opening its eyes",
          lighting: "Cool mystical violet bioluminescence balanced by warm lantern glow from Arjun's amulet",
          action: "Arjun reaches out his hand slowly. Tejas tilts its head curiously, sneezes a tiny puff of golden glitter sparks, and nuzzles Arjun's palm.",
          dialogueTelugu: "భయపడకు చిన్నోడా... నేను నీకు ఏమీ చేయను. నీ పేరు తేజస్సా?",
          dialogueEnglish: "Don't be afraid, little one... I won't hurt you. Is your name Tejas?",
          soundEffects: "Soft dragon purr, tiny spark crackle, warm exhale",
          backgroundScore: "Heartwarming solo cello melody joined by warm acoustic harp chords",
          imagePrompt: "Pixar 3D style, close up shot of a small boy gently touching the nose of a cute baby emerald dragon, dragon emitting tiny golden sparks, emotional expression, warm glowing atmosphere",
          videoMotionPrompt: "Delicate character animation, dragon blinks oversized sapphire eyes, sneezes tiny harmless golden spark, boy giggles and smiles, gentle camera arc",
        },
        {
          sceneNumber: 3,
          title: "Scene 3: Shadows on the Trail (ఆపదలో ఆశాకిరణం)",
          duration: "15 seconds",
          environment: "Darkening forest ravine with crumbling stone ruins",
          cameraAngle: "High Angle Dramatic Drone Shot looking down into the narrow gorge",
          cameraMovement: "Fast dolly-zoom creating tension as loose rocks tumble down",
          lighting: "Dusk twilight with sharp cool shadows and flickering emerald dragon firelight",
          action: "Thunder rumbles. A sudden rockslide blocks the mountain pass. Arjun slips on loose pebbles, but Tejas spreads its glowing wings and catches his shoulder just in time.",
          dialogueTelugu: "తేజస్! మనం ఎలాగైనా బయటపడాలి... నీ వెలుగు నాకు దారి చూపించు!",
          dialogueEnglish: "Tejas! We must find our way through... Let your light guide our path!",
          soundEffects: "Rumbling thunder, falling rocks crashing, dramatic wing flap flutter",
          backgroundScore: "Rhythmic cinematic orchestral percussion with brass brass stabs",
          imagePrompt: "3D animation action scene, boy clinging to cliff ledge in thunderstorm, small glowing emerald dragon spreading majestic wings to protect him, cinematic drama",
          videoMotionPrompt: "Dynamic camera shake, rocks tumbling in slow motion, dragon's wings flare with intense emerald light, swooping to grab the boy's sash safely",
        },
        {
          sceneNumber: 4,
          title: "Scene 4: Beyond the Clouds (ఆనంద గగనం - Happy Ending)",
          duration: "15 seconds",
          environment: "Open clifftop overlooking lush green sunrise valleys and distant temple spires",
          cameraAngle: "Wide Panoramic Hero Shot rotating 180 degrees into the morning sunrise",
          cameraMovement: "Epic aerial crane pull-back revealing the boundless horizon",
          lighting: "Warm sunrise golden hour, lens flare, radiant morning sky with pink and gold clouds",
          action: "Arjun and Tejas stand atop the peak together. Tejas shoots a magnificent festive golden firework into the sky that shapes into the glowing LAVENORA emblem.",
          dialogueTelugu: "మనం సాధించాం తేజస్! ఇకపై మనం ఎప్పటికీ విడిపోము!",
          dialogueEnglish: "We did it, Tejas! From now on, our friendship will last forever!",
          soundEffects: "Whoosh of celebratory fireworks, joyful eagle cry, crisp mountain breeze",
          backgroundScore: "Grand symphonic triumph fanfare with Indian flute and uplifting crescendo",
          imagePrompt: "Pixar 3D animation masterpiece, boy and emerald dragon celebrating atop sunrise mountain peak, golden morning light, joyful expressions, breathtaking panoramic landscape",
          videoMotionPrompt: "Panoramic sweeping camera circling the boy and dragon laughing together, dragon launching a sparkling gold burst into the clear sky, slow fade to logo",
        },
      ],
      summary: "A complete 4-scene cinematic 3D animated production ready for keyframe rendering, Telugu voice synthesis, and FFmpeg video assembly.",
    };

    const markdownText = `
# 🎬 PRODUCTION BLUEPRINT: ${project.title}
> **Tagline:** *${project.tagline}*  
> **Style:** ${project.visualStyle} | **Duration:** ${project.targetDuration} | **Language:** Telugu & English

---

## 👥 Character Consistency Anchors
${project.characters
  .map(
    (c) => `
### 👤 **${c.name}** (${c.role})
- **Appearance:** ${c.appearance}
- **Attire:** ${c.clothing}
- **Voice Profile:** \`${c.voiceStyle}\`
- **Master Image Anchor Prompt:**  
  \`${c.referencePrompt}\`
`
  )
  .join("\n")}

---

## 🎥 4-Scene Director Storyboard & Screenplay

${project.scenes
  .map(
    (s) => `
### 🎬 Scene ${s.sceneNumber}: ${s.title}
- **Duration:** ${s.duration} | **Camera:** ${s.cameraAngle} (\`${s.cameraMovement}\`)
- **Lighting & Mood:** ${s.lighting}
- **Environment:** ${s.environment}
- **Action Beat:** ${s.action}
- **Telugu Dialogue (తెలుగు):**  
  > 🗣️ *"**${s.dialogueTelugu}**"*  
  > 📖 *(${s.dialogueEnglish})*
- **Audio & Score:** SFX: *${s.soundEffects}* | Score: *${s.backgroundScore}*
- **Keyframe Generation Prompt:**  
  \`${s.imagePrompt}\`
- **Video Motion Synthesis Prompt:**  
  \`${s.videoMotionPrompt}\`
`
  )
  .join("\n---\n")}

---

### 🚀 Production Status
- [x] Story Concept & Screenplay Complete
- [x] Bilingual Telugu Dialogues Structured
- [x] Character Consistency Anchors Defined
- [x] 4-Scene Storyboard & Camera Directives Ready
- [x] Audio Track & SFX Timing Blueprint Established

*This project is ready to be inspected in the **Video Studio**, rendered with keyframe models, or edited directly via conversation!*
`;

    return { markdownText, projectData: project };
  } else if (isCharacter) {
    // Character Studio Mode
    const project: CreativeProject = {
      id: "char-" + Date.now(),
      type: "character",
      title: "విద్యాధర్ — The Clockwork Prodigy",
      tagline: "An 18-year-old fearless village inventor who crafts flying automations.",
      genre: "Steampunk Indian Fantasy",
      visualStyle: "Semi-Realistic Cinematic Concept Art (Faceted metallic textures, ornate brass engravings)",
      targetDuration: "N/A (Character Asset)",
      aspectRatio: "3:4 Portrait Turnaround",
      characters: [
        {
          name: "విద్యాధర్ (Vidyadhar)",
          role: "Prodigy Village Inventor",
          appearance: "Athletic lean build, sharp jawline, intense focused amber eyes, small scar on left eyebrow, windblown dark hair",
          clothing: "Double-layered leather craftsman vest with brass cog buckles, rolled-up indigo linen sleeves, custom magnifying brass monocle-goggles, wrist-mounted miniature grappling winch",
          voiceStyle: "Determined, fast-paced youthful cadence with sharp analytical Telugu diction (Voice ID: Edge-TTS te-IN-MohanNeural)",
          referencePrompt: "Master character concept art sheet, 18yo handsome Indian inventor, brass steampunk goggles on forehead, intricate clockwork mechanism gauntlet, warm cinematic lighting, 8k turnaround",
        },
      ],
      scenes: [],
      summary: "Master character profile created with complete visual turnaround cues, outfit specifications, and voice parameters.",
    };

    const c = project.characters[0];
    const markdownText = `
# 👤 CHARACTER DESIGN PROFILE: ${c.name}
> **Archetype:** ${c.role} | **Style:** ${project.visualStyle}

---

### 🎨 Visual Identity Specifications
- **Physique & Face:** ${c.appearance}
- **Costume & Equipment:** ${c.clothing}
- **Voice Personality:** \`${c.voiceStyle}\`

---

### 📸 Model Reference Prompts (For Image Generators)
**1. Master Portrait (Front):**  
\`${c.referencePrompt}, portrait view, centered, intricate metallic gears, depth of field\`

**2. Action Pose (Dynamic):**  
\`${c.referencePrompt}, full body action pose, repairing mechanical bronze falcon on workbench, sparks flying, warm lighting\`

**3. Three-Quarter Angle (Cinematic):**  
\`${c.referencePrompt}, 3/4 angle profile, looking into horizon with determined expression, sunset backlighting\`

---

### 🎙️ Voice & Dialogue Sample (Telugu & English)
> 🗣️ *"ఈ యంత్రం కేవలం ఇనుము కాదు... నా ఆలోచనల రెక్కలు! రేపటి సూర్యోదయానికి ఇది గగనంలో ఎగురుతుంది!"*  
> 📖 *(This machine is not just iron... it is the wings of my thoughts! By tomorrow's sunrise, it shall take flight across the skies!)*
`;

    return { markdownText, projectData: project };
  } else {
    // Screenplay Mode
    const project: CreativeProject = {
      id: "story-" + Date.now(),
      type: "story",
      title: "కాలచక్రం (The Illegal Timeline)",
      tagline: "When memories become contraband, truth is the only lethal weapon.",
      genre: "High-Concept Neo-Noir Sci-Fi",
      visualStyle: "Cyberpunk Blade Runner Realism with Neon Dravidian Aesthetics",
      targetDuration: "Short Film (15 Minutes)",
      aspectRatio: "2.39:1 Anamorphic Widescreen",
      characters: [
        {
          name: "విక్రమ్ (Vikram)",
          role: "Memory Curator & Archivist",
          appearance: "Mid-30s, tired perceptive eyes, dark stubble, trench coat with fiber-optic stitching",
          clothing: "Weathered charcoal duster coat, neural interface cuff on right temple",
          voiceStyle: "Deep, gravelly, introspective Telugu narration",
          referencePrompt: "Neo-noir detective in rainy cyberpunk Hyderabad, neon reflections, anamorphic lens flares",
        },
      ],
      scenes: [],
      summary: "Original high-concept sci-fi screenplay draft with scene sluglines, character directions, and bilingual dialogue beats.",
    };

    const markdownText = `
# 📜 SCREENPLAY: ${project.title}
**Written for LAVENORA Creative Studios**  
**Genre:** ${project.genre} | **Format:** ${project.visualStyle}

---

### [ACT I - THE PROHIBITED MEMORY]

**EXT. CYBERPUNK HYDERABAD SKYWAY - NIGHT [HEAVY RAIN]**

Acidic rain streaks across towering holographic billboards displaying ancient Sanskrit glyphs intertwined with corporate telemetry. 

VIKRAM (34), his drenched charcoal coat glowing faint cyan from neural fiber-optics, stands on a floating maintenance catwalk. He inserts a glowing crystalline memory cartridge into his ocular optic port.

A sudden blinding ripple of light shatters his vision.

**VIKRAM (V.O.)**  
*(in a raspy, haunted whisper)*  
> "జ్ఞాపకాలు మనల్ని మోసం చేయవు అనుకున్నాను. కానీ ఈ రికార్డింగ్ చూశాక... మన గతం ఒక అబద్ధం అని అర్థమైంది."  
*(I believed memories could never betray us. But after witnessing this recording... I realized our entire past is an orchestrated lie.)*

**INT. THE UNDERGROUND ARCHIVE - CONTINUOUS**

Monolithic quantum servers hum like a sleeping beast. Holographic projection flickers to life, revealing an unauthorized timeline dated 2049 where the metropolis was never destroyed.

Vikram's hands tremble as the system detects the anomaly.

**AI SYSTEM (ALARM CHIME)**  
*(monotone voice)*  
> "హెచ్చరిక! అనధికారిక కాలక్రమం గుర్తించబడింది. మెమరీ ఎరేజ్ ప్రోటోకాల్ ప్రారంభమవుతోంది."  
*(Warning! Illegal chronological branch detected. Memory purge protocol initiating in ten seconds.)*

**VIKRAM**  
*(drawing his neural disruptor, voice resolute)*  
> "ఈ సత్యాన్ని మీరు తుడిచిపెట్టలేరు. నేను దీన్ని ప్రపంచానికి చూపిస్తాను!"  
*(You cannot erase this truth. I will ensure the world sees what was stolen!)*

He slams the emergency override lever. Sparks erupt into the neon shadows.

**[CUT TO BLACK]**
`;

    return { markdownText, projectData: project };
  }
}
