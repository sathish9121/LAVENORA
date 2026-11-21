import asyncio
from typing import AsyncGenerator, List, Optional
from app.providers.base import BaseLLMProvider
from app.schemas.chat import ChatMessage

class MockProvider(BaseLLMProvider):
    """
    LAVENORA Creative Intelligence Simulation Engine.
    Generates rich, authentic 4-scene cartoon and cinematic video breakdowns,
    character anchors, and bilingual Telugu/English screenplays.
    """
    async def stream_chat(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        last_message = messages[-1].content if messages else "Hello"
        p = last_message.lower()

        is_character = "character" in p or "design" in p or "hero" in p or "inventor" in p
        is_screenplay = "script" in p or "screenplay" in p or ("story" in p and "video" not in p and "cartoon" not in p)

        if is_character:
            content = (
                "# 👤 CHARACTER DESIGN PROFILE: విద్యాధర్ (The Clockwork Prodigy)\n"
                "> **Archetype:** Prodigy Village Inventor | **Style:** Steampunk Indian Cinematic\n\n"
                "---\n\n"
                "### 🎨 Visual Identity Specifications\n"
                "- **Physique & Face:** Athletic lean build, sharp jawline, intense amber eyes, windblown dark hair\n"
                "- **Costume & Equipment:** Double-layered leather craftsman vest, brass cog buckles, brass monocle-goggles\n"
                "- **Voice Personality:** Determined, fast-paced youthful cadence with sharp analytical Telugu diction\n\n"
                "---\n\n"
                "### 📸 Model Reference Prompts (For Image Generators)\n"
                "**1. Master Portrait (Front):**\n"
                "`Master character concept art sheet, 18yo handsome Indian inventor, brass goggles on forehead, 8k render`\n\n"
                "**2. Dynamic Action Pose:**\n"
                "`Repairing mechanical bronze falcon on workbench, golden embers, dramatic rim lighting`\n\n"
                "---\n\n"
                "### 🎙️ Voice & Dialogue Sample (Telugu & English)\n"
                "> 🗣️ *\"ఈ యంత్రం కేవలం ఇనుము కాదు... నా ఆలోచనల రెక్కలు! రేపటి సూర్యోదయానికి ఇది గగనంలో ఎగురుతుంది!\"*\n"
                "> 📖 *(This machine is not just iron... it is the wings of my thoughts! By tomorrow's sunrise, it shall fly!)*"
            )
        elif is_screenplay:
            content = (
                "# 📜 SCREENPLAY: కాలచక్రం (The Illegal Timeline)\n"
                "**Format:** Neo-Noir Cyberpunk Screenplay | **Language:** Telugu & English\n\n"
                "---\n\n"
                "**EXT. CYBERPUNK HYDERABAD SKYWAY - NIGHT [HEAVY RAIN]**\n\n"
                "Acidic rain streaks across holographic neon billboards displaying ancient glyphs. "
                "VIKRAM (34), in a drenched fiber-optic duster coat, inserts a crystalline memory cartridge into his ocular neural port.\n\n"
                "**VIKRAM (V.O.)**\n"
                "*(in an emotional whisper)*\n"
                "> \"జ్ఞాపకాలు మనల్ని మోసం చేయవు అనుకున్నాను. కానీ ఈ రికార్డింగ్ చూశాక... మన గతం ఒక అబద్ధం అని అర్థమైంది.\"\n"
                "*(I believed memories could never betray us. But after witnessing this recording... I realized our entire past is an orchestrated lie.)*\n\n"
                "**INT. QUANTUM ARCHIVE - CONTINUOUS**\n\n"
                "Monolithic quantum servers hum. A classified timeline illuminates the chamber.\n\n"
                "**VIKRAM**\n"
                "*(drawing his neural disruptor)*\n"
                "> \"ఈ సత్యాన్ని మీరు తుడిచిపెట్టలేరు. నేను దీన్ని ప్రపంచానికి చూపిస్తాను!\"\n"
                "*(You cannot erase this truth. I will ensure the world sees what was stolen!)*\n\n"
                "**[FADE TO BLACK]**"
            )
        else:
            # Full 3D Cartoon / Video Production Pipeline
            content = (
                "# 🎬 PRODUCTION BLUEPRINT: ది లాస్ట్ డ్రాగన్ (The Lost Dragon of Aranya)\n"
                "> **Genre:** 3D Animated Cinematic Adventure | **Target Duration:** 60 Seconds (4 Scenes)\n"
                "> **Style:** Pixar-Grade 3D Animation | **Language:** Telugu Dialogues with English Translation\n\n"
                "---\n\n"
                "## 👥 Character Anchors\n"
                "### 👤 **అర్జున్ (Arjun)** — 8yo curious village boy with curly messy hair, expressive hazel eyes, saffron kurta\n"
                "### 🐉 **తేజస్ (Tejas the Dragon)** — Baby emerald dragon with glowing sapphire eyes and bioluminescent wings\n\n"
                "---\n\n"
                "## 🎥 4-Scene Director Storyboard & Screenplay\n\n"
                "### 🎬 Scene 1: The Whispering Canopy (అరణ్యంలో అడుగు) [15s]\n"
                "- **Camera:** Low-Angle Steadicam pushing through ancient bamboo into golden sunbeams\n"
                "- **Action:** Arjun explores the mystical forest and spots glowing blue smoke rising from hollow roots.\n"
                "- **Telugu Dialogue (తెలుగు):**\n"
                "> 🗣️ *\"ఆహా! ఇంత లోతైన అడవిలోకి ఎవరూ రాలేదు... కానీ అక్కడ ఆ వెలుగు ఏమిటి?\"*\n"
                "> 📖 *(Wow! No one has ever ventured this deep into the forest... But what is that mysterious light?)*\n"
                "- **Audio:** Rustling foliage SFX, gentle acoustic flute melody\n\n"
                "---\n\n"
                "### 🎬 Scene 2: Eyes of Sapphire (స్నేహ బంధం) [15s]\n"
                "- **Camera:** Slow rack-focus from Arjun's hand to Tejas opening its luminous eyes\n"
                "- **Action:** Tejas purrs, sneezes tiny harmless golden sparks, and nuzzles Arjun's palm.\n"
                "- **Telugu Dialogue (తెలుగు):**\n"
                "> 🗣️ *\"భయపడకు చిన్నోడా... నేను నీకు ఏమీ చేయను. నీ పేరు తేజస్సా?\"*\n"
                "> 📖 *(Don't be afraid, little one... I won't hurt you. Is your name Tejas?)*\n"
                "- **Audio:** Dragon purr, warm harp chords\n\n"
                "---\n\n"
                "### 🎬 Scene 3: Shadows on the Trail (ఆపదలో ఆశాకిరణం) [15s]\n"
                "- **Camera:** Dramatic drone crane shot down into a crumbling ravine as thunderstorm begins\n"
                "- **Action:** A rockslide blocks the mountain pass. Tejas flares its emerald wings to guide Arjun safely.\n"
                "- **Telugu Dialogue (తెలుగు):**\n"
                "> 🗣️ *\"తేజస్! మనం ఎలాగైనా బయటపడాలి... నీ వెలుగు నాకు దారి చూపించు!\"*\n"
                "> 📖 *(Tejas! We must find our way through... Let your light guide our path!)*\n"
                "- **Audio:** Thunder crash, cinematic orchestral drums\n\n"
                "---\n\n"
                "### 🎬 Scene 4: Beyond the Clouds (ఆనంద గగనం - Happy Ending) [15s]\n"
                "- **Camera:** Epic 180-degree panoramic sunrise aerial pull-back\n"
                "- **Action:** Arjun and Tejas celebrate atop the mountain peak as Tejas launches golden celebratory fireworks.\n"
                "- **Telugu Dialogue (తెలుగు):**\n"
                "> 🗣️ *\"మనం సాధించాం తేజస్! ఇకపై మనం ఎప్పటికీ విడిపోము!\"*\n"
                "> 📖 *(We did it, Tejas! From now on, our friendship will last forever!)*\n"
                "- **Audio:** Triumphant brass fanfare, festive spark whoosh, fade to LAVENORA emblem\n\n"
                "---\n\n"
                "✅ **Complete Production Ready**: Open in Video Studio or edit scenes conversationally!"
            )

        words = content.split(" ")
        for i, word in enumerate(words):
            yield word + (" " if i < len(words) - 1 else "")
            await asyncio.sleep(0.005)

    async def generate_text(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> str:
        chunks = []
        async for chunk in self.stream_chat(messages, model, temperature, system_prompt):
            chunks.append(chunk)
        return "".join(chunks)
