import ast
import math
import operator
from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel

# Whitelisted mathematical operators for safe AST evaluation
ALLOWED_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}

# Whitelisted safe math functions and constants
SAFE_MATH_FUNCS = {
    "sqrt": math.sqrt,
    "cbrt": math.cbrt if hasattr(math, "cbrt") else (lambda x: x ** (1/3)),
    "sin": math.sin,
    "cos": math.cos,
    "tan": math.tan,
    "asin": math.asin,
    "acos": math.acos,
    "atan": math.atan,
    "sinh": math.sinh,
    "cosh": math.cosh,
    "tanh": math.tanh,
    "log": math.log,
    "log10": math.log10,
    "log2": math.log2,
    "exp": math.exp,
    "abs": abs,
    "round": round,
    "floor": math.floor,
    "ceil": math.ceil,
    "factorial": math.factorial,
    "gcd": math.gcd,
    "pi": math.pi,
    "e": math.e,
    "tau": math.tau,
}

def safe_eval_ast(node: ast.AST) -> float:
    """
    Safely evaluates an AST math expression node.
    Explicitly rejects any call, variable, or statement not in the approved whitelist.
    """
    if isinstance(node, ast.Expression):
        return safe_eval_ast(node.body)
    elif isinstance(node, ast.Constant):
        if isinstance(node.value, (int, float)):
            return float(node.value)
        raise ValueError(f"Unsupported constant type: {type(node.value).__name__}")
    elif isinstance(node, ast.Name):
        if node.id in SAFE_MATH_FUNCS:
            val = SAFE_MATH_FUNCS[node.id]
            if isinstance(val, (int, float)):
                return float(val)
        raise ValueError(f"Undefined mathematical variable or constant: '{node.id}'")
    elif isinstance(node, ast.BinOp):
        op_func = ALLOWED_OPERATORS.get(type(node.op))
        if not op_func:
            raise ValueError(f"Unsupported binary operator: {type(node.op).__name__}")
        left = safe_eval_ast(node.left)
        right = safe_eval_ast(node.right)
        return float(op_func(left, right))
    elif isinstance(node, ast.UnaryOp):
        op_func = ALLOWED_OPERATORS.get(type(node.op))
        if not op_func:
            raise ValueError(f"Unsupported unary operator: {type(node.op).__name__}")
        operand = safe_eval_ast(node.operand)
        return float(op_func(operand))
    elif isinstance(node, ast.Call):
        if not isinstance(node.func, ast.Name):
            raise ValueError("Only direct mathematical functions are allowed.")
        func_name = node.func.id
        if func_name not in SAFE_MATH_FUNCS or not callable(SAFE_MATH_FUNCS[func_name]):
            raise ValueError(f"Function '{func_name}' is not in approved safe math whitelist.")
        args = [safe_eval_ast(arg) for arg in node.args]
        return float(SAFE_MATH_FUNCS[func_name](*args))
    else:
        raise ValueError(f"Unsupported expression node: {type(node).__name__}")

class CalculatorTool(BaseTool):
    tool_id = "calculator"
    name = "calculator"
    description = (
        "Safely evaluates mathematical expressions, percentages, arithmetic, statistical metrics, "
        "and unit conversions using a secure AST sandbox. Returns exact numeric computations."
    )
    permission_level = PermissionLevel.SAFE
    timeout_seconds = 5.0
    is_read_only = True
    requires_approval = False

    parameters_schema = {
        "type": "object",
        "properties": {
            "expression": {
                "type": "string",
                "description": "Mathematical expression to evaluate (e.g., '450 + 600', 'sqrt(144) * 5', '15% of 850')."
            },
            "operation": {
                "type": "string",
                "enum": ["evaluate", "percentage_change", "percentage_of", "unit_convert"],
                "description": "Optional specific math operation."
            },
            "from_value": {"type": "number", "description": "Starting value for percentage change or conversion."},
            "to_value": {"type": "number", "description": "Target value for percentage change."},
            "percent": {"type": "number", "description": "Percentage value (e.g. 15 for 15%)."},
            "total": {"type": "number", "description": "Total amount for percentage calculation."},
            "conversion_type": {
                "type": "string",
                "enum": [
                    "celsius_to_fahrenheit", "fahrenheit_to_celsius", "celsius_to_kelvin",
                    "km_to_miles", "miles_to_km", "meters_to_feet", "feet_to_meters",
                    "kg_to_lbs", "lbs_to_kg", "mb_to_gb", "gb_to_tb"
                ],
                "description": "Specific unit conversion type."
            }
        }
    }

    output_schema = {
        "type": "object",
        "properties": {
            "result": {"type": "number"},
            "formatted": {"type": "string"},
            "operation": {"type": "string"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        operation = arguments.get("operation") or "evaluate"

        # 1. Percentage Change
        if operation == "percentage_change" or ("from_value" in arguments and "to_value" in arguments):
            from_v = float(arguments.get("from_value", 0))
            to_v = float(arguments.get("to_value", 0))
            if from_v == 0:
                return {"error": "Cannot compute percentage change from zero."}
            change = ((to_v - from_v) / from_v) * 100.0
            direction = "increase" if change >= 0 else "decrease"
            return {
                "operation": "percentage_change",
                "from_value": from_v,
                "to_value": to_v,
                "percentage_change": round(change, 4),
                "direction": direction,
                "formatted": f"{abs(round(change, 2))}% {direction} (from {from_v} to {to_v})"
            }

        # 2. Percentage of Total
        if operation == "percentage_of" or ("percent" in arguments and "total" in arguments):
            pct = float(arguments.get("percent", 0))
            tot = float(arguments.get("total", 0))
            res = (pct / 100.0) * tot
            return {
                "operation": "percentage_of",
                "percent": pct,
                "total": tot,
                "result": round(res, 4),
                "formatted": f"{pct}% of {tot} = {round(res, 4)}"
            }

        # 3. Unit Conversion
        if operation == "unit_convert" or "conversion_type" in arguments:
            ctype = arguments.get("conversion_type", "")
            val = float(arguments.get("from_value", arguments.get("value", 0)))
            converted = 0.0
            unit_from = ""
            unit_to = ""

            if ctype == "celsius_to_fahrenheit":
                converted = (val * 9/5) + 32
                unit_from, unit_to = "°C", "°F"
            elif ctype == "fahrenheit_to_celsius":
                converted = (val - 32) * 5/9
                unit_from, unit_to = "°F", "°C"
            elif ctype == "celsius_to_kelvin":
                converted = val + 273.15
                unit_from, unit_to = "°C", "K"
            elif ctype == "km_to_miles":
                converted = val * 0.621371
                unit_from, unit_to = "km", "miles"
            elif ctype == "miles_to_km":
                converted = val / 0.621371
                unit_from, unit_to = "miles", "km"
            elif ctype == "meters_to_feet":
                converted = val * 3.28084
                unit_from, unit_to = "meters", "feet"
            elif ctype == "feet_to_meters":
                converted = val / 3.28084
                unit_from, unit_to = "feet", "meters"
            elif ctype == "kg_to_lbs":
                converted = val * 2.20462
                unit_from, unit_to = "kg", "lbs"
            elif ctype == "lbs_to_kg":
                converted = val / 2.20462
                unit_from, unit_to = "lbs", "kg"
            elif ctype == "mb_to_gb":
                converted = val / 1024.0
                unit_from, unit_to = "MB", "GB"
            elif ctype == "gb_to_tb":
                converted = val / 1024.0
                unit_from, unit_to = "GB", "TB"
            else:
                return {"error": f"Unsupported conversion type: '{ctype}'"}

            return {
                "operation": "unit_convert",
                "conversion_type": ctype,
                "input_value": val,
                "result": round(converted, 4),
                "formatted": f"{val} {unit_from} = {round(converted, 4)} {unit_to}"
            }

        # 4. Standard Math Expression Evaluation
        raw_expr = (arguments.get("expression") or "").strip()
        if not raw_expr:
            return {"error": "Missing mathematical expression to evaluate."}

        # Check for natural language percentage phrases in expression
        import re
        pct_inc_match = re.search(r"(?:percentage\s+(?:increase|change|growth)\s+from\s+)([\d\.]+)\s+(?:to\s+)([\d\.]+)", raw_expr, re.IGNORECASE)
        if pct_inc_match:
            f_val = float(pct_inc_match.group(1))
            t_val = float(pct_inc_match.group(2))
            chg = ((t_val - f_val) / f_val) * 100.0
            direction = "increase" if chg >= 0 else "decrease"
            return {
                "operation": "percentage_change",
                "from_value": f_val,
                "to_value": t_val,
                "percentage_change": round(chg, 4),
                "direction": direction,
                "formatted": f"{abs(round(chg, 2))}% {direction} (from {f_val} to {t_val})"
            }

        pct_of_match = re.search(r"([\d\.]+)%\s+of\s+([\d\.]+)", raw_expr)
        if pct_of_match:
            p_val = float(pct_of_match.group(1))
            tot_val = float(pct_of_match.group(2))
            ans = (p_val / 100.0) * tot_val
            return {
                "operation": "percentage_of",
                "percent": p_val,
                "total": tot_val,
                "result": round(ans, 4),
                "formatted": f"{p_val}% of {tot_val} = {round(ans, 4)}"
            }

        # Sanitize common math symbols
        clean_expr = raw_expr.replace("^", "**").replace("×", "*").replace("÷", "/")
        # Remove trailing equals if present
        clean_expr = clean_expr.rstrip(" =?").strip()

        try:
            tree = ast.parse(clean_expr, mode="eval")
            eval_result = safe_eval_ast(tree)
            # If result is integer float, display clean int
            disp_result = int(eval_result) if eval_result.is_integer() else round(eval_result, 6)
            return {
                "operation": "evaluate",
                "expression": raw_expr,
                "result": disp_result,
                "formatted": f"{raw_expr} = {disp_result}"
            }
        except Exception as e:
            return {
                "error": f"Failed to compute expression '{raw_expr}': {str(e)}",
                "expression": raw_expr
            }
