"""Minimal stand-in for voluptuous: enough to import modules that build schemas."""
REMOVE_EXTRA = ALLOW_EXTRA = PREVENT_EXTRA = object()
class Invalid(Exception): pass
class Marker(str):
    def __new__(cls, key, default=None, **kw):
        return str.__new__(cls, key)
Optional = Required = Marker
class Schema:
    def __init__(self, schema, extra=None): self.schema = schema
    def __call__(self, data): return data
def _passthrough(*a, **k): return lambda v: v
All = Any = In = Range = Coerce = Length = Match = _passthrough
