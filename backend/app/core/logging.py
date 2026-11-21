import logging
import time
import json
from typing import Dict, Any, Optional

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [%(name)s] %(message)s"
)

logger = logging.getLogger("LAVENORA")

class ExecutionTimer:
    """Context manager to measure and log engine execution times."""
    def __init__(self, operation_name: str, metadata: Optional[Dict[str, Any]] = None):
        self.operation_name = operation_name
        self.metadata = metadata or {}
        self.start_time = 0.0
        self.duration_ms = 0.0

    def __enter__(self):
        self.start_time = time.perf_counter()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.duration_ms = (time.perf_counter() - self.start_time) * 1000
        status = "FAILED" if exc_type else "SUCCESS"
        logger.info(
            f"[{self.operation_name}] {status} in {self.duration_ms:.2f}ms | meta={json.dumps(self.metadata)}"
        )

def log_tool_execution(tool_name: str, duration_ms: float, success: bool, user_id: Optional[str] = None):
    logger.info(
        f"TOOL_CALL tool={tool_name} success={success} duration={duration_ms:.2f}ms user_id={user_id or 'anon'}"
    )

def log_orchestration_event(event_type: str, details: Dict[str, Any]):
    logger.info(f"ORCHESTRATOR_EVENT type={event_type} data={json.dumps(details)}")
