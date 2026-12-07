"""`/api/internal/agent-sync` must never replace an agent's stored name.

`backend/alchm_kitchen/main.py` is the module Railway serves. Monica is derived
from the stored name, so a request about an existing agent keeps it; the sent
(or derived) name is used only for a new account, or one with no name. The web
app's writers follow the same rule (src/__tests__/api/agentNamesKept.test.ts).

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
SECRET = "test-sync-secret"
EMAIL = "planetary-moon-aries-5@agentic.alchm.kitchen"
STORED = "Full Moon in Aries 5 Degree"
# A stored name counts only if it holds something other than whitespace.
KEEPS_ACCOUNT_NAME = (
    "name = COALESCE( CASE WHEN users.name ~ '\\S' THEN users.name END, "
    "(SELECT p.name FROM user_profiles p WHERE p.user_id = users.id AND p.name ~ '\\S'), "
    "EXCLUDED.name)"
)
KEEPS_PROFILE_NAME = (
    "name = COALESCE( CASE WHEN user_profiles.name ~ '\\S' THEN user_profiles.name END, "
    "EXCLUDED.name)"
)


def _load_handler():
    wanted = []
    for node in ast.parse(MAIN_PY.read_text(encoding="utf-8")).body:
        if isinstance(node, ast.Assign) and any(
            isinstance(target, ast.Name) and target.id.startswith(("AGENTIC_", "RETIRED_"))
            for target in node.targets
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
        "HTTPException": Exception,
        "Depends": lambda dependency: None,
        "get_db": None,
        "Request": object,
        "Session": object,
        "AgentSyncRequest": object,
    }
    exec(compile(ast.Module(body=wanted, type_ignores=[]), str(MAIN_PY), "exec"), names)
    return names["agent_sync"]


class FakeDb:
    """The users upsert answers with the name the account holds afterwards."""

    def __init__(self, stored_name):
        self.stored_name = stored_name
        self.calls = []

    def execute(self, sql, params=None):
        sql = " ".join(sql.split())
        self.calls.append((sql, params or {}))
        name = self.stored_name or (params or {}).get("name")
        return SimpleNamespace(fetchone=lambda: ("user-id", self.stored_name is None, name))

    def commit(self):
        pass

    def rollback(self):
        pass

    def statement(self, start):
        return next(call for call in self.calls if call[0].startswith(start))


def _sync(db, display_name):
    previous = os.environ.get("ALCHM_KITCHEN_SYNC_SECRET")
    os.environ["ALCHM_KITCHEN_SYNC_SECRET"] = SECRET
    try:
        request = SimpleNamespace(email=EMAIL, displayName=display_name, agentMetadata=None)
        http = SimpleNamespace(headers={"X-Sync-Secret": SECRET})
        return asyncio.run(_load_handler()(request, http, db))
    finally:
        if previous is None:
            del os.environ["ALCHM_KITCHEN_SYNC_SECRET"]
        else:
            os.environ["ALCHM_KITCHEN_SYNC_SECRET"] = previous


def test_an_existing_agent_keeps_its_stored_name():
    for sent in (None, "Moon in Aries 5 Degree"):
        db = FakeDb(STORED)

        _sync(db, sent)

        users, _ = db.statement("INSERT INTO users")
        assert KEEPS_ACCOUNT_NAME in users
        assert "RETURNING id, (created_at = updated_at) AS is_new_row, name" in users
        profile, params = db.statement("INSERT INTO user_profiles")
        assert KEEPS_PROFILE_NAME in profile
        assert params["name"] == STORED


def test_a_new_agent_is_given_the_sent_name():
    db = FakeDb(None)

    _sync(db, "Moon in Aries 5 Degree")

    assert db.statement("INSERT INTO user_profiles")[1]["name"] == "Moon in Aries 5 Degree"
