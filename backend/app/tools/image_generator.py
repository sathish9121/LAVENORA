from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel

class ImageGeneratorTool(BaseTool):
    name = "image_generator"
    description = (
        "Synthesizes high-fidelity image prompts, character turnaround sheets, and scene keyframe "
        "directives optimized for Midjourney, Stable Diffusion, Octane Render, and 3D animation engines."
    )
    permission_level = PermissionLevel.SAFE
    timeout_seconds = 8.0
    parameters_schema = {
        "type": "object",
        "properties": {
            "subject": {"type": "string", "description": "Character, creature, or environment description."},
            "visual_style": {"type": "string", "description": "Pixar 3D, Cyberpunk Realism, Steampunk, Concept Art, etc."},
            "aspect_ratio": {"type": "string", "description": "Aspect ratio e.g. 16:9, 3:4, 1:1, 2.39:1."},
            "shot_type": {"type": "string", "description": "Front portrait, 3/4 cinematic, action wide shot, aerial crane."}
        },
        "required": ["subject"]
    }
    output_schema = {
        "type": "object",
        "properties": {
            "prompt": {"type": "string"},
            "negative_prompt": {"type": "string"},
            "camera_directive": {"type": "string"},
            "lighting": {"type": "string"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        subject = arguments.get("subject", "").strip()
        style = arguments.get("visual_style") or "Pixar 3D Cinematic Animation"
        ar = arguments.get("aspect_ratio") or "16:9"
        shot = arguments.get("shot_type") or "cinematic master shot"

        # Generate refined octane/cinematic prompt
        master_prompt = (
            f"{shot} of {subject}, visual style: {style}, volumetric lighting, subsurface scattering, "
            f"detailed textures, 8k render, octane render style, photorealistic depth of field, --ar {ar}"
        )

        negative_prompt = "low quality, blurry, distorted face, watermark, bad anatomy, overexposed, artifacting"

        return {
            "prompt": master_prompt,
            "negative_prompt": negative_prompt,
            "style": style,
            "aspect_ratio": ar,
            "shot_type": shot,
            "status": "ready_for_keyframe_render"
        }
