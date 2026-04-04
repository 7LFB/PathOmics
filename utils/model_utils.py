"""Model utility functions."""


def count_parameters(model) -> int:
    return sum(p.numel() for p in model.parameters()) if hasattr(model, "parameters") else 0
