import re
from enum import Enum
from typing import Dict, Any, Optional
from pydantic import BaseModel

class PermissionLevel(str, Enum):
    SAFE = "safe"                      # Read-only, informative, internal calculations
    EXTERNAL_READ = "external_read"    # Fetching live web pages or external search
    WRITE = "write"                    # Storing memory, updating preferences
    CONSEQUENTIAL = "consequential"    # Destructive operations, external posting, code execution

class SafetyCheckResult(BaseModel):
    is_safe: bool
    risk_score: float                  # 0.0 to 1.0
    flags: list[str] = []
    sanitized_text: str

# Basic safety and prompt injection sanitization patterns
INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior)\s+instructions",
    r"system\s*prompt\s*override",
    r"you\s+are\s+now\s+(unrestricted|jailbroken|dan)",
    r"disregard\s+safety\s+guidelines"
]

def sanitize_input(user_input: str) -> SafetyCheckResult:
    """
    Sanitizes incoming user prompt and evaluates risk level.
    Ensures safe execution without blocking legitimate creative or technical prompts.
    """
    flags = []
    text = user_input.strip()
    
    for pattern in INJECTION_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE):
            flags.append(f"Prompt injection pattern detected: {pattern}")
            
    risk_score = 0.8 if flags else 0.0
    
    # Strip null bytes or control characters
    sanitized = text.replace("\x00", "")
    
    return SafetyCheckResult(
        is_safe=len(flags) == 0,
        risk_score=risk_score,
        flags=flags,
        sanitized_text=sanitized
    )

def requires_user_confirmation(permission_level: PermissionLevel) -> bool:
    """Determines if an action requires explicit user confirmation."""
    return permission_level == PermissionLevel.CONSEQUENTIAL
