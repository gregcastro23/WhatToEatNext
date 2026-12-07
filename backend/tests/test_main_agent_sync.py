"""`/api/internal/agent-sync` must not create an account for a retired Moon Agent address.

`backend/alchm_kitchen/main.py` is the module Railway serves. `moon-agent-<0..359>`
duplicated the planetary Moon agents and is being merged into them, so no writer
may create one of those accounts again; one that still exists keeps working. The
web app's half is src/lib/agents/retiredAgentAddresses.ts.

Importing main.py pulls in fastapi/sqlalchemy, which CI's pytest-only steps do
not install, so this runs the handler's SOURCE (found with `ast`) against
stand-ins, as the other test_main_* files do. Standard library only.
"""
import ast
import asyncio
import json
import os
import re
import time
from pathlib import Path
from types import SimpleNamespace

MAIN_PY = Path(__file__).resolve().parents[1] / "alchm_kitchen" / "main.py"
CONSTANTS = ("AGENTIC_EMAIL_DOMAIN", "RETIRED_MOON_AGENT_EMAIL")
SECRET = "test-sync-secret"
RETIRED = "moon-agent-5@agentic.alchm.kitchen"


class HTTPException(Exception):
    def __init__(self, status_code, detail=""):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def _load_handler():
    wanted = []
    for node in ast.parse(MAIN_PY.read_text(encoding="utf-8")).body:
        if isinstance(node, ast.Assign) and any(
            isinstance(target, ast.Name) and target.id in CONSTANTS for target in node.targets
        ):
            wanted.append(node)
        if isinstance(node, ast.AsyncFunctionDef) and node.name == "agent_sync":
            node.decorator_list = []
            wanted.append(node)
    names = {
        "os": os,
        "re": re,
        "json": json,
        "time": time,
        "text": lambda sql: sql,
        "HTTPException": HTTPException,
        "Depends": lambda dependency: None,
        "get_db": None,
        "Request": object,
        "Session": object,
        "AgentSyncRequest": object,
    }
    exec(compile(ast.Module(body=wanted, type_ignores=[]), str(MAIN_PY), "exec"), names)
    return names["agent_sync"]


class FakeDb:
    """A session over one account that exists or not; records every statement."""

    def __init__(self, exists):
        self.exists = exists
        self.statements = []

    def execute(self, sql, params=None):
        self.statements.append(" ".join(sql.split()))
        if sql.lstrip().startswith("SELECT 1 FROM users"):
            return SimpleNamespace(fetchone=lambda: (1,) if self.exists else None)
        return SimpleNamespace(fetchone=lambda: ("user-id", not self.exists, "stored name"))

    def commit(self):
        pass

    def rollback(self):
        pass


def _sync(email, db, display_name=None):
    previous = os.environ.get("ALCHM_KITCHEN_SYNC_SECRET")
    os.environ["ALCHM_KITCHEN_SYNC_SECRET"] = SECRET
    try:
        request = SimpleNamespace(email=email, displayName=display_name, agentMetadata=None)
        http = SimpleNamespace(headers={"X-Sync-Secret": SECRET})
        return asyncio.run(_load_handler()(request, http, db))
    finally:
        if previous is None:
            del os.environ["ALCHM_KITCHEN_SYNC_SECRET"]
        else:
            os.environ["ALCHM_KITCHEN_SYNC_SECRET"] = previous


def _refusal(email, db):
    try:
        _sync(email, db)
    except HTTPException as error:
        return error
    raise AssertionError(f"{email} was accepted")


def test_refuses_to_create_a_retired_account():
    for email in (RETIRED, "Moon-Agent-359@Agentic.Alchm.Kitchen "):
        db = FakeDb(exists=False)

        assert _refusal(email, db).status_code == 422
        assert [sql for sql in db.statements if sql.startswith("INSERT")] == []


def test_syncs_a_retired_account_that_exists_after_holding_it():
    db = FakeDb(exists=True)

    assert _sync(RETIRED, db)["ok"] is True
    assert db.statements[0].startswith("SELECT 1 FROM users") and db.statements[0].endswith("FOR NO KEY UPDATE")
    assert any(sql.startswith("INSERT INTO users") for sql in db.statements)


def test_does_not_check_other_agents():
    for email in (
        "moon-agent-360@agentic.alchm.kitchen",
        "moon-agent-005@agentic.alchm.kitchen",
        "planetary-moon-aries-5@agentic.alchm.kitchen",
    ):
        db = FakeDb(exists=False)

        assert _sync(email, db)["ok"] is True
        assert not any("FOR NO KEY UPDATE" in sql for sql in db.statements)
