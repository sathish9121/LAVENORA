from typing import Dict, Any, Tuple, Optional

def validate_tool_arguments(
    parameters_schema: Dict[str, Any],
    arguments: Dict[str, Any]
) -> Tuple[bool, Optional[str]]:
    """
    Validates tool execution arguments against the tool's JSON schema definition.
    Enforces required fields, data types, and bounds.
    Returns (is_valid, error_message).
    """
    if not parameters_schema:
        return True, None

    properties = parameters_schema.get("properties", {})
    required = parameters_schema.get("required", [])

    # 1. Check for required parameters
    for field in required:
        if field not in arguments or arguments[field] is None:
            return False, f"Missing required parameter: '{field}'."
        if isinstance(arguments[field], str) and not arguments[field].strip():
            return False, f"Required parameter '{field}' cannot be empty."

    # 2. Check types of provided arguments
    type_map = {
        "string": str,
        "integer": int,
        "number": (int, float),
        "boolean": bool,
        "array": list,
        "object": dict
    }

    for key, val in arguments.items():
        if key in properties:
            expected_type_name = properties[key].get("type")
            expected_type = type_map.get(expected_type_name)
            
            # Special case for integer: python bool is subclass of int, disallow bool as int
            if expected_type_name == "integer" and isinstance(val, bool):
                return False, f"Parameter '{key}' expected integer, got boolean."

            if expected_type and not isinstance(val, expected_type):
                return False, f"Parameter '{key}' expected type {expected_type_name}, got {type(val).__name__}."

            # Check min/max bounds if specified
            if expected_type_name in ["integer", "number"]:
                if "minimum" in properties[key] and val < properties[key]["minimum"]:
                    return False, f"Parameter '{key}' must be at least {properties[key]['minimum']}."
                if "maximum" in properties[key] and val > properties[key]["maximum"]:
                    return False, f"Parameter '{key}' must be at most {properties[key]['maximum']}."

            # Check string enum if specified
            if expected_type_name == "string" and "enum" in properties[key]:
                if val not in properties[key]["enum"]:
                    return False, f"Parameter '{key}' must be one of {properties[key]['enum']}."

    return True, None
